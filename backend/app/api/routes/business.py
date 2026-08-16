from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel

from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.business import BusinessModel, RevenueScenario
from app.models.startup import Startup
from app.schemas.business import (
    BusinessModelCreate,
    BusinessModelResponse,
    RevenueScenarioCreate,
    RevenueScenarioResponse
)

router = APIRouter()

def _verify_owner(db: Session, startup_id: int, user_id: int) -> Startup:
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=404, detail="Startup not found")
    if startup.owner_id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    return startup

@router.get("/{startup_id}/business-model", response_model=BusinessModelResponse)
async def get_business_model(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    model = db.query(BusinessModel).filter(BusinessModel.startup_id == startup_id).first()
    if not model:
        raise HTTPException(status_code=404, detail="Business model not found")
    return model

@router.post("/{startup_id}/business-model", response_model=BusinessModelResponse)
async def create_or_update_business_model(
    startup_id: int,
    data: BusinessModelCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    model = db.query(BusinessModel).filter(BusinessModel.startup_id == startup_id).first()
    
    if model:
        for k, v in data.dict(exclude_unset=True).items():
            setattr(model, k, v)
    else:
        model = BusinessModel(startup_id=startup_id, **data.dict())
        db.add(model)
        
    db.commit()
    db.refresh(model)
    return model

@router.get("/{startup_id}/revenue-scenarios", response_model=List[RevenueScenarioResponse])
async def get_revenue_scenarios(
    startup_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    return db.query(RevenueScenario).filter(RevenueScenario.startup_id == startup_id).all()

@router.post("/{startup_id}/revenue-scenarios", response_model=RevenueScenarioResponse)
async def create_revenue_scenario(
    startup_id: int,
    data: RevenueScenarioCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    
    # Deterministic calculations
    customers = data.customers
    price = data.price
    months = data.months
    growth = data.monthly_growth_rate / 100.0
    churn = data.churn_rate / 100.0
    
    # Calculate for the first year (or X months)
    total_rev = 0
    current_cust = customers
    for _ in range(months):
        current_cust = current_cust * (1 + growth) - (current_cust * churn)
        total_rev += current_cust * price
        
    monthly_rev = (total_rev / months) if months > 0 else 0
    annual_rev = monthly_rev * 12
    total_costs = (data.monthly_operating_cost + data.monthly_marketing_cost) * months
    profit = total_rev - total_costs
    
    break_even_month = None
    cum_rev = 0
    cum_cost = 0
    temp_cust = customers
    for m in range(1, months + 1):
        temp_cust = temp_cust * (1 + growth) - (temp_cust * churn)
        cum_rev += temp_cust * price
        cum_cost += data.monthly_operating_cost + data.monthly_marketing_cost
        if cum_rev >= cum_cost and break_even_month is None:
            break_even_month = m
    
    scenario = RevenueScenario(
        startup_id=startup_id,
        **data.dict(),
        monthly_revenue=monthly_rev,
        annual_revenue=annual_rev,
        total_costs=total_costs,
        estimated_profit=profit,
        break_even_month=break_even_month
    )
    
    db.add(scenario)
    db.commit()
    db.refresh(scenario)
    return scenario

@router.delete("/{startup_id}/revenue-scenarios/{scenario_id}")
async def delete_revenue_scenario(
    startup_id: int,
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    _verify_owner(db, startup_id, current_user.id)
    scenario = db.query(RevenueScenario).filter(
        RevenueScenario.startup_id == startup_id,
        RevenueScenario.id == scenario_id
    ).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    
    db.delete(scenario)
    db.commit()
    return {"status": "ok"}
