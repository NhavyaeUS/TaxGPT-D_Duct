"""
Compliance tracker API: checklist, deadlines.
"""
from fastapi import APIRouter, Query

from backend.reasoning.compliance_checker import compliance_status, get_compliance_checklist, get_upcoming_deadlines

router = APIRouter(prefix="/compliance", tags=["compliance"])


@router.get("/status")
def status(user_id: str = Query("default")):
    """Full compliance status: checklist + deadlines."""
    return compliance_status(user_id)


@router.get("/checklist")
def checklist(user_id: str = Query("default")):
    """Document checklist for user."""
    return {"user_id": user_id, "checklist": get_compliance_checklist(user_id)}


@router.get("/deadlines")
def deadlines():
    """Upcoming tax deadlines."""
    return {"deadlines": get_upcoming_deadlines()}
