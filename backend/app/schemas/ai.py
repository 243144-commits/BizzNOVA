"""AI analysis request/response schemas."""
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class IdeaAnalysisRequest(BaseModel):
    startup_id: int
    idea_text: str = Field(min_length=10, max_length=5000)


class IdeaAnalysisResponse(BaseModel):
    overall_score: int
    problem_strength: int
    market_potential: int
    competition: int
    differentiation: int
    monetization: int
    scalability: int
    execution_difficulty: int
    explanation: Dict[str, str]
    recommendations: List[str]
    is_estimate: bool = True  # All AI outputs are estimates unless grounded by user data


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


class HealthScoreResponse(BaseModel):
    overall: int
    validation: int
    market: int
    product: int
    traction: int
    financial: int
    execution: int
    trend: str  # "up" | "down" | "stable"
    weakest_area: str
    strongest_area: str
    recommended_action: str
    computed_at: datetime
