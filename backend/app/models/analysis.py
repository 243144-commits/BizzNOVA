"""Market, competitor, opportunity, risk models."""
from sqlalchemy import Column, String, Integer, ForeignKey, Text, Float, JSON, Enum
from sqlalchemy.orm import relationship
import enum

from app.models.base import BaseModel


class RiskLevel(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class Competitor(BaseModel):
    """A known competitor of a startup."""
    __tablename__ = "competitors"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    product = Column(Text, nullable=True)
    pricing = Column(String(255), nullable=True)
    target_audience = Column(Text, nullable=True)
    strengths = Column(Text, nullable=True)
    weaknesses = Column(Text, nullable=True)
    features = Column(Text, nullable=True)
    business_model = Column(String(100), nullable=True)
    market_position = Column(String(100), nullable=True)
    website = Column(String(500), nullable=True)

    startup = relationship("Startup", back_populates="competitors")


class MarketAnalysis(BaseModel):
    """Market analysis for a startup."""
    __tablename__ = "market_analyses"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    target_customer = Column(Text, nullable=True)
    customer_pain = Column(Text, nullable=True)
    existing_alternatives = Column(Text, nullable=True)
    demand_signals = Column(Text, nullable=True)
    market_size_assumption = Column(Text, nullable=True)
    pricing_assumption = Column(Text, nullable=True)
    adoption_barriers = Column(Text, nullable=True)
    market_trends = Column(Text, nullable=True)
    opportunity_score = Column(Integer, default=0)
    analysis_json = Column(JSON, nullable=True)

    startup = relationship("Startup")


class CustomerPersona(BaseModel):
    """AI-generated customer persona, editable by founder."""
    __tablename__ = "customer_personas"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    age_range = Column(String(50), nullable=True)
    occupation = Column(String(255), nullable=True)
    problem = Column(Text, nullable=True)
    current_solution = Column(Text, nullable=True)
    pain_points = Column(Text, nullable=True)
    buying_motivation = Column(Text, nullable=True)
    budget_sensitivity = Column(String(50), nullable=True)
    adoption_barriers = Column(Text, nullable=True)

    startup = relationship("Startup")


class Opportunity(BaseModel):
    """An opportunity surfaced by the opportunity radar."""
    __tablename__ = "opportunities"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), nullable=False)
    category = Column(String(100), nullable=True)  # segment, pricing, feature, geography, partnership
    description = Column(Text, nullable=True)
    rationale = Column(Text, nullable=True)
    impact_score = Column(Integer, default=0)
    is_explored = Column(Integer, default=0)

    startup = relationship("Startup")


class Risk(BaseModel):
    """A risk surfaced by the risk radar."""
    __tablename__ = "risks"

    startup_id = Column(Integer, ForeignKey("startups.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(500), nullable=False)
    category = Column(String(100), nullable=True)
    level = Column(Enum(RiskLevel), default=RiskLevel.MEDIUM, nullable=False)
    reason = Column(Text, nullable=True)
    evidence = Column(Text, nullable=True)
    impact = Column(Text, nullable=True)
    recommended_action = Column(Text, nullable=True)
    is_resolved = Column(Integer, default=0)

    startup = relationship("Startup")
