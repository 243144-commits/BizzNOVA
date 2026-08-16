"""User routes: list, retrieve, update profile."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.auth import UserPublic

router = APIRouter()


@router.get("/", response_model=List[UserPublic])
async def list_users(
    role: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List users, optionally filtered by role (FOUNDER/MENTOR/INVESTOR)."""
    q = db.query(User).filter(User.is_active == True)  # noqa: E712
    if role:
        q = q.filter(User.role == role.upper())
    return [UserPublic.model_validate(u) for u in q.limit(100).all()]


@router.get("/{user_id}", response_model=UserPublic)
async def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve a user by id."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return UserPublic.model_validate(user)
