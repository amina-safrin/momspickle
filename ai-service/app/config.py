import os
from pathlib import Path
from dotenv import load_dotenv

ROOT_ENV = Path(__file__).resolve().parents[2] / ".env"
LOCAL_ENV = Path(__file__).resolve().parents[1] / ".env"
if ROOT_ENV.exists():
    load_dotenv(ROOT_ENV)
if LOCAL_ENV.exists():
    load_dotenv(LOCAL_ENV, override=True)


class Settings:
    AI_PORT: int = int(os.getenv("AI_PORT", "8001"))
    DATABASE_URL: str = os.getenv("DATABASE_URL", "")
    DB_HOST: str = os.getenv("DB_HOST", "localhost")
    DB_PORT: int = int(os.getenv("DB_PORT", "5432"))
    DB_NAME: str = os.getenv("DB_NAME", "pickle_marketplace")
    DB_USER: str = os.getenv("DB_USER", "postgres")
    DB_PASSWORD: str = os.getenv("DB_PASSWORD", "postgres")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "text-embedding-004")
    WHISPER_MODEL: str = os.getenv("WHISPER_MODEL", "small")

    @property
    def pg_conninfo(self) -> str:
        if self.DATABASE_URL and "your_postgres_password" not in self.DATABASE_URL:
            return self.DATABASE_URL
        return (
            f"host={self.DB_HOST} port={self.DB_PORT} dbname={self.DB_NAME} "
            f"user={self.DB_USER} password={self.DB_PASSWORD}"
        )

    @property
    def has_gemini(self) -> bool:
        return bool(self.GEMINI_API_KEY and "your_gemini_api_key" not in self.GEMINI_API_KEY)


settings = Settings()
