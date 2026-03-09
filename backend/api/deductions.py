from fastapi import APIRouter, HTTPException, Query

from backend.database.users_db import get_user_by_id
from backend.tax_engine.tax_engine import calculate_deductions


router = APIRouter()


@router.get("/deductions")
def get_deductions(user_id: str = Query(...)):
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    d = calculate_deductions(user)
    income = float(user.get("income", 0) or 0)

    approx_rate = 0.2

    def card(code, title, description, claimed, limit, eligible=True):
        claimed_val = float(claimed or 0)
        limit_val = float(limit or 0)
        tax_saved = claimed_val * approx_rate
        status = "Claimed" if claimed_val >= limit_val else ("Partial" if claimed_val > 0 else "Unclaimed")
        return {
            "code": code,
            "title": title,
            "description": description,
            "claimed": claimed_val,
            "limit": limit_val,
            "tax_saved": tax_saved,
            "status": status,
            "eligible": eligible,
        }

    cards = [
        card(
            "80C",
            "Section 80C",
            "Investments like ELSS, PPF, EPF, LIC and 5-year FDs. Maximum deduction ₹1.5L per year.",
            d["80C"],
            150_000,
            True,
        ),
        card(
            "80D",
            "Health Insurance",
            "Medical insurance premium for self, family and parents, subject to age-wise limits.",
            d["80D"],
            75_000,
            True,
        ),
        card(
            "NPS",
            "NPS – Section 80CCD(1B)",
            "Additional deduction up to ₹50,000 for investment in NPS Tier-I over and above 80C limit.",
            d["NPS"],
            50_000,
            True,
        ),
        card(
            "HRA",
            "House Rent Allowance",
            "Exemption for salaried taxpayers receiving HRA and paying rent, subject to rule-based limits.",
            d["rent_paid"],
            income * 0.4 if income else 0,
            True,
        ),
    ]

    return {"deductions": cards}

