from __future__ import annotations

from typing import Any, Dict

from app.engines.individual_tax import calculate_individual_tax
from app.engines.regime_compare import compare_regimes as _compare_regimes


def calculate_tax_new_regime(income: float) -> Dict[str, Any]:
    return calculate_individual_tax(income)


def calculate_tax_old_regime(income: float, deductions_total: float) -> Dict[str, Any]:
    taxable = max(income - deductions_total, 0)
    return calculate_individual_tax(taxable)


def calculate_deductions(user: Dict[str, Any]) -> Dict[str, Any]:
    sec_80c = float(user.get("80C_used", 0) or 0)
    sec_80d = float(user.get("80D_used", 0) or 0)
    nps = float(user.get("NPS_used", 0) or 0)
    rent_paid = float(user.get("rent_paid", 0) or 0)

    total_deductions = sec_80c + sec_80d + nps + rent_paid

    # Simple approximate tax saved assuming ~20% marginal rate
    approx_rate = 0.2
    tax_saved = total_deductions * approx_rate

    return {
        "80C": sec_80c,
        "80D": sec_80d,
        "NPS": nps,
        "rent_paid": rent_paid,
        "total_deductions": total_deductions,
        "approx_tax_saved": tax_saved,
    }


def compare_regimes(income: float, deductions_total: float) -> Dict[str, Any]:
    result = _compare_regimes(income, deductions_total)
    recommendation = "new" if result["new_regime_tax"] <= result["old_regime_tax"] else "old"
    return {
        **result,
        "recommended_regime": recommendation,
    }

