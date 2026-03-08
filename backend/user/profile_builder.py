"""
Build/update user financial profile from conversation and structured data.
"""
from typing import Any, Dict, Optional

from backend.database.schemas import UserProfileStore

_profile_store = UserProfileStore()


def get_profile_store() -> UserProfileStore:
    return _profile_store


def get_profile(user_id: str) -> Optional[Dict[str, Any]]:
    return get_profile_store().get(user_id)


def update_profile_from_conversation(user_id: str, message: str, extracted: Dict[str, Any]) -> None:
    """Update profile with extracted facts from user message (e.g. from LLM or rules)."""
    if not extracted:
        return
    get_profile_store().update(user_id, extracted)


def update_profile(user_id: str, data: Dict[str, Any]) -> None:
    """Direct update (e.g. from API)."""
    get_profile_store().update(user_id, data)


def build_profile_context(user_id: str) -> str:
    """Build a short context string from profile for RAG/LLM."""
    p = get_profile(user_id)
    if not p:
        return "No financial profile yet."
    parts = []
    if p.get("income") is not None:
        parts.append(f"Income: ₹{p['income']}")
    if p.get("employment_type"):
        parts.append(f"Employment: {p['employment_type']}")
    if p.get("tax_regime"):
        parts.append(f"Tax regime: {p['tax_regime']}")
    if p.get("investments"):
        parts.append(f"Investments: {p['investments']}")
    if p.get("insurance"):
        parts.append(f"Insurance: {p['insurance']}")
    if p.get("rent") is not None:
        parts.append(f"Rent: ₹{p['rent']}")
    if p.get("loans"):
        parts.append(f"Loans: {p['loans']}")
    if p.get("dependents") is not None:
        parts.append(f"Dependents: {p['dependents']}")
    return "\n".join(parts) if parts else "No financial profile yet."
