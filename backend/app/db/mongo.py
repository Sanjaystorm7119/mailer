from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

client: AsyncIOMotorClient = None
db = None


async def connect():
    global client, db
    try:
        _client = AsyncIOMotorClient(settings.mongo_uri, serverSelectionTimeoutMS=10000)
        await _client.admin.command("ping")
        client = _client
        db = client.mailer
        print("MongoDB connected OK", flush=True)
    except Exception as e:
        print(f"MongoDB connection failed: {e}", flush=True)
        print("Server will start anyway - fix MONGO_URI in backend/.env", flush=True)


async def disconnect():
    if client:
        client.close()


def get_db():
    return db
