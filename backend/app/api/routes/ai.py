"""AI endpoints - idea analysis, health, next actions, etc.

AI calls are server-side only. If no API key is configured, deterministic
fallback logic is used so the demo never breaks.
"""
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.startup import StartupIdea
from app.models.business import AIAnalysis
from app.schemas.ai import IdeaAnalysisRequest, IdeaAnalysisResponse

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    return startup


@router.post("/idea/analyze", response_model=IdeaAnalysisResponse)
async def analyze_idea(
    payload: IdeaAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Run idea analysis. Persists the result and returns structured scores."""
    startup = _verify_owner(payload.startup_id, current_user, db)

    # Try AI; fall back to deterministic scoring if unavailable.
    from app.services.ai_service import ai_service
    result = await ai_service.analyze_idea(payload.idea_text, startup_context={
        "name": startup.name,
        "industry": startup.industry,
        "target_customers": startup.target_customers,
    })

    # Persist
    idea = StartupIdea(
        startup_id=startup.id,
        description=payload.idea_text,
        problem_clarity_score=result["problem_strength"],
        market_potential_score=result["market_potential"],
        competition_score=result["competition"],
        differentiation_score=result["differentiation"],
        monetization_score=result["monetization"],
        scalability_score=result["scalability"],
        execution_score=result["execution_difficulty"],
        overall_score=result["overall_score"],
        analysis_json=result,
    )
    db.add(idea)
    db.add(AIAnalysis(
        startup_id=startup.id,
        analysis_type="idea",
        prompt=payload.idea_text,
        response=result,
        model=result.get("model", "deterministic-fallback"),
    ))
    db.commit()

    return IdeaAnalysisResponse(**result)


@router.post("/startup/{startup_id}/next-actions")
async def next_actions(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate 3 prioritized next actions for a startup."""
    startup = _verify_owner(startup_id, current_user, db)

    from app.services.ai_service import ai_service
    actions = await ai_service.next_actions(startup)
    return {"actions": actions, "generated_at": datetime.utcnow().isoformat()}


@router.get("/startup/{startup_id}/health")
async def startup_health(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Compute a deterministic startup health score."""
    startup = _verify_owner(startup_id, current_user, db)

    from app.services.health_service import health_service
    return health_service.compute(startup, db)
