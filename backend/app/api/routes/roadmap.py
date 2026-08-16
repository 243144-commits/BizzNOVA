from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.startup import Startup
from app.models.task_metric import Roadmap
from app.models.business import MVPFeature
from app.schemas.business import (
    RoadmapCreate,
    RoadmapResponse,
    MVPFeatureCreate,
    MVPFeatureUpdate,
    MVPFeatureResponse
)
from app.services.ai_service import ai_service

router = APIRouter()

def _verify_owner(db: Session, startup_id: int, user_id: int) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    return startup

@router.get("/{startup_id}/features", response_model=List[MVPFeatureResponse])
async def get_features(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    return db.query(MVPFeature).filter(MVPFeature.startup_id == startup_id).all()

@router.post("/{startup_id}/features", response_model=MVPFeatureResponse)
async def create_feature(
    startup_id: int,
    data: MVPFeatureCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    feature = MVPFeature(startup_id=startup_id, **data.dict())
    db.add(feature)
    db.commit()
    db.refresh(feature)
    return feature

@router.put("/{startup_id}/features/{feature_id}", response_model=MVPFeatureResponse)
async def update_feature(
    startup_id: int,
    feature_id: int,
    data: MVPFeatureUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    feature = db.query(MVPFeature).filter(MVPFeature.startup_id == startup_id, MVPFeature.id == feature_id).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")
        
    for k, v in data.dict(exclude_unset=True).items():
        setattr(feature, k, v)
        
    db.commit()
    db.refresh(feature)
    return feature

@router.delete("/{startup_id}/features/{feature_id}")
async def delete_feature(
    startup_id: int,
    feature_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    feature = db.query(MVPFeature).filter(MVPFeature.startup_id == startup_id, MVPFeature.id == feature_id).first()
    if not feature:
        raise HTTPException(status_code=404, detail="Feature not found")
        
    db.delete(feature)
    db.commit()
    return {"status": "ok"}

@router.get("/{startup_id}/roadmap", response_model=List[RoadmapResponse])
async def get_roadmap(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    return db.query(Roadmap).filter(Roadmap.startup_id == startup_id).order_by(Roadmap.phase.asc()).all()

@router.post("/{startup_id}/roadmap/generate", response_model=List[RoadmapResponse])
async def generate_roadmap(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Generates a standard 4-phase roadmap deterministically if missing."""
    _verify_owner(db, startup_id, current_user.id)
    
    # Check if exists
    existing = db.query(Roadmap).filter(Roadmap.startup_id == startup_id).all()
    if existing:
        return existing
        
    phases = [
        Roadmap(startup_id=startup_id, phase=1, name="Validation & Prototyping", goals="Confirm demand and design.", timeline="Months 1-2"),
        Roadmap(startup_id=startup_id, phase=2, name="MVP Development", goals="Build core features.", timeline="Months 3-4"),
        Roadmap(startup_id=startup_id, phase=3, name="Beta Launch & Iteration", goals="Onboard first 100 users.", timeline="Months 5-6"),
        Roadmap(startup_id=startup_id, phase=4, name="Growth & Scaling", goals="Optimize acquisition channels.", timeline="Months 7+")
    ]
    
    db.add_all(phases)
    db.commit()
    
    return db.query(Roadmap).filter(Roadmap.startup_id == startup_id).order_by(Roadmap.phase.asc()).all()
