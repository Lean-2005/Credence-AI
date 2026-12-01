import os
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DEFAULT_SQLITE_PATH = os.path.join(BASE_DIR, "instance", "credence.db")


class Config:
    GNEWS_API_KEY = os.getenv("GNEWS_API_KEY", "")
    GOOGLE_FACT_CHECK_API_KEY = os.getenv("GOOGLE_FACT_CHECK_API_KEY", "")
    NEWSAPI_KEY = os.getenv("NEWSAPI_KEY", "")
    LOAD_HEAVY_MODELS = os.getenv("LOAD_HEAVY_MODELS", "TRUE").upper() == "TRUE"
    PORT = int(os.getenv("PORT", 5000))
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16 MB upload cap

    # ---- Database ----
    # Uses an absolute path by default so behaviour is identical no matter
    # what directory the app is launched from (a common source of "unable to
    # open database file" errors with relative SQLite URIs).
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL") or f"sqlite:///{DEFAULT_SQLITE_PATH}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # ---- Auth ----
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "dev-secret-change-this-in-production")
    JWT_ACCESS_TOKEN_EXPIRES = int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_SECONDS", 60 * 60 * 24 * 7))  # 7 days
