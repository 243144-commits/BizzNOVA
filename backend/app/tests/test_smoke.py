"""Smoke tests. Run with: pytest"""
import pytest


def test_revenue_simulator_break_even():
    """Smoke: revenue service should compute break-even when profit > 0."""
    from app.services.revenue_service import simulate

    result = simulate(
        customers=100,
        price=1000,
        monthly_growth_rate=0.10,
        churn_rate=0.02,
        monthly_operating_cost=20000,
        monthly_marketing_cost=10000,
        months=12,
    )
    assert result["annual_revenue"] > 0
    assert len(result["monthly_revenue_curve"]) == 12
    # Initial month: 100 customers * 1000 = 100k, costs = 30k -> profit 70k, cumulative 70k
    assert result["break_even_month"] == 1


def test_health_service_deterministic():
    from app.services.scoring_service import score_opportunity

    res = score_opportunity(
        customer_problem=80, market_size=70, competition=60,
        monetization=75, growth_potential=85, execution_feasibility=65,
    )
    # Weighted sum should be in 0-100
    assert 0 <= res["overall_score"] <= 100
    # Factors should be unchanged (clamped)
    assert res["factors"]["customer_problem"] == 80


def test_password_hash_and_verify():
    from app.core.security import hash_password, verify_password

    h = hash_password("hunter2-test")
    assert verify_password("hunter2-test", h)
    assert not verify_password("wrong", h)


def test_jwt_round_trip():
    from app.core.security import create_access_token, decode_access_token

    token = create_access_token(subject=42, extra_data={"role": "FOUNDER"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "42"
    assert payload["role"] == "FOUNDER"
