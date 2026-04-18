from datetime import datetime
from app.core.smtp import send_email
from app.db import repos


async def send_single(to: str, subject: str, body: str, job_id: str = None) -> dict:
    log = {
        "to": to,
        "subject": subject,
        "body": body,
        "job_id": job_id,
        "sent_at": datetime.utcnow(),
    }
    try:
        await send_email(to, subject, body)
        log["status"] = "sent"
    except Exception as e:
        log["status"] = "failed"
        log["error"] = str(e)

    await repos.insert_email_log(log)
    log.pop("_id", None)  # Motor mutates dict in-place with ObjectId after insert
    return log


async def run_bulk_job(job_id: str):
    from app.db.repos import _db
    from bson import ObjectId

    db = _db()
    job_doc = await db.bulk_jobs.find_one({"_id": ObjectId(job_id)})
    if not job_doc:
        return

    await repos.update_bulk_job(job_id, {"status": "running"})

    contacts = await repos.get_contacts(group=job_doc.get("recipient_group", "default"))
    sent = 0
    failed = 0

    for contact in contacts:
        result = await send_single(
            to=contact["email"],
            subject=job_doc["subject"],
            body=job_doc["body"],
            job_id=job_id,
        )
        if result["status"] == "sent":
            sent += 1
        else:
            failed += 1

    await repos.update_bulk_job(
        job_id,
        {
            "status": "done",
            "sent_count": sent,
            "failed_count": failed,
            "completed_at": datetime.utcnow(),
        },
    )
