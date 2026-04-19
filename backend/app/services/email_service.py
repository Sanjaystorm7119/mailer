from datetime import datetime, timedelta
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
    log.pop("_id", None)
    return log


async def run_bulk_job(job_id: str):
    from app.db.repos import _db
    from bson import ObjectId

    db = _db()

    # Atomically claim — only runs if still pending
    job_doc = await db.bulk_jobs.find_one_and_update(
        {"_id": ObjectId(job_id), "status": "pending"},
        {"$set": {"status": "running"}},
    )
    if not job_doc:
        return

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

    sent_runs = job_doc.get("sent_runs", 0) + 1
    repeat_count = job_doc.get("repeat_count", 1)
    interval_minutes = job_doc.get("interval_minutes", 1)
    is_scheduled = job_doc.get("scheduled", False)

    # Re-queue if scheduled and more runs remain (repeat_count=0 means unlimited)
    runs_remaining = is_scheduled and (repeat_count == 0 or sent_runs < repeat_count)

    if runs_remaining:
        next_run = datetime.utcnow() + timedelta(minutes=interval_minutes)
        await repos.update_bulk_job(job_id, {
            "status": "pending",
            "sent_count": job_doc.get("sent_count", 0) + sent,
            "failed_count": job_doc.get("failed_count", 0) + failed,
            "sent_runs": sent_runs,
            "next_run_at": next_run,
            "last_run_at": datetime.utcnow(),
        })
    else:
        await repos.update_bulk_job(job_id, {
            "status": "done",
            "sent_count": job_doc.get("sent_count", 0) + sent,
            "failed_count": job_doc.get("failed_count", 0) + failed,
            "sent_runs": sent_runs,
            "completed_at": datetime.utcnow(),
        })
