from fastapi import APIRouter, HTTPException, Query
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError
from app.models.schemas import ContactCreate
from app.db.repos import insert_contact, get_contacts, delete_contact
from app.db.mongo import get_db

router = APIRouter(prefix="/api/contacts", tags=["contacts"])

_DB_ERR = "Database not connected. Fix MONGO_URI in backend/.env and restart."


def _check_db():
    if get_db() is None:
        raise HTTPException(status_code=503, detail=_DB_ERR)


def _wrap(e: Exception):
    raise HTTPException(status_code=503, detail=f"Database error: {e}")


@router.get("")
async def list_contacts(group: str = Query(None)):
    _check_db()
    try:
        contacts = await get_contacts(group=group)
        return {"success": True, "data": contacts}
    except (OperationFailure, ServerSelectionTimeoutError) as e:
        _wrap(e)


@router.post("")
async def add_contact(contact: ContactCreate):
    _check_db()
    try:
        doc = contact.model_dump()
        contact_id = await insert_contact(doc)
        doc.pop("_id", None)
        return {"success": True, "data": {"id": contact_id, **doc}}
    except (OperationFailure, ServerSelectionTimeoutError) as e:
        _wrap(e)


@router.delete("/{contact_id}")
async def remove_contact(contact_id: str):
    _check_db()
    try:
        deleted = await delete_contact(contact_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Contact not found")
        return {"success": True}
    except (OperationFailure, ServerSelectionTimeoutError) as e:
        _wrap(e)
