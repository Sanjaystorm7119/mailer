from datetime import datetime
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
    cursor = _db().bulk_jobs.find({"status": "pending", "scheduled": True})
    docs = await cursor.to_list(length=100)
    for d in docs:
        d["_id"] = str(d["_id"])
    return docs
