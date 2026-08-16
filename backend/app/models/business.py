"""Business model, revenue, funding, and other supporting models."""
from sqlalchemy import Column, String, Integer, ForeignKey, Text, Float, JSON, Enum
from sqlalchemy.orm import relationship
import enum

from app.models.base import BaseModel


class BusinessModel(BaseModel):
    """The business model chosen by the founder."""
    __tablename__ = "business_models"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    model_type = Column(String(100), nullable=False)  # SaaS, marketplace, freemium, etc.
    revenue_source = Column(Text, nullable=True)
    pricing = Column(Text, nullable=True)
    cost_structure = Column(Text, nullable=True)
    customer_acquisition = Column(Text, nullable=True)
    estimated_margin = Column(Float, default=0.0)

    startup = relationship("Startup")


class RevenueScenario(BaseModel):
    """A revenue simulation scenario (deterministic calculations)."""
    __tablename__ = "revenue_scenarios"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    customers = Column(Integer, default=0)
    price = Column(Float, default=0.0)
    monthly_growth_rate = Column(Float, default=0.0)
    churn_rate = Column(Float, default=0.0)
    monthly_operating_cost = Column(Float, default=0.0)
    monthly_marketing_cost = Column(Float, default=0.0)
    months = Column(Integer, default=12)
    # Computed and cached for fast retrieval; recomputed on update.
    monthly_revenue = Column(Float, default=0.0)
    annual_revenue = Column(Float, default=0.0)
    total_costs = Column(Float, default=0.0)
    estimated_profit = Column(Float, default=0.0)
    break_even_month = Column(Integer, nullable=True)

    startup = relationship("Startup")


class FundingProfile(BaseModel):
    """Funding readiness inputs for a startup."""
    __tablename__ = "funding_profiles"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False, unique=True)
    monthly_revenue = Column(Float, default=0.0)
    monthly_burn = Column(Float, default=0.0)
    current_cash = Column(Float, default=0.0)
    users = Column(Integer, default=0)
    growth_rate = Column(Float, default=0.0)
    team_size = Column(Integer, default=1)
    funding_needed = Column(Float, default=0.0)
    target_market_size = Column(Text, nullable=True)
    readiness_score = Column(Integer, default=0)
    analysis_json = Column(JSON, nullable=True)

    startup = relationship("Startup")


class FundingPlan(BaseModel):
    """Allocation of a target raise across categories."""
    __tablename__ = "funding_plans"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    funding_target = Column(Float, nullable=False)
    product_allocation = Column(Float, default=0.0)
    marketing_allocation = Column(Float, default=0.0)
    operations_allocation = Column(Float, default=0.0)
    team_allocation = Column(Float, default=0.0)
    other_allocation = Column(Float, default=0.0)

    startup = relationship("Startup")


class LegalChecklist(BaseModel):
    """A legal readiness checklist item."""
    __tablename__ = "legal_checklists"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    category = Column(String(100), nullable=False)  # registration, contracts, ip, etc.
    title = Column(String(500), nullable=False)
    description = Column(Text, nullable=True)
    is_completed = Column(Integer, default=0)

    startup = relationship("Startup")


class Notification(BaseModel):
    """In-app notification."""
    __tablename__ = "notifications"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=True)
    type = Column(String(100), nullable=True)  # task, deadline, mentor, risk, etc.
    is_read = Column(Integer, default=0)
    related_url = Column(String(500), nullable=True)


class AIAnalysis(BaseModel):
    """Cached AI analysis result. Distinguishes fact/user/assumption/estimate."""
    __tablename__ = "ai_analyses"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=True)
    analysis_type = Column(String(100), nullable=False)  # idea, market, failure, health, etc.
    prompt = Column(Text, nullable=True)
    response = Column(JSON, nullable=True)
    model = Column(String(100), nullable=True)
    confidence = Column(Float, default=0.0)

    startup = relationship("Startup")


class MVPFeature(BaseModel):
    """A product feature for the MVP builder."""
    __tablename__ = "mvp_features"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(String(50), default="Medium")  # High, Medium, Low
    impact = Column(String(50), default="Medium")    # High, Medium, Low
    estimated_effort = Column(String(50), default="Medium")  # High, Medium, Low
    status = Column(String(50), default="To Do")     # To Do, In Progress, Done

    startup = relationship("Startup")
