"""
Deductions and tax planning API.
"""
from typing import Any, Dict

from fastapi import APIRouter, Query

from backend.reasoning.deduction_finder import find_potential_deductions, get_deduction_advice
from backend.reasoning.tax_planner import simulate_elss_investment, future_tax_liability

router = APIRouter(prefix="/deductions", tags=["deductions"])


@router.get("/potential")
def potential(user_id: str = Query("default")) -> Dict[str, Any]:
    """List potential deductions for user profile."""
    return {"user_id": user_id, "deductions": find_potential_deductions(user_id)}


@router.get("/advice")
def advice(
    user_id: str = Query("default"),
    query: str = Query(..., min_length=1),
) -> Dict[str, Any]:
    """Get deduction advice: RAG + deduction finder."""
    return get_deduction_advice(user_id, query)


@router.get("/simulate/elss")
def simulate_elss(
    user_id: str = Query("default"),
    amount: float = Query(..., ge=0, le=150000),
) -> Dict[str, Any]:
    """Simulate tax savings if user invests amount in ELSS (80C)."""
    return simulate_elss_investment(user_id, amount)


@router.get("/tax-liability")
def tax_liability(
    user_id: str = Query("default"),
    projected_income: float | None = Query(None),
    additional_deductions: float = Query(0, ge=0),
) -> Dict[str, Any]:
    """Estimate future tax liability."""
    return future_tax_liability(user_id, projected_income=projected_income, additional_deductions=additional_deductions)
