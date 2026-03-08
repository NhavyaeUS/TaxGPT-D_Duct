"""
RAG retriever: query → embed → vector search → optional rerank → context + citations.
"""
from typing import Any, Dict, List, Optional

from backend.config import settings
from backend.rag.reranker import rerank_results
from backend.rag.vector_store import VectorStore


def retrieve(
    query: str,
    top_k: Optional[int] = None,
    rerank_top_k: Optional[int] = None,
    use_reranker: bool = False,
    metadata_filter: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Run full pipeline: embed → search → optional rerank.
    Returns dict with keys: documents, metadatas, distances, sources (for citations).
    """
    top_k = top_k or settings.rag_top_k
    rerank_top_k = rerank_top_k or min(5, top_k)

    store = VectorStore()
    raw = store.query(
        query_texts=[query],
        n_results=top_k,
        where=metadata_filter,
    )

    doc_list = raw["documents"][0] if raw["documents"] else []
    meta_list = list(raw["metadatas"][0] if raw.get("metadatas") else [])
    while len(meta_list) < len(doc_list):
        meta_list.append({})
    distances = raw.get("distances", [[]])
    if distances:
        distances = distances[0]
    # Keep (doc, meta) pairs for rerank
    pairs = list(zip(doc_list, meta_list))

    if use_reranker and doc_list:
        ranked = rerank_results(query, doc_list, top_k=rerank_top_k, use_cross_encoder=True)
        ordered_docs = [d for d, _ in ranked]
        doc_to_meta = {d: m for d, m in pairs}
        doc_list = ordered_docs
        meta_list = [doc_to_meta.get(d, {}) for d in doc_list]

    # Build citation sources from metadata (e.g. section, source)
    sources: List[str] = []
    for m in (meta_list or [{}])[: len(doc_list)]:
        if not m:
            sources.append("Unknown")
            continue
        parts = []
        if m.get("section"):
            parts.append(m["section"])
        if m.get("source"):
            parts.append(m["source"])
        if m.get("category"):
            parts.append(m["category"])
        sources.append(" | ".join(parts) if parts else "Unknown")

    return {
        "documents": doc_list,
        "metadatas": meta_list[: len(doc_list)],
        "distances": distances[: len(doc_list)] if distances else [],
        "sources": sources,
    }
