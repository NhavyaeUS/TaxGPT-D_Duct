"""
Self-improving knowledge: on incorrect feedback, trigger additional search / embedding refresh.
"""
from typing import Any, Dict, List

from backend.learning.feedback_collector import get_incorrect_feedback
from backend.rag.retriever import retrieve
from backend.rag.vector_store import VectorStore

# Optional: flag to trigger re-ingestion of specific sources
# Here we only re-query and suggest; full embedding refresh can be a job.


def process_incorrect_feedback(limit: int = 20) -> List[Dict[str, Any]]:
    """
    For each incorrect feedback: run additional retrieval, return suggestions.
    In production: queue knowledge update (re-chunk, re-embed) for related docs.
    """
    incorrect = get_incorrect_feedback(limit=limit)
    results = []
    for entry in incorrect:
        query = entry.get("query", "")
        if not query:
            continue
        # Additional search with higher top_k to find better chunks
        extra = retrieve(query, top_k=15)
        results.append({
            "feedback_id": entry.get("id"),
            "query": query,
            "original_chunks_count": len(entry.get("retrieved_chunks", [])),
            "additional_docs": extra.get("documents", [])[:5],
            "sources": extra.get("sources", []),
            "suggestion": "Consider adding or re-ingesting content for this query.",
        })
    return results


def trigger_embedding_refresh(collection_name: str = None) -> Dict[str, Any]:
    """
    Placeholder: in production, re-embed all documents in collection.
    Here we only return collection count.
    """
    store = VectorStore(collection_name=collection_name)
    count = store.count()
    return {
        "message": "Embedding refresh not implemented (use ingestion pipeline to re-add docs).",
        "collection_count": count,
    }
