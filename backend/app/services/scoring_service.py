"""Market opportunity scoring (deterministic, transparent)."""
from typing import Any


# Weights mirror PRD section #15.
_WEIGHTS = {
    "customer_problem": 0.20,
    "market_size": 0.20,
    "competition": 0.15,
    "monetization": 0.15,
    "growth_potential": 0.15,
    "execution_feasibility": 0.15,
}


def score_opportunity(
    *,
    customer_problem: int,   # 0-100
    market_size: int,        # 0-100
    competition: int,        # 0-100, higher = LESS competition
    monetization: int,       # 0-100
    growth_potential: int,   # 0-100
    execution_feasibility: int,  # 0-100
) -> dict[str, Any]:
    """Compute weighted market opportunity score with per-factor breakdown."""
    factors = {
        "customer_problem": max(0, min(100, customer_problem)),
        "market_size": max(0, min(100, market_size)),
        "competition": max(0, min(100, competition)),
        "monetization": max(0, min(100, monetization)),
        "growth_potential": max(0, min(100, growth_potential)),
        "execution_feasibility": max(0, min(100, execution_feasibility)),
    }
    overall = sum(factors[k] * _WEIGHTS[k] for k in _WEIGHTS)
    return {
        "overall_score": round(overall, 1),
        "factors": factors,
        "weights": _WEIGHTS,
    }
