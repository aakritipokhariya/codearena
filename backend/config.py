import os
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()


class Config:
    # MySQL by default. Format: mysql+pymysql://USER:PASSWORD@HOST:PORT/DBNAME
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL", "mysql+pymysql://root:password@localhost:3306/codearena"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True, "pool_recycle": 280}

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-this-secret-in-production")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=7)

    # "judge0" -> use Judge0 API (RapidAPI or self-hosted)
    # "local"  -> run code with local compilers (development / demo only, NOT sandboxed)
    JUDGE_MODE = os.getenv("JUDGE_MODE", "judge0").lower()
    JUDGE0_URL = os.getenv("JUDGE0_URL", "https://judge0-ce.p.rapidapi.com").rstrip("/")
    JUDGE0_API_KEY = os.getenv("JUDGE0_API_KEY", "")
    JUDGE0_HOST = os.getenv("JUDGE0_HOST", "judge0-ce.p.rapidapi.com")

    _origins = os.getenv("CORS_ORIGINS", "*")
    CORS_ORIGINS = "*" if _origins.strip() == "*" else [o.strip() for o in _origins.split(",") if o.strip()]
