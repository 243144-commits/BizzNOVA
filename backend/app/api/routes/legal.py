"""Legal checklist routes — registration, contracts, IP, compliance."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.startup import Startup
from app.models.business import LegalChecklist

router = APIRouter()


def _verify_owner(startup_id: int, current_user: User, db: Session) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != current_user.id and current_user.role != "ADMIN":
        raise HTTPException(status_code=403, detail="Not your startup")
    return startup


class LegalItemCreate(BaseModel):
    category: str
    title: str
    description: Optional[str] = None


class LegalItemUpdate(BaseModel):
    is_completed: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None


class LegalItemPublic(BaseModel):
    id: int
    startup_id: int
    category: str
    title: str
    description: Optional[str]
    is_completed: int
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True


@router.get("/startup/{startup_id}", response_model=List[LegalItemPublic])
async def list_legal_items(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    return db.query(LegalChecklist).filter(LegalChecklist.startup_id == startup_id).all()


@router.post("/startup/{startup_id}", response_model=LegalItemPublic)
async def create_legal_item(
    startup_id: int,
    payload: LegalItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _verify_owner(startup_id, current_user, db)
    item = LegalChecklist(startup_id=startup_id, **payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.patch("/{item_id}", response_model=LegalItemPublic)
async def update_legal_item(
    item_id: int,
    payload: LegalItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(LegalChecklist).filter(LegalChecklist.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    _verify_owner(item.startup_id, current_user, db)
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=204)
async def delete_legal_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    item = db.query(LegalChecklist).filter(LegalChecklist.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    _verify_owner(item.startup_id, current_user, db)
    db.delete(item)
    db.commit()


@router.post("/startup/{startup_id}/seed-defaults", response_model=List[LegalItemPublic])
async def seed_default_legal_items(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Seed a starter legal checklist (idempotent — skips existing titles)."""
    startup = _verify_owner(startup_id, current_user, db)

    defaults = [
        ("registration", "Register your business entity (LLC / Pvt Ltd / equivalent)",
         "Pick the right structure for liability, taxes, and investor friendliness."),
        ("registration", "Apply for an EIN / tax ID",
         "Required for hiring, banking, and tax filings."),
        ("registration", "Open a business bank account",
         "Separate personal and business finances from day one."),
        ("ip", "File trademarks for your brand name & logo",
         "Protect your brand in your primary market first."),
        ("ip", "Document IP assignments from co-founders & early hires",
         "Make sure all founders/employees assign IP to the company."),
        ("contracts", "Use a founder agreement",
         "Cover equity split, vesting, decision-making, and exit clauses."),
        ("contracts", "Use a standard NDA template",
         "Before sharing confidential info with partners and investors."),
        ("contracts", "Advisor agreements with vesting",
         "Use vesting on advisor equity to align long-term incentives."),
        ("compliance", "Add a privacy policy and terms of service",
         "Required before collecting user data — even in beta."),
        ("compliance", "GDPR / data-protection basics",
         "If you serve EU users, even from outside the EU."),
        ("funding", "Set up a cap table",
         "Even a basic spreadsheet — update it on every equity change."),
        ("funding", "Use a SAFE or convertible note template (post-seed)",
         "Standardize early raises; talk to a lawyer for term sheets."),
    ]
    existing_titles = {
        i.title for i in db.query(LegalChecklist).filter(LegalChecklist.startup_id == startup_id).all()
    }
    created = []
    for cat, title, desc in defaults:
        if title in existing_titles:
            continue
        item = LegalChecklist(startup_id=startup_id, category=cat, title=title, description=desc)
        db.add(item)
        created.append(item)
    db.commit()
    for c in created:
        db.refresh(c)
    return created
