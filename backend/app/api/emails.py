from fastapi import APIRouter, Query, HTTPException
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError
from app.models.schemas import SingleEmailRequest
from app.services.email_service import send_single
from app.db.repos import get_email_logs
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
