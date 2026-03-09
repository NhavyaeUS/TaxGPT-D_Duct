from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from backend.database.users_db import get_user_by_id, update_user_profile


router = APIRouter()


class Profile(BaseModel):
    user_id: str
    name: str
    email: str
    income: float
    employment_type: str
    tax_regime: str
    sec_80c_used: float
    sec_80d_used: float
    nps_used: float
    rent_paid: float


@router.get("/profile", response_model=Profile)
def get_profile(user_id: str = Query(...)) -> Profile:
    user = get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return Profile(
        user_id=user["user_id"],
        name=user.get("name", ""),
        email=user.get("email", ""),
        income=float(user.get("income", 0) or 0),
        employment_type=user.get("employment_type", "salaried"),
        tax_regime=user.get("tax_regime", "new"),
        sec_80c_used=float(user.get("80C_used", 0) or 0),
        sec_80d_used=float(user.get("80D_used", 0) or 0),
        nps_used=float(user.get("NPS_used", 0) or 0),
        rent_paid=float(user.get("rent_paid", 0) or 0),
    )


class ProfileUpdateRequest(BaseModel):
    name: str
    email: str
    income: float
    employment_type: str
    tax_regime: str
    sec_80c_used: float
    sec_80d_used: float
    nps_used: float
    rent_paid: float


@router.post("/profile", response_model=Profile)
def update_profile(user_id: str, payload: ProfileUpdateRequest) -> Profile:
    updates = {
        "name": payload.name,
        "email": payload.email,
        "income": payload.income,
        "employment_type": payload.employment_type,
        "tax_regime": payload.tax_regime,
        "80C_used": payload.sec_80c_used,
        "80D_used": payload.sec_80d_used,
        "NPS_used": payload.nps_used,
        "rent_paid": payload.rent_paid,
    }
    updated = update_user_profile(user_id, updates)
    if not updated:
        raise HTTPException(status_code=404, detail="User not found")
    return get_profile(user_id)

