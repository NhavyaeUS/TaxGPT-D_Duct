"""
Tax rules engine: apply rules to profile + retrieved knowledge for actionable advice.
"""
from typing import Any, Dict, List, Optional

from backend.rag.retriever import retrieve
from backend.user.profile_builder import get_profile, build_profile_context


def get_relevant_rules(query: str, top_k: int = 5) -> List[Dict[str, Any]]:
    """Retrieve tax rules/chunks relevant to query."""
    result = retrieve(query, top_k=top_k)
    docs = result.get("documents", [])
    metas = result.get("metadatas", [])
    sources = result.get("sources", [])
    out = []
    for i, doc in enumerate(docs):
        out.append({
            "text": doc,
            "metadata": metas[i] if i < len(metas) else {},
            "source": sources[i] if i < len(sources) else "Unknown",
        })
    return out


def answer_with_rules(
    user_id: str,
    question: str,
    include_profile: bool = True,
) -> Dict[str, Any]:
    """Retrieve rules + optional profile context; return structured for LLM."""
    rules = get_relevant_rules(question)
    context_parts = [r["text"] for r in rules]
    if include_profile:
        profile_ctx = build_profile_context(user_id)
        context_parts.insert(0, f"User profile:\n{profile_ctx}")
    return {
        "context": "\n\n---\n\n".join(context_parts),
        "sources": [r["source"] for r in rules],
        "profile_included": include_profile,
    }
