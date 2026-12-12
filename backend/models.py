from datetime import datetime

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import Text
from sqlalchemy.dialects.mysql import LONGTEXT

db = SQLAlchemy()

# LONGTEXT on MySQL (test cases can be large), plain TEXT elsewhere
BigText = Text().with_variant(LONGTEXT(), "mysql")

POINTS = {"Easy": 10, "Medium": 20, "Hard": 30}


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False, index=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    submissions = db.relationship("Submission", backref="user", lazy="dynamic")

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Problem(db.Model):
    __tablename__ = "problems"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    slug = db.Column(db.String(150), unique=True, nullable=False, index=True)
    difficulty = db.Column(db.String(10), nullable=False)  # Easy / Medium / Hard
    description = db.Column(Text, nullable=False)
    input_format = db.Column(Text)
    output_format = db.Column(Text)
    constraints = db.Column(Text)
    tags = db.Column(db.String(255), default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    test_cases = db.relationship(
        "TestCase", backref="problem", cascade="all, delete-orphan", lazy="dynamic"
    )

    def to_summary(self):
        return {
            "id": self.id,
            "title": self.title,
            "slug": self.slug,
            "difficulty": self.difficulty,
            "tags": [t for t in (self.tags or "").split(",") if t],
            "points": POINTS.get(self.difficulty, 0),
        }

    def to_detail(self):
        data = self.to_summary()
        data.update(
            {
                "description": self.description,
                "input_format": self.input_format,
                "output_format": self.output_format,
                "constraints": self.constraints,
                "samples": [
                    {"input": t.input, "output": t.expected_output}
                    for t in self.test_cases.filter_by(is_sample=True).order_by(TestCase.id)
                ],
            }
        )
        return data


class TestCase(db.Model):
    __tablename__ = "test_cases"
    id = db.Column(db.Integer, primary_key=True)
    problem_id = db.Column(db.Integer, db.ForeignKey("problems.id"), nullable=False, index=True)
    input = db.Column(BigText, nullable=False)
    expected_output = db.Column(BigText, nullable=False)
    is_sample = db.Column(db.Boolean, default=False)


class Submission(db.Model):
    __tablename__ = "submissions"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False, index=True)
    problem_id = db.Column(db.Integer, db.ForeignKey("problems.id"), nullable=False, index=True)
    language = db.Column(db.String(20), nullable=False)
    code = db.Column(Text, nullable=False)
    status = db.Column(db.String(40), nullable=False)
    passed = db.Column(db.Integer, default=0)
    total = db.Column(db.Integer, default=0)
    runtime_ms = db.Column(db.Integer)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    problem = db.relationship("Problem")

    def to_dict(self, with_code=False):
        data = {
            "id": self.id,
            "problem_id": self.problem_id,
            "problem_title": self.problem.title if self.problem else None,
            "problem_slug": self.problem.slug if self.problem else None,
            "difficulty": self.problem.difficulty if self.problem else None,
            "language": self.language,
            "status": self.status,
            "passed": self.passed,
            "total": self.total,
            "runtime_ms": self.runtime_ms,
            "created_at": self.created_at.isoformat() + "Z" if self.created_at else None,
        }
        if with_code:
            data["code"] = self.code
        return data
