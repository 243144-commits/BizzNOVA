"""Startup CRUD routes."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.schemas.startup import StartupCreate, StartupUpdate, StartupPublic

router = APIRouter()


@router.get("/", response_model=List[StartupPublic])
async def list_my_startups(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all startups owned by the current user."""
    startups = db.query(Startup).filter(Startup.owner_id == current_user.id).all()
    return [StartupPublic.model_validate(s) for s in startups]


@router.post("/", response_model=StartupPublic, status_code=status.HTTP_201_CREATED)
async def create_startup(
    payload: StartupCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new startup owned by the current user."""
    startup = Startup(owner_id=current_user.id, **payload.model_dump())
    db.add(startup)
    db.commit()
    db.refresh(startup)
    return StartupPublic.model_validate(startup)


@router.get("/{startup_id}", response_model=StartupPublic)
async def get_startup(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve a single startup by id (must be owner)."""
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your startup")
    return StartupPublic.model_validate(startup)


@router.patch("/{startup_id}", response_model=StartupPublic)
async def update_startup(
    startup_id: int,
    payload: StartupUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Update a startup's fields."""
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")
    if startup.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your startup")

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(startup, k, v)
    db.commit()
    db.refresh(startup)
    return StartupPublic.model_validate(startup)


@router.delete("/{startup_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_startup(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Delete a startup (owner only)."""
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")
    if startup.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not your startup")
    db.delete(startup)
    db.commit()
    return None
