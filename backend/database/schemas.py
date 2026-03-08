"""
SQLAlchemy/Pydantic schemas for user data (PostgreSQL).
"""
from datetime import datetime
from decimal import Decimal
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# --- Pydantic (API) schemas ---


class UserProfileBase(BaseModel):
    income: Optional[float] = None
    employment_type: Optional[str] = None  # salaried, self_employed, business
    investments: Optional[Dict[str, Any]] = Field(default_factory=dict)  # 80C, ELSS, etc.
    insurance: Optional[Dict[str, Any]] = Field(default_factory=dict)  # 80D
    rent: Optional[float] = None
    loans: Optional[Dict[str, Any]] = Field(default_factory=dict)  # education, home
    dependents: Optional[int] = None
    tax_regime: Optional[str] = None  # old, new


class UserProfileCreate(UserProfileBase):
    user_id: str


class UserProfileUpdate(UserProfileBase):
    income: Optional[float] = None
    employment_type: Optional[str] = None
    investments: Optional[Dict[str, Any]] = None
    insurance: Optional[Dict[str, Any]] = None
    rent: Optional[float] = None
    loans: Optional[Dict[str, Any]] = None
    dependents: Optional[int] = None
    tax_regime: Optional[str] = None


class UserProfile(UserProfileBase):
    id: int
    user_id: str
    updated_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


# In-memory / fallback when DB not configured
class UserProfileStore:
    """In-memory profile store when PostgreSQL is not used."""

    def __init__(self) -> None:
        self._profiles: Dict[str, Dict[str, Any]] = {}

    def get(self, user_id: str) -> Optional[Dict[str, Any]]:
        return self._profiles.get(user_id)

    def set(self, user_id: str, data: Dict[str, Any]) -> None:
        self._profiles[user_id] = {**data, "updated_at": datetime.utcnow()}

    def update(self, user_id: str, data: Dict[str, Any]) -> None:
        current = self.get(user_id) or {}
        merged = {**current, **{k: v for k, v in data.items() if v is not None}}
        self.set(user_id, merged)
