"""Task, Metric, and Roadmap models."""
from sqlalchemy import Column, String, Integer, Float, ForeignKey, Text, DateTime, JSON, Enum
from sqlalchemy.orm import relationship
import enum

from app.models.base import BaseModel


class TaskStatus(str, enum.Enum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    BLOCKED = "BLOCKED"
    COMPLETED = "COMPLETED"


class TaskPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class Task(BaseModel):
    """A task within a startup."""
    __tablename__ = "tasks"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(Enum(TaskPriority), default=TaskPriority.MEDIUM, nullable=False)
    status = Column(Enum(TaskStatus), default=TaskStatus.TODO, nullable=False)
    deadline = Column(DateTime(timezone=True), nullable=True)
    assigned_user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    ai_recommended = Column(Integer, default=0)  # 0/1 flag

    startup = relationship("Startup", back_populates="tasks")
    assignee = relationship("User", foreign_keys=[assigned_user_id])


class Metric(BaseModel):
    """A time-series metric entry for a startup (e.g. users, revenue)."""
    __tablename__ = "metrics"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)  # 'users', 'revenue', 'active_users', etc.
    value = Column(Float, nullable=False)
    recorded_at = Column(DateTime(timezone=True), nullable=False)
    note = Column(Text, nullable=True)

    startup = relationship("Startup", back_populates="metrics")


class Roadmap(BaseModel):
    """AI-generated or founder-edited roadmap."""
    __tablename__ = "roadmaps"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    phase = Column(Integer, nullable=False)
    name = Column(String(255), nullable=False)
    goals = Column(Text, nullable=True)
    tasks = Column(Text, nullable=True)
    metrics = Column(Text, nullable=True)
    risks = Column(Text, nullable=True)
    timeline = Column(String(255), nullable=True)

    startup = relationship("Startup")


class Milestone(BaseModel):
    """A founder milestone (idea validated, first customer, etc.)."""
    __tablename__ = "milestones"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    is_achieved = Column(Integer, default=0)
    achieved_at = Column(DateTime(timezone=True), nullable=True)
    target_date = Column(DateTime(timezone=True), nullable=True)

    startup = relationship("Startup")
