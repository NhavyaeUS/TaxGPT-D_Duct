"""
Collect feedback on RAG responses: correct / incorrect / partially correct.
Store for learning pipeline.
"""
from datetime import datetime
from typing import Any, Dict, List, Optional

# In-memory store; in production use DB
_feedback_store: List[Dict[str, Any]] = []


FEEDBACK_VALUES = ("correct", "incorrect", "partially_correct")


def add_feedback(
    query: str,
    retrieved_chunks: List[str],
    response: str,
    feedback: str,
    user_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Record one feedback entry."""
    if feedback not in FEEDBACK_VALUES:
        feedback = "partially_correct"
    entry = {
        "id": len(_feedback_store) + 1,
        "query": query,
        "retrieved_chunks": retrieved_chunks,
        "response": response,
        "feedback": feedback,
        "user_id": user_id,
        "created_at": datetime.utcnow().isoformat() + "Z",
    }
    _feedback_store.append(entry)
    return entry


def get_incorrect_feedback(limit: int = 50) -> List[Dict[str, Any]]:
    """Return entries marked incorrect for knowledge update."""
    return [e for e in _feedback_store if e.get("feedback") == "incorrect"][-limit:]


def get_all_feedback(limit: int = 100) -> List[Dict[str, Any]]:
    """Return recent feedback entries."""
    return _feedback_store[-limit:]
