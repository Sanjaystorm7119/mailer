from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.db.mongo import connect, disconnect
from app.services.scheduler import start_scheduler, stop_scheduler
from app.api import emails, contacts, jobs
from app.core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect()
    start_scheduler()
    yield
    stop_scheduler()
    await disconnect()


app = FastAPI(title="Mailer API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(emails.router)
app.include_router(contacts.router)
app.include_router(jobs.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
