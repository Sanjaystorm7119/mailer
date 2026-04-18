import asyncio
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from app.core.config import settings

logger = logging.getLogger(__name__)
scheduler = AsyncIOScheduler()


async def _run_scheduled_jobs():
    from app.db.repos import get_pending_scheduled_jobs
    from app.services.email_service import run_bulk_job

    jobs = await get_pending_scheduled_jobs()
    logger.info(f"Scheduler tick: found {len(jobs)} pending scheduled jobs")
    for job in jobs:
        logger.info(f"Running bulk job {job['_id']}")
        await run_bulk_job(str(job["_id"]))


def start_scheduler():
    scheduler.add_job(
        _run_scheduled_jobs,
        trigger=IntervalTrigger(hours=settings.scheduler_interval_hours),
        id="bulk_mailer",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(f"Scheduler started — interval: {settings.scheduler_interval_hours}h")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
