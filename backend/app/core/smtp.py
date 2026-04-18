import aiosmtplib
from email.message import EmailMessage
from app.core.config import settings


async def send_email(to: str, subject: str, body: str) -> None:
    msg = EmailMessage()
    msg["From"] = settings.gmail_user
    msg["To"] = to
    msg["Subject"] = subject
    msg.set_content(body, subtype="html")

    await aiosmtplib.send(
        msg,
        hostname="smtp.gmail.com",
        port=587,
        start_tls=True,
        username=settings.gmail_user,
        password=settings.gmail_app_password,
    )
