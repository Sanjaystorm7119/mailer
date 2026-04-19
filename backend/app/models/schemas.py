from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from bson import ObjectId


class PyObjectId(str):
    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v, _info=None):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid ObjectId")
        return str(v)


# Contact schemas
class ContactCreate(BaseModel):
    name: str
    email: EmailStr
    group: str = "default"


class Contact(ContactCreate):
    id: str = Field(alias="_id")

    model_config = {"populate_by_name": True}


# Email log schemas
class EmailLog(BaseModel):
    to: str
    subject: str
    body: str
    status: str  # sent | failed
    error: Optional[str] = None
    sent_at: datetime = Field(default_factory=datetime.utcnow)
    job_id: Optional[str] = None


# Bulk job schemas
class BulkJobCreate(BaseModel):
    subject: str
    body: str
    recipient_group: str = "default"
    scheduled: bool = False


class BulkJob(BulkJobCreate):
    id: str = Field(alias="_id")
    status: str = "pending"  # pending | running | done | failed
    sent_count: int = 0
    failed_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None

    model_config = {"populate_by_name": True}


# Send single email
class SingleEmailRequest(BaseModel):
    to: EmailStr
    subject: str
    body: str


class ScheduledSingleRequest(BaseModel):
    to: EmailStr
    subject: str
    body: str
    repeat_count: int = 0       # 0 = unlimited
    interval_minutes: int = 1


class BulkEmailRequest(BaseModel):
    subject: str
    body: str
    recipient_group: str = "default"
    repeat_count: int = 1       # 0 = unlimited
    interval_minutes: int = 1
