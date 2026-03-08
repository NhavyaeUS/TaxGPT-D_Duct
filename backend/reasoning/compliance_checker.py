"""
Compliance checker: deadlines, filing status, document checklist.
"""
from datetime import datetime
from typing import Any, Dict, List

from backend.user.profile_builder import get_profile


# Common deadlines (simplified; FY dependent)
DEADLINES = [
    {"name": "Income Tax Return (ITR)", "typical_month": 7, "description": "File ITR for AY"},
    {"name": "Advance Tax Q1", "typical_month": 6, "description": "15% of advance tax"},
    {"name": "Advance Tax Q2", "typical_month": 9, "description": "45% of advance tax"},
    {"name": "Advance Tax Q3", "typical_month": 12, "description": "75% of advance tax"},
    {"name": "Advance Tax Q4", "typical_month": 3, "description": "100% of advance tax"},
]


def get_compliance_checklist(user_id: str) -> List[Dict[str, Any]]:
    """Return checklist items: documents, deadlines."""
    profile = get_profile(user_id)
    items = [
        {"id": "pan", "label": "PAN card", "category": "document", "required": True},
        {"id": "form16", "label": "Form 16 (if salaried)", "category": "document", "required": bool(profile and profile.get("employment_type") == "salaried")},
        {"id": "bank_statement", "label": "Bank statements", "category": "document", "required": True},
        {"id": "investment_proof", "label": "80C/80D investment proofs", "category": "document", "required": True},
        {"id": "rent_receipts", "label": "Rent receipts (if HRA)", "category": "document", "required": bool(profile and profile.get("rent"))},
    ]
    return items


def get_upcoming_deadlines() -> List[Dict[str, Any]]:
    """Upcoming deadlines (simplified; no real calendar)."""
    now = datetime.utcnow()
    return [
        {**d, "year": now.year if d["typical_month"] >= now.month else now.year + 1}
        for d in DEADLINES
    ]


def compliance_status(user_id: str) -> Dict[str, Any]:
    """Aggregate compliance status for dashboard."""
    checklist = get_compliance_checklist(user_id)
    deadlines = get_upcoming_deadlines()
    return {
        "checklist": checklist,
        "upcoming_deadlines": deadlines,
        "message": "Complete checklist and note deadlines for timely filing.",
    }
