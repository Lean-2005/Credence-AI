"""
Database Models
------------------
SQLite by default (zero setup - the file lives at backend/instance/credence.db
and is created automatically on first run). Point DATABASE_URL at Postgres/
MySQL for production; SQLAlchemy handles the rest without code changes.
"""

from datetime import datetime, timezone
import bcrypt
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def _utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default="user")  # 'user' | 'admin'
    created_at = db.Column(db.DateTime, default=_utcnow)

    analyses = db.relationship("AnalysisHistory", backref="user", lazy=True, cascade="all, delete-orphan")

    def set_password(self, raw_password: str):
        self.password_hash = bcrypt.hashpw(raw_password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

    def check_password(self, raw_password: str) -> bool:
        try:
            return bcrypt.checkpw(raw_password.encode("utf-8"), self.password_hash.encode("utf-8"))
        except Exception:
            return False

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AnalysisHistory(db.Model):
    __tablename__ = "analysis_history"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True, index=True)  # nullable = anonymous use allowed

    input_type = db.Column(db.String(20))          # text | url | social_post | image
    input_preview = db.Column(db.Text)              # first ~300 chars of analyzed text
    source_domain = db.Column(db.String(255), nullable=True)
    language = db.Column(db.String(10), nullable=True)
    domain_detected = db.Column(db.String(50), nullable=True)

    credibility_score = db.Column(db.Float)
    verdict = db.Column(db.String(50))

    full_result_json = db.Column(db.Text)            # complete pipeline JSON, for re-viewing a past report
    created_at = db.Column(db.DateTime, default=_utcnow, index=True)

    def to_dict(self, include_full=False):
        d = {
            "id": self.id,
            "input_type": self.input_type,
            "input_preview": self.input_preview,
            "source_domain": self.source_domain,
            "language": self.language,
            "domain_detected": self.domain_detected,
            "credibility_score": self.credibility_score,
            "verdict": self.verdict,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_full:
            d["full_result"] = self.full_result_json
        return d
