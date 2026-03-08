"""
Chat endpoint: RAG + conversation memory + citations.
"""
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from backend.rag.retriever import retrieve
from backend.models.ollama_client import chat_with_context
from backend.reasoning.tax_rules_engine import answer_with_rules
from backend.user.memory_store import get_conversation, append_message
from backend.user.profile_builder import build_profile_context

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    question: str
    user_id: Optional[str] = None
    use_reranker: bool = False


class ChatResponse(BaseModel):
    answer: str
    sources: List[str]
    confidence: float
    context_used: Optional[List[str]] = None


def _build_context(user_id: Optional[str], question: str) -> tuple[str, List[str]]:
    """RAG context + optional profile. Returns (context_string, sources)."""
    user_id = user_id or "default"
    payload = answer_with_rules(user_id, question, include_profile=True)
    context = payload["context"]
    sources = payload.get("sources", [])
    return context, sources


@router.post("/ask", response_model=ChatResponse)
def ask(request: ChatRequest) -> Dict[str, Any]:
    """Single turn: RAG + LLM with citations."""
    user_id = request.user_id or "default"
    context, sources = _build_context(user_id, request.question)
    answer = chat_with_context(request.question, context)
    append_message(user_id, "user", request.question)
    append_message(user_id, "assistant", answer)
    # Confidence from number of sources (heuristic)
    confidence = min(0.95, 0.5 + 0.05 * len(sources)) if sources else 0.5
    return {
        "answer": answer,
        "sources": sources,
        "confidence": round(confidence, 2),
        "context_used": None,  # optional: return first N chunks for debug
    }


@router.get("/ask")
def ask_get(
    question: str = Query(..., min_length=1),
    user_id: Optional[str] = Query(None),
) -> Dict[str, Any]:
    """GET variant for backward compatibility with existing RAG API."""
    return ask(ChatRequest(question=question, user_id=user_id))


@router.get("/history")
def history(user_id: str = Query("default")) -> Dict[str, Any]:
    """Return conversation history for user."""
    return {"user_id": user_id, "messages": get_conversation(user_id)}
