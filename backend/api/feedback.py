"""
Feedback API for self-improving knowledge.
"""
from typing import List, Optional

from fastapi import APIRouter, Query
from pydantic import BaseModel

from backend.learning.feedback_collector import add_feedback, get_all_feedback, FEEDBACK_VALUES
from backend.learning.knowledge_updater import process_incorrect_feedback, trigger_embedding_refresh

router = APIRouter(prefix="/feedback", tags=["feedback"])


class FeedbackSubmit(BaseModel):
    query: str
    retrieved_chunks: List[str] = []
    response: str
    feedback: str  # correct | incorrect | partially_correct
    user_id: Optional[str] = None


@router.post("/submit")
def submit(body: FeedbackSubmit):
    """Submit feedback on a RAG response."""
    if body.feedback not in FEEDBACK_VALUES:
        body.feedback = "partially_correct"
    return add_feedback(
        query=body.query,
        retrieved_chunks=body.retrieved_chunks,
        response=body.response,
        feedback=body.feedback,
        user_id=body.user_id,
    )


@router.get("/list")
def list_feedback(limit: int = Query(50, le=200)):
    """List recent feedback (admin/debug)."""
    return {"feedback": get_all_feedback(limit=limit)}


@router.post("/process-incorrect")
def process_incorrect(limit: int = Query(20)):
    """Process incorrect feedback entries (additional search / update suggestions)."""
    return {"results": process_incorrect_feedback(limit=limit)}


@router.post("/refresh-embeddings")
def refresh_embeddings():
    """Trigger embedding refresh (placeholder)."""
    return trigger_embedding_refresh()
