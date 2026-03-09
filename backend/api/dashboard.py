from fastapi import APIRouter, HTTPException, Query

from backend.database.users_db import get_user_by_id
from backend.tax_engine.tax_engine import calculate_deductions, calculate_tax_new_regime, compare_regimes


router = APIRouter()


@router.get("/dashboard")
def get_dashboard(user_id: str = Query(...)):
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    income = float(user.get("income", 0) or 0)
    deductions = calculate_deductions(user)
    tax_new = calculate_tax_new_regime(income)
    regime_info = compare_regimes(income, deductions["total_deductions"])

    gross_income = income
    estimated_tax = tax_new["total_tax"]
    deductions_total = deductions["total_deductions"]

    # Simple heuristic refund estimate placeholder
    estimated_refund = max(deductions["approx_tax_saved"] - estimated_tax * 0.1, 0)

    # Monthly chart: simple even split for now
    monthly_income = income / 12.0
    monthly_tax = estimated_tax / 12.0
    months = ["Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar"]
    monthly_income_chart = [
        {"m": m, "inc": round(monthly_income / 1000.0, 2), "tax": round(monthly_tax / 1000.0, 2)}
        for m in months
    ]

    return {
        "gross_income": gross_income,
        "estimated_tax": estimated_tax,
        "deductions_total": deductions_total,
        "estimated_refund": estimated_refund,
        "regime_recommendation": regime_info["recommended_regime"],
        "monthly_income_chart": monthly_income_chart,
    }

