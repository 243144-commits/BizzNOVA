"""Competitor + gap analysis routes."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.analysis import Competitor
from app.models.business import AIAnalysis
from app.schemas.market import (
    CompetitorCreate, CompetitorUpdate, CompetitorPublic, GapAnalysisResponse,
)

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    return startup


@router.get("/startup/{startup_id}", response_model=List[CompetitorPublic])
async def list_competitors(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    return db.query(Competitor).filter(Competitor.startup_id == startup_id).order_by(Competitor.created_at.desc()).all()


@router.post("/startup/{startup_id}", response_model=CompetitorPublic)
async def create_competitor(
    startup_id: int,
    payload: CompetitorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    c = Competitor(startup_id=startup_id, **payload.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.patch("/{competitor_id}", response_model=CompetitorPublic)
async def update_competitor(
    competitor_id: int,
    payload: CompetitorUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = db.query(Competitor).filter(Competitor.id == competitor_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Competitor not found")
    _verify_owner(c.startup_id, current_user, db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return c


@router.delete("/{competitor_id}", status_code=204)
async def delete_competitor(
    competitor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    c = db.query(Competitor).filter(Competitor.id == competitor_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Competitor not found")
    _verify_owner(c.startup_id, current_user, db)
    db.delete(c)
    db.commit()


@router.post("/startup/{startup_id}/gap-analysis", response_model=GapAnalysisResponse)
async def gap_analysis(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """AI-run gap analysis across competitors (or deterministic if no API key)."""
    startup = _verify_owner(startup_id, current_user, db)
    competitors = db.query(Competitor).filter(Competitor.startup_id == startup_id).all()

    competitor_dicts = [
        {
            "name": c.name, "product": c.product, "pricing": c.pricing,
            "target_audience": c.target_audience, "strengths": c.strengths,
            "weaknesses": c.weaknesses, "features": c.features,
            "business_model": c.business_model, "market_position": c.market_position,
        }
        for c in competitors
    ]

    from app.services.ai_service import ai_service
    result = await ai_service.gap_analysis(
        startup_context={
            "name": startup.name, "one_line_idea": startup.one_line_idea,
            "target_customers": startup.target_customers, "industry": startup.industry,
            "pricing": startup.expected_pricing, "features": "",
        },
        competitors=competitor_dicts,
    )

    db.add(AIAnalysis(
        startup_id=startup.id,
        analysis_type="gap",
        response=result,
        model=result.get("source", "deterministic-fallback"),
    ))
    db.commit()

    return GapAnalysisResponse(**result)
