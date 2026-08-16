"""Market analysis + customer persona routes."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.analysis import MarketAnalysis, CustomerPersona
from app.models.business import AIAnalysis
from app.schemas.market import (
    MarketAnalysisCreate, MarketAnalysisUpdate, MarketAnalysisPublic,
    MarketAnalysisGenerateResponse,
    CustomerPersonaCreate, CustomerPersonaUpdate, CustomerPersonaPublic,
    PersonaGenerateRequest,
)

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    return startup


# --- Market Analysis ---

@router.get("/startup/{startup_id}", response_model=List[MarketAnalysisPublic])
async def list_market_analyses(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    return db.query(MarketAnalysis).filter(MarketAnalysis.startup_id == startup_id).all()


@router.post("/startup/{startup_id}", response_model=MarketAnalysisPublic)
async def create_market_analysis(
    startup_id: int,
    payload: MarketAnalysisCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    ma = MarketAnalysis(startup_id=startup_id, **payload.model_dump())
    db.add(ma)
    db.commit()
    db.refresh(ma)
    return ma


@router.patch("/{analysis_id}", response_model=MarketAnalysisPublic)
async def update_market_analysis(
    analysis_id: int,
    payload: MarketAnalysisUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ma = db.query(MarketAnalysis).filter(MarketAnalysis.id == analysis_id).first()
    if not ma:
        raise HTTPException(status_code=404, detail="Market analysis not found")
    _verify_owner(ma.startup_id, current_user, db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(ma, k, v)
    db.commit()
    db.refresh(ma)
    return ma


@router.delete("/{analysis_id}", status_code=204)
async def delete_market_analysis(
    analysis_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ma = db.query(MarketAnalysis).filter(MarketAnalysis.id == analysis_id).first()
    if not ma:
        raise HTTPException(status_code=404, detail="Market analysis not found")
    _verify_owner(ma.startup_id, current_user, db)
    db.delete(ma)
    db.commit()


@router.post("/startup/{startup_id}/generate", response_model=MarketAnalysisGenerateResponse)
async def generate_market_analysis(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """AI-generate a market opportunity score + insights from the startup's structured data."""
    startup = _verify_owner(startup_id, current_user, db)

    from app.services.ai_service import ai_service
    result = await ai_service.analyze_market({
        "name": startup.name,
        "one_line_idea": startup.one_line_idea,
        "industry": startup.industry,
        "target_customers": startup.target_customers,
        "location": startup.location,
        "business_model": startup.business_model,
        "expected_pricing": startup.expected_pricing,
    })

    # Persist as the most recent market analysis for this startup.
    ma = MarketAnalysis(
        startup_id=startup.id,
        target_customer=startup.target_customers or "",
        customer_pain=startup.problem or "",
        existing_alternatives="; ".join(p for p in result.get("insights", {}).get("assumptions", []))[:1000] if isinstance(result.get("insights"), dict) else "",
        demand_signals="",
        market_size_assumption=result.get("factors", {}).get("market_size", 0).__class__(0).__class__.__name__ and "",  # placeholder
        pricing_assumption="",
        adoption_barriers="",
        market_trends="",
        opportunity_score=int(result.get("opportunity_score", 0)),
        analysis_json=result,
    )
    # Simpler: stringify the AI factors as the assumption field.
    if isinstance(result, dict) and result.get("factors"):
        ma.market_size_assumption = ", ".join(f"{k}={v}" for k, v in result["factors"].items())
    db.add(ma)
    db.add(AIAnalysis(
        startup_id=startup.id,
        analysis_type="market",
        response=result,
        model=result.get("source", "deterministic-fallback"),
    ))
    db.commit()

    return MarketAnalysisGenerateResponse(**result)


# --- Customer Personas ---

@router.get("/personas/startup/{startup_id}", response_model=List[CustomerPersonaPublic])
async def list_personas(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    return db.query(CustomerPersona).filter(CustomerPersona.startup_id == startup_id).all()


@router.post("/personas/startup/{startup_id}", response_model=CustomerPersonaPublic)
async def create_persona(
    startup_id: int,
    payload: CustomerPersonaCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    p = CustomerPersona(startup_id=startup_id, **payload.model_dump())
    db.add(p)
    db.commit()
    db.refresh(p)
    return p


@router.patch("/personas/{persona_id}", response_model=CustomerPersonaPublic)
async def update_persona(
    persona_id: int,
    payload: CustomerPersonaUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(CustomerPersona).filter(CustomerPersona.id == persona_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Persona not found")
    _verify_owner(p.startup_id, current_user, db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return p


@router.delete("/personas/{persona_id}", status_code=204)
async def delete_persona(
    persona_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    p = db.query(CustomerPersona).filter(CustomerPersona.id == persona_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Persona not found")
    _verify_owner(p.startup_id, current_user, db)
    db.delete(p)
    db.commit()


@router.post("/personas/startup/{startup_id}/generate", response_model=List[CustomerPersonaPublic])
async def generate_personas(
    startup_id: int,
    payload: PersonaGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """AI-generate 1-3 customer personas for the target customer."""
    startup = _verify_owner(startup_id, current_user, db)

    from app.services.ai_service import ai_service
    personas = await ai_service.generate_personas(
        startup_context={
            "name": startup.name,
            "one_line_idea": startup.one_line_idea,
            "industry": startup.industry,
            "target_customers": startup.target_customers or payload.target_customer,
            "problem": startup.problem,
        },
        target_customer=payload.target_customer,
        count=payload.count,
    )

    # Persist each persona
    created: list[CustomerPersona] = []
    for p in personas:
        obj = CustomerPersona(startup_id=startup.id, **p)
        db.add(obj)
        created.append(obj)
    db.commit()
    for c in created:
        db.refresh(c)
    return created
