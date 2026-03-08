"""
User financial profile API: get/update.
"""
from typing import Any, Dict, Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

from backend.user.profile_builder import get_profile, update_profile, build_profile_context

router = APIRouter(prefix="/profile", tags=["profile"])


class ProfileUpdate(BaseModel):
    income: Optional[float] = None
    employment_type: Optional[str] = None
    investments: Optional[Dict[str, Any]] = None
    insurance: Optional[Dict[str, Any]] = None
    rent: Optional[float] = None
    loans: Optional[Dict[str, Any]] = None
    dependents: Optional[int] = None
    tax_regime: Optional[str] = None


@router.get("")
def get(user_id: str = Query("default")) -> Dict[str, Any]:
    """Get financial profile for user."""
    p = get_profile(user_id)
    if not p:
        return {"user_id": user_id, "profile": None, "context": "No profile yet."}
    return {"user_id": user_id, "profile": p, "context": build_profile_context(user_id)}


@router.put("")
def update(
    body: ProfileUpdate,
    user_id: str = Query("default"),
) -> Dict[str, Any]:
    """Update financial profile."""
    data = body.model_dump(exclude_none=True)
    update_profile(user_id, data)
    return {"user_id": user_id, "updated": list(data.keys())}
