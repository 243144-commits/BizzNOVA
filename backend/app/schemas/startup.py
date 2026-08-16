"""Startup, idea, task, and metric schemas."""
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class StartupCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    one_line_idea: str = Field(min_length=1, max_length=500)
    problem: Optional[str] = None
    solution: Optional[str] = None
    target_customers: Optional[str] = None
    industry: Optional[str] = None
    location: Optional[str] = None
    business_model: Optional[str] = None
    expected_pricing: Optional[str] = None
    stage: str = "IDEA"
    team_size: int = 1
    estimated_budget: int = 0
    current_funding: int = 0
    product_status: Optional[str] = None


class StartupUpdate(BaseModel):
    name: Optional[str] = None
    one_line_idea: Optional[str] = None
    problem: Optional[str] = None
    solution: Optional[str] = None
    target_customers: Optional[str] = None
    industry: Optional[str] = None
    location: Optional[str] = None
    business_model: Optional[str] = None
    expected_pricing: Optional[str] = None
    stage: Optional[str] = None
    team_size: Optional[int] = None
    estimated_budget: Optional[int] = None
    current_funding: Optional[int] = None
    product_status: Optional[str] = None


class StartupPublic(BaseModel):
    id: int
    owner_id: int
    name: str
    one_line_idea: str
    problem: Optional[str] = None
    solution: Optional[str] = None
    target_customers: Optional[str] = None
    industry: Optional[str] = None
    location: Optional[str] = None
    business_model: Optional[str] = None
    expected_pricing: Optional[str] = None
    stage: str
    team_size: int
    estimated_budget: int
    current_funding: int
    product_status: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=500)
    description: Optional[str] = None
    priority: str = "MEDIUM"
    status: str = "TODO"
    deadline: Optional[datetime] = None
    assigned_user_id: Optional[int] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    deadline: Optional[datetime] = None
    assigned_user_id: Optional[int] = None


class TaskPublic(BaseModel):
    id: int
    startup_id: int
    title: str
    description: Optional[str] = None
    priority: str
    status: str
    deadline: Optional[datetime] = None
    assigned_user_id: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class MetricCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    value: float
    recorded_at: Optional[datetime] = None
    note: Optional[str] = None


class MetricPublic(BaseModel):
    id: int
    startup_id: int
    name: str
    value: float
    recorded_at: datetime
    note: Optional[str] = None

    class Config:
        from_attributes = True
