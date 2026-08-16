"""Deterministic revenue simulator. Backend computes, AI explains."""
from __future__ import annotations


def simulate(
    *,
    customers: int,
    price: float,
    monthly_growth_rate: float,  # 0-1 (e.g. 0.1 for 10%)
    churn_rate: float,           # 0-1
    monthly_operating_cost: float,
    monthly_marketing_cost: float,
    months: int = 12,
) -> dict:
    """Run a month-by-month revenue simulation.

    Net growth = monthly_growth_rate - churn_rate. Negative net growth shrinks the base.
    """
    months = max(1, min(int(months), 60))
    base_customers = max(0, int(customers))
    monthly_revenue_curve = []
    monthly_profit_curve = []
    cumulative_profit = 0.0
    break_even_month = None

    current = base_customers
    for m in range(1, months + 1):
        revenue = current * float(price)
        costs = float(monthly_operating_cost) + float(monthly_marketing_cost)
        profit = revenue - costs
        cumulative_profit += profit

        monthly_revenue_curve.append(round(revenue, 2))
        monthly_profit_curve.append(round(profit, 2))

        if break_even_month is None and cumulative_profit >= 0 and profit > 0:
            break_even_month = m

        # Apply growth/churn to next month
        net_rate = (float(monthly_growth_rate) - float(churn_rate)) / 1.0
        current = max(0, int(current * (1 + net_rate)))

    monthly_revenue = monthly_revenue_curve[0] if monthly_revenue_curve else 0.0
    annual_revenue = sum(monthly_revenue_curve)
    total_costs = (float(monthly_operating_cost) + float(monthly_marketing_cost)) * months
    estimated_profit = annual_revenue - total_costs

    return {
        "monthly_revenue": round(monthly_revenue, 2),
        "annual_revenue": round(annual_revenue, 2),
        "total_costs": round(total_costs, 2),
        "estimated_profit": round(estimated_profit, 2),
        "break_even_month": break_even_month,
        "monthly_revenue_curve": monthly_revenue_curve,
        "monthly_profit_curve": monthly_profit_curve,
    }
