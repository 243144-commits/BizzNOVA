"""Community, networking, competition, and audit models."""
from sqlalchemy import Column, String, Integer, ForeignKey, Text, DateTime, JSON
from sqlalchemy.orm import relationship

from app.models.base import BaseModel


class Connection(BaseModel):
    """A connection/follow between two users."""
    __tablename__ = "connections"

    requester_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    receiver_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(String(50), default="PENDING")  # PENDING, ACCEPTED, REJECTED
    message = Column(Text, nullable=True)


class MentorRequest(BaseModel):
    """Founder request to a mentor."""
    __tablename__ = "mentor_requests"

    founder_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    mentor_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=True)
    topic = Column(String(500), nullable=True)
    message = Column(Text, nullable=True)
    status = Column(String(50), default="PENDING")  # PENDING, ACCEPTED, DECLINED, COMPLETED


class Competition(BaseModel):
    """A BizzNova-hosted competition."""
    __tablename__ = "competitions"

    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)  # AI, Student, Sustainable, etc.
    deadline = Column(DateTime(timezone=True), nullable=True)
    prize = Column(Text, nullable=True)
    is_active = Column(Integer, default=1)
    judges = Column(Text, nullable=True)  # JSON string of judge ids

    entries = relationship("CompetitionEntry", back_populates="competition", cascade="all, delete-orphan")


class CompetitionEntry(BaseModel):
    """A startup submitted to a competition."""
    __tablename__ = "competition_entries"

    competition_id = Column(Integer, ForeignKey("competitions.id", ondelete="CASCADE"), nullable=False)
    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    submission_text = Column(Text, nullable=True)

    competition = relationship("Competition", back_populates="entries")
    startup = relationship("Startup")
    score = relationship("CompetitionScore", back_populates="entry", uselist=False, cascade="all, delete-orphan")


class CompetitionScore(BaseModel):
    """Scoring record for a competition entry."""
    __tablename__ = "competition_scores"

    entry_id = Column(Integer, ForeignKey("competition_entries.id", ondelete="CASCADE"), unique=True, nullable=False)
    innovation_score = Column(Integer, default=0)
    problem_score = Column(Integer, default=0)
    market_score = Column(Integer, default=0)
    execution_score = Column(Integer, default=0)
    business_model_score = Column(Integer, default=0)
    total_score = Column(Integer, default=0)
    judge_notes = Column(Text, nullable=True)

    entry = relationship("CompetitionEntry", back_populates="score")


class AuditLog(BaseModel):
    """Admin audit log of significant actions."""
    __tablename__ = "audit_logs"

    actor_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(255), nullable=False)
    entity_type = Column(String(100), nullable=True)
    entity_id = Column(Integer, nullable=True)
    details = Column(JSON, nullable=True)


class Document(BaseModel):
    """An uploaded document (pitch deck, contract, etc.)."""
    __tablename__ = "documents"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), nullable=False)
    file_url = Column(String(500), nullable=False)
    file_type = Column(String(50), nullable=True)
    size = Column(Integer, default=0)

    startup = relationship("Startup")
