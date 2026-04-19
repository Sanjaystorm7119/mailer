import asyncio
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from app.core.config import settings

logger = logging.getLogger(__name__)
scheduler = AsyncIOScheduler()


async def _run_scheduled_jobs():
    from app.db.repos import get_pending_scheduled_jobs, get_active_scheduled_singles, increment_scheduled_single
    from app.services.email_service import run_bulk_job, send_single
    singles = await get_active_scheduled_singles()
    logger.info(f"Scheduler tick: found {len(singles)} scheduled singles")
    for s in singles:
        repeat = s.get("repeat_count", 0)
        sent = s.get("sent_count", 0)
        label = f"{sent + 1}/{repeat}" if repeat > 0 else f"{sent + 1}/∞"
        logger.info(f"Sending scheduled single to {s['to']} ({label})")
        await send_single(s["to"], s["subject"], s["body"])
        await increment_scheduled_single(s["_id"])

    jobs = await get_pending_scheduled_jobs()
    logger.info(f"Scheduler tick: found {len(jobs)} pending scheduled bulk jobs")
    for job in jobs:
        logger.info(f"Running bulk job {job['_id']}")
        await run_bulk_job(str(job["_id"]))


def start_scheduler():
    scheduler.add_job(
        _run_scheduled_jobs,
        trigger=IntervalTrigger(minutes=settings.scheduler_interval_minutes),
        id="bulk_mailer",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(f"Scheduler started — interval: {settings.scheduler_interval_minutes}m")


def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
