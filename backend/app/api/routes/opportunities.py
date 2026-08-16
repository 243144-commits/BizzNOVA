"""Opportunity + Risk radar routes."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.analysis import Opportunity, Risk, RiskLevel
from app.models.business import AIAnalysis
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
class OpportunityCreate(BaseModel):
    title: str
    category: Optional[str] = None
    description: Optional[str] = None
    rationale: Optional[str] = None
    impact_score: int = 0


class OpportunityUpdate(BaseModel):
    is_explored: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    rationale: Optional[str] = None
    impact_score: Optional[int] = None


class OpportunityPublic(BaseModel):
    id: int
    startup_id: int
    title: str
    category: Optional[str]
    description: Optional[str]
    rationale: Optional[str]
    impact_score: int
    is_explored: int
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class RiskCreate(BaseModel):
    title: str
    category: Optional[str] = None
    level: RiskLevel = RiskLevel.MEDIUM
    reason: Optional[str] = None
    evidence: Optional[str] = None
    impact: Optional[str] = None
    recommended_action: Optional[str] = None


class RiskUpdate(BaseModel):
    is_resolved: Optional[int] = None
    level: Optional[RiskLevel] = None
    recommended_action: Optional[str] = None


class RiskPublic(BaseModel):
    id: int
    startup_id: int
    title: str
    category: Optional[str]
    level: RiskLevel
    reason: Optional[str]
    evidence: Optional[str]
    impact: Optional[str]
    recommended_action: Optional[str]
    is_resolved: int
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


class GenerateRadarResponse(BaseModel):
    opportunities: List[OpportunityPublic]
    risks: List[RiskPublic]
    source: str


# ---------- Opportunities ----------
@router.get("/startup/{startup_id}/opportunities", response_model=List[OpportunityPublic])
async def list_opportunities(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    return db.query(Opportunity).filter(Opportunity.startup_id == startup_id).all()


@router.post("/startup/{startup_id}/opportunities", response_model=OpportunityPublic)
async def create_opportunity(
    startup_id: int,
    payload: OpportunityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    opp = Opportunity(startup_id=startup_id, **payload.model_dump())
    db.add(opp)
    db.commit()
    db.refresh(opp)
    return opp


@router.patch("/opportunities/{opportunity_id}", response_model=OpportunityPublic)
async def update_opportunity(
    opportunity_id: int,
    payload: OpportunityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    opp = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    _verify_owner(opp.startup_id, current_user, db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(opp, k, v)
    db.commit()
    db.refresh(opp)
    return opp


@router.delete("/opportunities/{opportunity_id}", status_code=204)
async def delete_opportunity(
    opportunity_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    opp = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found")
    _verify_owner(opp.startup_id, current_user, db)
    db.delete(opp)
    db.commit()


# ---------- Risks ----------
@router.get("/startup/{startup_id}/risks", response_model=List[RiskPublic])
async def list_risks(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    return db.query(Risk).filter(Risk.startup_id == startup_id).all()


@router.post("/startup/{startup_id}/risks", response_model=RiskPublic)
async def create_risk(
    startup_id: int,
    payload: RiskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    risk = Risk(startup_id=startup_id, **payload.model_dump())
    db.add(risk)
    db.commit()
    db.refresh(risk)
    return risk


@router.patch("/risks/{risk_id}", response_model=RiskPublic)
async def update_risk(
    risk_id: int,
    payload: RiskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    risk = db.query(Risk).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")
    _verify_owner(risk.startup_id, current_user, db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(risk, k, v)
    db.commit()
    db.refresh(risk)
    return risk


@router.delete("/risks/{risk_id}", status_code=204)
async def delete_risk(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    risk = db.query(Risk).filter(Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")
    _verify_owner(risk.startup_id, current_user, db)
    db.delete(risk)
    db.commit()


# ---------- AI Radar generation ----------
@router.post("/startup/{startup_id}/radar/generate", response_model=GenerateRadarResponse)
async def generate_radar(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """AI-generate opportunities and risks from the startup's structured data."""
    startup = _verify_owner(startup_id, current_user, db)

    # Pull supporting context
    from app.models.task_metric import Metric, Task
    from app.models.analysis import Competitor

    metric_count = db.query(Metric).filter(Metric.startup_id == startup_id).count()
    task_total = db.query(Task).filter(Task.startup_id == startup_id).count()
    task_done = db.query(Task).filter(
        Task.startup_id == startup_id, Task.status == "COMPLETED"
    ).count()
    competitor_count = db.query(Competitor).filter(Competitor.startup_id == startup_id).count()

    result = await ai_service.opportunity_risk_radar({
        "name": startup.name,
        "one_line_idea": startup.one_line_idea,
        "industry": startup.industry,
        "target_customers": startup.target_customers,
        "stage": str(getattr(startup.stage, "value", startup.stage) or "IDEA"),
        "team_size": startup.team_size,
        "estimated_budget": startup.estimated_budget,
        "current_funding": startup.current_funding,
        "metric_count": metric_count,
        "task_total": task_total,
        "task_done": task_done,
        "competitor_count": competitor_count,
    })

    # Persist new opportunities/risks (skip duplicates by title).
    existing_opp_titles = {
        o.title for o in db.query(Opportunity).filter(Opportunity.startup_id == startup_id).all()
    }
    for o in result.get("opportunities", []):
        if o["title"] in existing_opp_titles:
            continue
        db.add(Opportunity(
            startup_id=startup_id,
            title=o["title"],
            category=o.get("category"),
            description=o.get("description"),
            rationale=o.get("rationale"),
            impact_score=int(o.get("impact_score", 0)),
        ))

    existing_risk_titles = {
        r.title for r in db.query(Risk).filter(Risk.startup_id == startup_id).all()
    }
    for r in result.get("risks", []):
        if r["title"] in existing_risk_titles:
            continue
        try:
            level = RiskLevel(r.get("level", "MEDIUM"))
        except ValueError:
            level = RiskLevel.MEDIUM
        db.add(Risk(
            startup_id=startup_id,
            title=r["title"],
            category=r.get("category"),
            level=level,
            reason=r.get("reason"),
            impact=r.get("impact"),
            recommended_action=r.get("recommended_action"),
        ))

    db.add(AIAnalysis(
        startup_id=startup_id,
        analysis_type="radar",
        response=result,
        model=result.get("source", "deterministic-fallback"),
    ))
    db.commit()

    # Return current state of both
    opps = db.query(Opportunity).filter(Opportunity.startup_id == startup_id).all()
    risks = db.query(Risk).filter(Risk.startup_id == startup_id).all()
    return GenerateRadarResponse(
        opportunities=opps,
        risks=risks,
        source=result.get("source", "deterministic-fallback"),
    )
