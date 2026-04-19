from datetime import datetime, timedelta
from bson import ObjectId
from fastapi import HTTPException
from app.db.mongo import get_db


def _db():
    db = get_db()
    if db is None:
        raise HTTPException(status_code=503, detail="Database not connected. Fix MONGO_URI in backend/.env and restart.")
    return db


async def insert_email_log(log: dict) -> str:
    result = await _db().emails.insert_one(log)
    return str(result.inserted_id)


async def get_email_logs(skip: int = 0, limit: int = 50) -> list:
    cursor = _db().emails.find().sort("sent_at", -1).skip(skip).limit(limit)
    docs = await cursor.to_list(length=limit)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs


async def insert_contact(contact: dict) -> str:
    result = await _db().contacts.insert_one(contact)
    return str(result.inserted_id)


async def get_contacts(group: str = None) -> list:
    query = {"group": group} if group else {}
    cursor = _db().contacts.find(query)
    docs = await cursor.to_list(length=1000)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs


async def delete_contact(contact_id: str) -> bool:
    result = await _db().contacts.delete_one({"_id": ObjectId(contact_id)})
    return result.deleted_count == 1


async def create_bulk_job(job: dict) -> str:
    job["created_at"] = datetime.utcnow()
    job["status"] = "pending"
    job["sent_count"] = 0
    job["failed_count"] = 0
    job.setdefault("sent_runs", 0)
    job.setdefault("repeat_count", 1)   # default: send once
    job.setdefault("interval_minutes", 1)
    if job.get("scheduled"):
        job["next_run_at"] = datetime.utcnow()  # fire on next tick
    result = await _db().bulk_jobs.insert_one(job)
    return str(result.inserted_id)


async def get_bulk_jobs(skip: int = 0, limit: int = 50) -> list:
    cursor = _db().bulk_jobs.find().sort("created_at", -1).skip(skip).limit(limit)
    docs = await cursor.to_list(length=limit)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs


async def update_bulk_job(job_id: str, updates: dict):
    await _db().bulk_jobs.update_one({"_id": ObjectId(job_id)}, {"$set": updates})


async def get_pending_scheduled_jobs() -> list:
    now = datetime.utcnow()
    cursor = _db().bulk_jobs.find({
        "status": "pending",
        "scheduled": True,
        "next_run_at": {"$lte": now},
    })
    docs = await cursor.to_list(length=100)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs


# ── Scheduled singles ──────────────────────────────────────────────────────────

async def create_scheduled_single(doc: dict) -> str:
    doc["active"] = True
    doc["sent_count"] = 0
    doc.setdefault("interval_minutes", 1)
    doc.setdefault("repeat_count", 0)   # 0 = unlimited
    doc["next_run_at"] = datetime.utcnow()  # fire on first scheduler tick
    result = await _db().scheduled_singles.insert_one(doc)
    return str(result.inserted_id)


async def get_active_scheduled_singles() -> list:
    now = datetime.utcnow()
    cursor = _db().scheduled_singles.find({
        "active": True,
        "next_run_at": {"$lte": now},
    })
    docs = await cursor.to_list(length=100)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs


async def increment_scheduled_single(single_id: str) -> None:
    interval = 1
    doc = await _db().scheduled_singles.find_one({"_id": ObjectId(single_id)})
    if not doc:
        return
    interval = doc.get("interval_minutes", 1)
    new_sent = doc.get("sent_count", 0) + 1
    repeat = doc.get("repeat_count", 0)
    deactivate = repeat > 0 and new_sent >= repeat
    next_run = datetime.utcnow() + timedelta(minutes=interval)
    await _db().scheduled_singles.update_one(
        {"_id": ObjectId(single_id)},
        {"$set": {
            "sent_count": new_sent,
            "active": not deactivate,
            "next_run_at": next_run,
        }},
    )


async def delete_scheduled_single(single_id: str) -> bool:
    result = await _db().scheduled_singles.delete_one({"_id": ObjectId(single_id)})
    return result.deleted_count == 1


async def list_scheduled_singles() -> list:
    cursor = _db().scheduled_singles.find().sort("created_at", -1)
    docs = await cursor.to_list(length=100)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs
