"""Startup-related models."""
from sqlalchemy import Column, String, Integer, ForeignKey, Text, Float, JSON, Enum
from sqlalchemy.orm import relationship
import enum

from app.models.base import BaseModel


class StartupStage(str, enum.Enum):
    IDEA = "IDEA"
    VALIDATION = "VALIDATION"
    MVP = "MVP"
    EARLY_TRACTION = "EARLY_TRACTION"
    GROWTH = "GROWTH"
    SCALE = "SCALE"


class Startup(BaseModel):
    """The core startup record owned by a founder."""
    __tablename__ = "startups"

    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False, index=True)
    one_line_idea = Column(String(500), nullable=False)
    problem = Column(Text, nullable=True)
    solution = Column(Text, nullable=True)
    target_customers = Column(Text, nullable=True)
    industry = Column(String(255), nullable=True, index=True)
    location = Column(String(255), nullable=True)
    business_model = Column(String(100), nullable=True)
    expected_pricing = Column(String(255), nullable=True)
    stage = Column(Enum(StartupStage), default=StartupStage.IDEA, nullable=False)
    team_size = Column(Integer, default=1)
    estimated_budget = Column(Integer, default=0)
    current_funding = Column(Integer, default=0)
    product_status = Column(String(100), nullable=True)
    logo_url = Column(String(500), nullable=True)
    website = Column(String(500), nullable=True)

    owner = relationship("User", back_populates="startups_owned")
    members = relationship("StartupMember", back_populates="startup", cascade="all, delete-orphan")
    tasks = relationship("Task", back_populates="startup", cascade="all, delete-orphan")
    metrics = relationship("Metric", back_populates="startup", cascade="all, delete-orphan")
    competitors = relationship("Competitor", back_populates="startup", cascade="all, delete-orphan")
    ideas = relationship("StartupIdea", back_populates="startup", cascade="all, delete-orphan")


class StartupMember(BaseModel):
    """Team members associated with a startup."""
    __tablename__ = "startup_members"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(100), nullable=True)
    is_cofounder = Column(Integer, default=0)  # 0/1 for SQLite/PG compatibility

    startup = relationship("Startup", back_populates="members")
    user = relationship("User")


class StartupIdea(BaseModel):
    """A specific idea version analysed by the AI."""
    __tablename__ = "startup_ideas"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    description = Column(Text, nullable=False)
    problem_clarity_score = Column(Integer, default=0)
    market_potential_score = Column(Integer, default=0)
    competition_score = Column(Integer, default=0)
    differentiation_score = Column(Integer, default=0)
    monetization_score = Column(Integer, default=0)
    scalability_score = Column(Integer, default=0)
    execution_score = Column(Integer, default=0)
    overall_score = Column(Integer, default=0)
    analysis_json = Column(JSON, nullable=True)  # Full AI breakdown

    startup = relationship("Startup", back_populates="ideas")
