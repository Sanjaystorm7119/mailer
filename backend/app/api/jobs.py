from fastapi import APIRouter, BackgroundTasks, HTTPException, Query
from pymongo.errors import OperationFailure, ServerSelectionTimeoutError
from app.models.schemas import BulkEmailRequest
from app.db.repos import create_bulk_job, get_bulk_jobs
from app.services.email_service import run_bulk_job
from app.db.mongo import get_db

router = APIRouter(prefix="/api/jobs", tags=["jobs"])

_DB_ERR = "Database not connected. Fix MONGO_URI in backend/.env and restart."


def _check_db():
    if get_db() is None:
        raise HTTPException(status_code=503, detail=_DB_ERR)


@router.post("")
async def create_job(req: BulkEmailRequest, background_tasks: BackgroundTasks, scheduled: bool = Query(False)):
    _check_db()
    try:
        job_data = req.model_dump()
        job_data["scheduled"] = scheduled
        job_id = await create_bulk_job(job_data)
        if not scheduled:
            background_tasks.add_task(run_bulk_job, job_id)
        return {"success": True, "data": {"job_id": job_id, "scheduled": scheduled}}
    except (OperationFailure, ServerSelectionTimeoutError) as e:
        raise HTTPException(status_code=503, detail=f"Database error: {e}")


@router.post("/{job_id}/trigger")
async def trigger_job(job_id: str, background_tasks: BackgroundTasks):
    _check_db()
    background_tasks.add_task(run_bulk_job, job_id)
    return {"success": True, "data": {"job_id": job_id, "triggered": True}}


@router.get("")
async def list_jobs(skip: int = Query(0), limit: int = Query(50)):
    _check_db()
    try:
        jobs = await get_bulk_jobs(skip=skip, limit=limit)
        return {"success": True, "data": jobs}
    except (OperationFailure, ServerSelectionTimeoutError) as e:
        raise HTTPException(status_code=503, detail=f"Database error: {e}")
