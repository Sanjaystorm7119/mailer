from fastapi import APIRouter, Query, HTTPException
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError
from app.models.schemas import SingleEmailRequest, ScheduledSingleRequest
from app.services.email_service import send_single
from app.db.repos import get_email_logs, create_scheduled_single, list_scheduled_singles, delete_scheduled_single
from app.db.mongo import get_db

router = APIRouter(prefix="/api/emails", tags=["emails"])


@router.post("/send")
async def send_email_endpoint(req: SingleEmailRequest):
    if get_db() is None:
        raise HTTPException(status_code=503, detail="Database not connected. Fix MONGO_URI in backend/.env and restart.")
    try:
        result = await send_single(req.to, req.subject, req.body)
        return {"success": result["status"] == "sent", "data": result}
    except (OperationFailure, ServerSelectionTimeoutError) as e:
        raise HTTPException(status_code=503, detail=f"Database error: {e}")


@router.get("/logs")
async def list_logs(skip: int = Query(0), limit: int = Query(50)):
    logs = await get_email_logs(skip=skip, limit=limit)
    return {"success": True, "data": logs}


@router.post("/schedule")
async def create_schedule(req: ScheduledSingleRequest):
    if get_db() is None:
        raise HTTPException(status_code=503, detail="Database not connected.")
    from datetime import datetime
    doc = req.model_dump()
    doc["created_at"] = datetime.utcnow()
    schedule_id = await create_scheduled_single(doc)
    return {"success": True, "data": {"id": schedule_id, "to": req.to, "subject": req.subject}}


@router.get("/schedule")
async def get_schedules():
    if get_db() is None:
        raise HTTPException(status_code=503, detail="Database not connected.")
    schedules = await list_scheduled_singles()
    return {"success": True, "data": schedules}


@router.delete("/schedule/{schedule_id}")
async def delete_schedule(schedule_id: str):
    if get_db() is None:
        raise HTTPException(status_code=503, detail="Database not connected.")
    deleted = await delete_scheduled_single(schedule_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Schedule not found.")
    return {"success": True}
