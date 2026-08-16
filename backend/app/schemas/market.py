"""Schemas for market analysis, personas, competitors."""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# --- Market Analysis ---

class MarketAnalysisCreate(BaseModel):
    target_customer: str = Field(min_length=1)
    customer_pain: str = Field(min_length=1)
    existing_alternatives: str
    demand_signals: str
    market_size_assumption: str
    pricing_assumption: str
    adoption_barriers: str
    market_trends: str


class MarketAnalysisUpdate(BaseModel):
    target_customer: Optional[str] = None
    customer_pain: Optional[str] = None
    existing_alternatives: Optional[str] = None
    demand_signals: Optional[str] = None
    market_size_assumption: Optional[str] = None
    pricing_assumption: Optional[str] = None
    adoption_barriers: Optional[str] = None
    market_trends: Optional[str] = None
    opportunity_score: Optional[int] = None


class MarketAnalysisPublic(BaseModel):
    id: int
    startup_id: int
    target_customer: Optional[str] = None
    customer_pain: Optional[str] = None
    existing_alternatives: Optional[str] = None
    demand_signals: Optional[str] = None
    market_size_assumption: Optional[str] = None
    pricing_assumption: Optional[str] = None
    adoption_barriers: Optional[str] = None
    market_trends: Optional[str] = None
    opportunity_score: int
    analysis_json: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MarketAnalysisGenerateResponse(BaseModel):
    opportunity_score: float
    factors: Dict[str, int]
    weights: Dict[str, float]
    persona_suggestions: List[Dict[str, Any]]  # AI-suggested personas
    insights: Dict[str, List[str]]  # {facts: [...], assumptions: [...], ai_estimates: [...]}
    source: str  # "ai" | "deterministic-fallback"


# --- Customer Personas ---

class CustomerPersonaCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    age_range: Optional[str] = None
    occupation: Optional[str] = None
    problem: Optional[str] = None
    current_solution: Optional[str] = None
    pain_points: Optional[str] = None
    buying_motivation: Optional[str] = None
    budget_sensitivity: Optional[str] = None
    adoption_barriers: Optional[str] = None


class CustomerPersonaUpdate(BaseModel):
    name: Optional[str] = None
    age_range: Optional[str] = None
    occupation: Optional[str] = None
    problem: Optional[str] = None
    current_solution: Optional[str] = None
    pain_points: Optional[str] = None
    buying_motivation: Optional[str] = None
    budget_sensitivity: Optional[str] = None
    adoption_barriers: Optional[str] = None


class CustomerPersonaPublic(BaseModel):
    id: int
    startup_id: int
    name: str
    age_range: Optional[str] = None
    occupation: Optional[str] = None
    problem: Optional[str] = None
    current_solution: Optional[str] = None
    pain_points: Optional[str] = None
    buying_motivation: Optional[str] = None
    budget_sensitivity: Optional[str] = None
    adoption_barriers: Optional[str] = None

    class Config:
        from_attributes = True


class PersonaGenerateRequest(BaseModel):
    target_customer: str = Field(min_length=1)
    count: int = 2  # How many personas to generate


# --- Competitors ---

class CompetitorCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    product: Optional[str] = None
    pricing: Optional[str] = None
    target_audience: Optional[str] = None
    strengths: Optional[str] = None
    weaknesses: Optional[str] = None
    features: Optional[str] = None
    business_model: Optional[str] = None
    market_position: Optional[str] = None
    website: Optional[str] = None


class CompetitorUpdate(BaseModel):
    name: Optional[str] = None
    product: Optional[str] = None
    pricing: Optional[str] = None
    target_audience: Optional[str] = None
    strengths: Optional[str] = None
    weaknesses: Optional[str] = None
    features: Optional[str] = None
    business_model: Optional[str] = None
    market_position: Optional[str] = None
    website: Optional[str] = None


class CompetitorPublic(BaseModel):
    id: int
    startup_id: int
    name: str
    product: Optional[str] = None
    pricing: Optional[str] = None
    target_audience: Optional[str] = None
    strengths: Optional[str] = None
    weaknesses: Optional[str] = None
    features: Optional[str] = None
    business_model: Optional[str] = None
    market_position: Optional[str] = None
    website: Optional[str] = None

    class Config:
        from_attributes = True


class GapAnalysisResponse(BaseModel):
    feature_gaps: List[str]
    pricing_gaps: List[str]
    customer_gaps: List[str]
    geographic_gaps: List[str]
    service_gaps: List[str]
    positioning_gaps: List[str]
    opportunities: List[str]
    source: str  # "ai" | "deterministic-fallback"
    warning: Optional[str] = None
