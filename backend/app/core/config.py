from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    mongo_uri: str
    gmail_user: str
    gmail_app_password: str
    scheduler_interval_minutes: int = 480
    frontend_url: str = "http://localhost:5173"


settings = Settings()
