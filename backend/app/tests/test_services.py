"""Day 8 — extended tests covering all new services."""
import pytest
from datetime import datetime, timezone


# ---------- AI service ----------
def test_ai_service_deterministic():
    """Falls back to deterministic scoring when no key."""
    from app.services.ai_service import ai_service

    res = asyncio_run(ai_service.analyze_idea(
        "An AI marketplace connecting b2b enterprise customers with vetted consultants."
    ))
    assert 0 <= res["overall_score"] <= 100
    assert "explanation" in res
    assert "recommendations" in res
    assert isinstance(res["recommendations"], list)
    assert len(res["recommendations"]) >= 3


def test_ai_opportunity_radar_returns_both():
    from app.services.ai_service import ai_service

    res = asyncio_run(ai_service.opportunity_risk_radar({
        "industry": "AI",
        "stage": "MVP",
        "team_size": 2,
        "estimated_budget": 100000,
        "current_funding": 5000,
        "metric_count": 0,
        "task_total": 5,
        "task_done": 1,
        "competitor_count": 2,
        "target_customers": "SMB owners",
    }))
    assert "opportunities" in res
    assert "risks" in res
    assert len(res["opportunities"]) >= 1
    assert len(res["risks"]) >= 1


def test_ai_investor_summary_shape():
    from app.services.ai_service import ai_service

    res = asyncio_run(ai_service.investor_summary({
        "name": "TestCo",
        "one_line_idea": "AI for X",
        "problem": "Y is broken",
        "solution": "We fix Y",
        "target_customers": "Z",
        "stage": "MVP",
        "team_size": 2,
        "estimated_budget": 50000,
        "current_funding": 10000,
        "competitor_count": 3,
        "profile": {
            "monthly_revenue": 1000.0,
            "monthly_burn": 5000.0,
            "current_cash": 20000.0,
            "users": 100,
            "growth_rate": 10.0,
            "funding_needed": 250000.0,
            "readiness_score": 50,
        },
    }))
    assert res["headline"]
    assert res["summary"]
    assert res["metrics_block"]["runway_months"] == 4.0  # 20000 / 5000
    assert len(res["bullets"]) >= 3


def test_ai_next_actions_returns_3():
    """next_actions is sync, not async."""
    from app.services.ai_service import ai_service
    # We can't await async without a loop, so test via a fake startup object.
    class FakeStartup:
        stage = "MVP"

    import asyncio
    res = asyncio.run(_sync_call(ai_service, FakeStartup()))
    assert len(res) == 3


async def _sync_call(ai_service, startup):
    return await ai_service.next_actions(startup)


# ---------- Health service ----------
def test_health_service_basic():
    """Should compute without raising for a minimal startup."""
    from app.services.health_service import health_service

    class FakeStartup:
        problem = "X"
        solution = "Y"
        stage = "MVP"
        industry = "AI"
        target_customers = "Z"
        team_size = 2
        estimated_budget = 10000
        current_funding = 5000

    class FakeDB:
        def query(self, *a, **kw):
            class Q:
                def filter(self, *a, **kw):
                    class F:
                        def count(self): return 1
                        def first(self): return None
                        def all(self): return []
                    return F()
                def filter_by(self, **kw):
                    return self.filter()
            return Q()

    res = health_service.compute(FakeStartup(), FakeDB())
    assert 0 <= res["overall"] <= 100
    assert res["weakest_area"]
    assert res["strongest_area"]


# ---------- Scoring service ----------
def test_scoring_weighted_sum():
    from app.services.scoring_service import score_opportunity

    res = score_opportunity(
        customer_problem=100, market_size=100, competition=100,
        monetization=100, growth_potential=100, execution_feasibility=100,
    )
    assert res["overall_score"] == 100.0


# ---------- Failure diagnosis ----------
def test_failure_diagnosis_for_healthy_startup():
    from app.api.routes.failure import _diagnose

    class FakeStartup:
        id = 1
        target_customers = "Z"
        problem = "P"
        estimated_budget = 10000
        current_funding = 20000
        team_size = 3
        stage = "MVP"

    class FakeDB:
        def query(self, *a, **kw):
            class Q:
                def filter(self, *a, **kw):
                    class F:
                        def count(self_inner): return 5
                        def first(self_inner): return None
                        def all(self_inner): return []
                    return F()
                def filter_by(self, **kw):
                    return self.filter()
            return Q()

    res = _diagnose(FakeStartup(), FakeDB())
    assert 0 <= res["overall_risk_score"] <= 100
    assert res["risk_level"] in {"LOW", "MEDIUM", "HIGH", "CRITICAL"}


# ---------- Revenue service ----------
def test_revenue_simulator_churn():
    from app.services.revenue_service import simulate

    # With churn > growth, revenue should decline.
    res = simulate(
        customers=100, price=10, monthly_growth_rate=0.0,
        churn_rate=0.20, monthly_operating_cost=0,
        monthly_marketing_cost=0, months=12,
    )
    assert res["monthly_revenue_curve"][-1] < res["monthly_revenue_curve"][0]


# ---------- Helpers ----------
def asyncio_run(coro):
    """Run an async coroutine for tests."""
    import asyncio
    return asyncio.get_event_loop().run_until_complete(coro)
