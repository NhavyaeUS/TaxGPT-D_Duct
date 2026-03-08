"""
Tax planning simulations: e.g. if user invests ₹1.5L in ELSS, how much tax saved.
"""
from typing import Any, Dict, Optional

from backend.user.profile_builder import get_profile


def _tax_old_regime(income: float, deductions: float = 0) -> float:
    """Rough old regime tax (simplified slabs)."""
    taxable = max(0, income - deductions)
    if taxable <= 2_50_000:
        return 0
    if taxable <= 5_00_000:
        return (taxable - 2_50_000) * 0.05
    if taxable <= 10_00_000:
        return 12500 + (taxable - 5_00_000) * 0.20
    return 112500 + (taxable - 10_00_000) * 0.30


def simulate_elss_investment(
    user_id: str,
    investment_amount: float,
) -> Dict[str, Any]:
    """Simulate: if user invests X in ELSS (80C), how much tax they save."""
    profile = get_profile(user_id)
    if not profile or profile.get("income") is None:
        return {"error": "Profile or income missing"}
    income = float(profile["income"])
    inv = profile.get("investments") or {}
    current_80c = float(inv.get("80c") or inv.get("elss") or 0)
    total_80c = min(150000, current_80c + investment_amount)
    current_deductions = total_80c  # simplified
    tax_before = _tax_old_regime(income, current_80c)
    tax_after = _tax_old_regime(income, total_80c)
    savings = tax_before - tax_after
    return {
        "investment_amount": investment_amount,
        "current_80c": current_80c,
        "new_total_80c": total_80c,
        "tax_before": round(tax_before, 2),
        "tax_after": round(tax_after, 2),
        "tax_saved": round(savings, 2),
        "effective_return": f"{(savings / investment_amount * 100):.1f}% tax benefit" if investment_amount else "N/A",
    }


def future_tax_liability(
    user_id: str,
    projected_income: Optional[float] = None,
    additional_deductions: float = 0,
) -> Dict[str, Any]:
    """Estimate future tax liability."""
    profile = get_profile(user_id)
    income = projected_income
    if income is None and profile:
        income = profile.get("income")
    if income is None:
        return {"error": "Income not provided"}
    income = float(income)
    inv = profile.get("investments") or {} if profile else {}
    current_deductions = float(inv.get("80c") or inv.get("elss") or 0) + additional_deductions
    tax = _tax_old_regime(income, current_deductions)
    return {
        "projected_income": income,
        "deductions_considered": current_deductions,
        "estimated_tax": round(tax, 2),
    }
