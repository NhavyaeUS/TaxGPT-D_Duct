"""
Financial insights API for dashboard charts.
"""
from fastapi import APIRouter, Query

from backend.user.financial_graph import income_vs_tax, deduction_breakdown, tax_savings_potential

router = APIRouter(prefix="/insights", tags=["insights"])


@router.get("/income-vs-tax")
def income_vs_tax_route(user_id: str = Query("default")):
    """Data for income vs tax chart."""
    return income_vs_tax(user_id)


@router.get("/deduction-breakdown")
def deduction_breakdown_route(user_id: str = Query("default")):
    """Deduction breakdown for charts."""
    return {"user_id": user_id, "breakdown": deduction_breakdown(user_id)}


@router.get("/tax-savings-potential")
def tax_savings_potential_route(user_id: str = Query("default")):
    """Tax savings potential (80C gap)."""
    return tax_savings_potential(user_id)
