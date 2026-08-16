from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class BusinessModelBase(BaseModel):
    model_type: str
    revenue_source: Optional[str] = None
    pricing: Optional[str] = None
    cost_structure: Optional[str] = None
    customer_acquisition: Optional[str] = None
    estimated_margin: Optional[float] = 0.0

class BusinessModelCreate(BusinessModelBase):
    pass

class BusinessModelResponse(BusinessModelBase):
    id: int
    startup_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class RevenueScenarioBase(BaseModel):
    name: str
    customers: int = 0
    price: float = 0.0
    monthly_growth_rate: float = 0.0
    churn_rate: float = 0.0
    monthly_operating_cost: float = 0.0
    monthly_marketing_cost: float = 0.0
    months: int = 12

class RevenueScenarioCreate(RevenueScenarioBase):
    pass

class RevenueScenarioResponse(RevenueScenarioBase):
    id: int
    startup_id: int
    monthly_revenue: float
    annual_revenue: float
    total_costs: float
    estimated_profit: float
    break_even_month: Optional[int]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class MVPFeatureBase(BaseModel):
    name: str
    description: Optional[str] = None
    priority: Optional[str] = "Medium"
    impact: Optional[str] = "Medium"
    estimated_effort: Optional[str] = "Medium"
    status: Optional[str] = "To Do"

class MVPFeatureCreate(MVPFeatureBase):
    pass

class MVPFeatureUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    impact: Optional[str] = None
    estimated_effort: Optional[str] = None
    status: Optional[str] = None

class MVPFeatureResponse(MVPFeatureBase):
    id: int
    startup_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class RoadmapBase(BaseModel):
    phase: int
    name: str
    goals: Optional[str] = None
    tasks: Optional[str] = None
    metrics: Optional[str] = None
    risks: Optional[str] = None
    timeline: Optional[str] = None

class RoadmapCreate(RoadmapBase):
    pass

class RoadmapResponse(RoadmapBase):
    id: int
    startup_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
