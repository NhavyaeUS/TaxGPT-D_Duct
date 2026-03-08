"""
Financial insights for dashboard: income vs tax, deduction breakdown, savings potential.
Uses profile + tax rules to compute aggregates for charts.
"""
from typing import Any, Dict, List, Optional

from backend.user.profile_builder import get_profile


def income_vs_tax(user_id: str) -> Dict[str, Any]:
    """Estimate tax for current income (simplified). Returns labels and values for chart."""
    p = get_profile(user_id)
    if not p or p.get("income") is None:
        return {"income": [], "tax": [], "labels": []}
    income = float(p["income"])
    # Very simplified: old regime rough slab (no 80C etc here)
    if income <= 2_50_000:
        tax = 0
    elif income <= 5_00_000:
        tax = (income - 2_50_000) * 0.05
    elif income <= 10_00_000:
        tax = 12500 + (income - 5_00_000) * 0.20
    else:
        tax = 112500 + (income - 10_00_000) * 0.30
    return {
        "income": [income],
        "tax": [tax],
        "labels": ["Current"],
    }


def deduction_breakdown(user_id: str) -> List[Dict[str, Any]]:
    """Breakdown of deductions from profile (80C, 80D, HRA, etc.)."""
    p = get_profile(user_id)
    if not p:
        return []
    items = []
    inv = p.get("investments") or {}
    if inv.get("80c") or inv.get("elss"):
        items.append({"name": "80C / ELSS", "amount": inv.get("80c") or inv.get("elss") or 0})
    if inv.get("ppf"):
        items.append({"name": "PPF", "amount": inv.get("ppf", 0)})
    ins = p.get("insurance") or {}
    if ins.get("health"):
        items.append({"name": "80D Health", "amount": ins.get("health", 0)})
    if p.get("rent"):
        items.append({"name": "HRA (approx)", "amount": p.get("rent", 0) * 0.3})  # rough
    return items


def tax_savings_potential(user_id: str) -> Dict[str, Any]:
    """Rough savings potential (e.g. if they max 80C)."""
    p = get_profile(user_id)
    if not p or p.get("income") is None:
        return {"current_savings": 0, "potential_80c": 150000, "message": "Add income for estimate"}
    income = float(p["income"])
    inv = p.get("investments") or {}
    current_80c = float(inv.get("80c") or inv.get("elss") or 0)
    cap_80c = 150000
    gap = max(0, cap_80c - current_80c)
    # Tax saved at 30% on gap
    potential_save = gap * 0.30 if income > 10_00_000 else gap * 0.20 if income > 5_00_000 else gap * 0.05
    return {
        "current_80c": current_80c,
        "potential_80c": cap_80c,
        "gap": gap,
        "potential_tax_save": round(potential_save, 2),
        "message": f"Investing ₹{gap:.0f} more in 80C could save ~₹{potential_save:.0f} in tax." if gap > 0 else "80C limit utilized.",
    }
