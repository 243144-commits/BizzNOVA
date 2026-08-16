"""Funding profile + funding plan + investor summary routes."""
from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.task_metric import Metric, Task
from app.models.analysis import Competitor
from app.models.business import FundingProfile, FundingPlan, AIAnalysis
from app.services.ai_service import ai_service

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    return startup


# ---------- Schemas ----------
class FundingProfileCreate(BaseModel):
    monthly_revenue: float = 0.0
    monthly_burn: float = 0.0
    current_cash: float = 0.0
    users: int = 0
    growth_rate: float = 0.0
    team_size: int = 1
    funding_needed: float = 0.0
    target_market_size: Optional[str] = None


class FundingProfilePublic(FundingProfileCreate):
    id: int
    startup_id: int
    readiness_score: int
    analysis_json: Optional[dict] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class FundingPlanCreate(BaseModel):
    funding_target: float = Field(gt=0)
    product_allocation: float = 0.0
    marketing_allocation: float = 0.0
    operations_allocation: float = 0.0
    team_allocation: float = 0.0
    other_allocation: float = 0.0


class FundingPlanPublic(FundingPlanCreate):
    id: int
    startup_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class InvestorSummaryResponse(BaseModel):
    headline: str
    summary: str
    metrics_block: dict
    ask_block: dict
    bullets: List[str]
    source: str
    generated_at: str


# ---------- Funding profile ----------
def _compute_readiness(profile: FundingProfile, startup: Startup, db: Session) -> int:
    """Deterministic readiness score (0-100)."""
    score = 0
    # Revenue traction
    if profile.monthly_revenue and profile.monthly_revenue > 0:
        score += min(25, int(profile.monthly_revenue / 1000))
    # Cash runway
    if profile.monthly_burn and profile.monthly_burn > 0:
        runway = profile.current_cash / profile.monthly_burn if profile.monthly_burn else 999
        if runway >= 12:
            score += 20
        elif runway >= 6:
            score += 12
        elif runway >= 3:
            score += 6
    # Growth
    if profile.growth_rate and profile.growth_rate > 0:
        score += min(20, int(profile.growth_rate * 2))
    # Users
    if profile.users and profile.users > 0:
        score += min(15, int(profile.users / 100))
    # Team
    score += min(10, profile.team_size * 2)
    # Stage bonus
    stage = str(getattr(startup.stage, "value", startup.stage) or "IDEA").upper()
    stage_bonus = {"IDEA": 0, "VALIDATION": 3, "MVP": 6, "EARLY_TRACTION": 10, "GROWTH": 13, "SCALE": 15}.get(stage, 0)
    score += stage_bonus
    return max(0, min(100, score))


@router.get("/startup/{startup_id}/funding-profile", response_model=FundingProfilePublic)
async def get_funding_profile(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    startup = _verify_owner(startup_id, current_user, db)
    profile = db.query(FundingProfile).filter(FundingProfile.startup_id == startup_id).first()
    if not profile:
        profile = FundingProfile(startup_id=startup_id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.put("/startup/{startup_id}/funding-profile", response_model=FundingProfilePublic)
async def upsert_funding_profile(
    startup_id: int,
    payload: FundingProfileCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    startup = _verify_owner(startup_id, current_user, db)
    profile = db.query(FundingProfile).filter(FundingProfile.startup_id == startup_id).first()
    if not profile:
        profile = FundingProfile(startup_id=startup_id, **payload.model_dump())
        db.add(profile)
    else:
        for k, v in payload.model_dump().items():
            setattr(profile, k, v)

    profile.readiness_score = _compute_readiness(profile, startup, db)
    db.commit()
    db.refresh(profile)
    return profile


# ---------- Funding plans ----------
@router.get("/startup/{startup_id}/funding-plans", response_model=List[FundingPlanPublic])
async def list_funding_plans(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    return db.query(FundingPlan).filter(FundingPlan.startup_id == startup_id).all()


@router.post("/startup/{startup_id}/funding-plans", response_model=FundingPlanPublic)
async def create_funding_plan(
    startup_id: int,
    payload: FundingPlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    plan = FundingPlan(startup_id=startup_id, **payload.model_dump())
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@router.delete("/startup/{startup_id}/funding-plans/{plan_id}", status_code=204)
async def delete_funding_plan(
    startup_id: int,
    plan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    plan = db.query(FundingPlan).filter(
        FundingPlan.startup_id == startup_id, FundingPlan.id == plan_id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    db.delete(plan)
    db.commit()


# ---------- Investor summary (AI) ----------
@router.post("/startup/{startup_id}/investor-summary", response_model=InvestorSummaryResponse)
async def investor_summary(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate a 1-page investor summary from structured inputs."""
    startup = _verify_owner(startup_id, current_user, db)
    profile = db.query(FundingProfile).filter(FundingProfile.startup_id == startup_id).first()
    metrics = db.query(Metric).filter(Metric.startup_id == startup_id).order_by(Metric.recorded_at.asc()).all()
    task_total = db.query(Task).filter(Task.startup_id == startup_id).count()
    task_done = db.query(Task).filter(Task.startup_id == startup_id, Task.status == "COMPLETED").count()
    competitor_count = db.query(Competitor).filter(Competitor.startup_id == startup_id).count()

    result = await ai_service.investor_summary({
        "name": startup.name,
        "one_line_idea": startup.one_line_idea,
        "problem": startup.problem,
        "solution": startup.solution,
        "industry": startup.industry,
        "target_customers": startup.target_customers,
        "stage": str(getattr(startup.stage, "value", startup.stage) or "IDEA"),
        "team_size": startup.team_size,
        "estimated_budget": startup.estimated_budget,
        "current_funding": startup.current_funding,
        "business_model": startup.business_model,
        "profile": {
            "monthly_revenue": profile.monthly_revenue if profile else 0,
            "monthly_burn": profile.monthly_burn if profile else 0,
            "current_cash": profile.current_cash if profile else 0,
            "users": profile.users if profile else 0,
            "growth_rate": profile.growth_rate if profile else 0,
            "funding_needed": profile.funding_needed if profile else 0,
            "readiness_score": profile.readiness_score if profile else 0,
        },
        "metrics_count": len(metrics),
        "task_total": task_total,
        "task_done": task_done,
        "competitor_count": competitor_count,
    })

    db.add(AIAnalysis(
        startup_id=startup_id,
        analysis_type="investor_summary",
        response=result,
        model=result.get("source", "deterministic-fallback"),
    ))
    db.commit()
    return InvestorSummaryResponse(**result, generated_at=datetime.now(timezone.utc).isoformat())
