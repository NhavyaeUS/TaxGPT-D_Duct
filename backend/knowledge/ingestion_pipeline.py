"""
Pipeline: raw text → clean → chunk → metadata → embed → ChromaDB.
"""
import hashlib
from typing import Any, Dict, List, Optional

from backend.knowledge.cleaner import clean_text
from backend.knowledge.chunker import chunk_text
from backend.knowledge.metadata_extractor import extract_metadata_from_text
from backend.rag.vector_store import VectorStore


def ingest_text(
    text: str,
    source: str = "unknown",
    category: str = "general",
    collection_name: Optional[str] = None,
) -> int:
    """
    Ingest one document: clean, chunk, extract metadata, add to vector store.
    Returns number of chunks added.
    """
    cleaned = clean_text(text)
    if not cleaned:
        return 0
    chunks = chunk_text(cleaned)
    store = VectorStore(collection_name=collection_name)
    ids: List[str] = []
    documents: List[str] = []
    metadatas: List[Dict[str, Any]] = []
    for i, chunk in enumerate(chunks):
        meta = extract_metadata_from_text(chunk, source=source, default_category=category)
        chunk_id = hashlib.sha256(f"{source}_{i}_{chunk[:50]}".encode()).hexdigest()[:16]
        ids.append(chunk_id)
        documents.append(chunk)
        metadatas.append(meta)
    store.add(ids=ids, documents=documents, metadatas=metadatas)
    return len(ids)


def ingest_chunks_with_metadata(
    chunks: List[str],
    metadatas: Optional[List[Dict[str, Any]]] = None,
    source: str = "unknown",
    collection_name: Optional[str] = None,
) -> int:
    """Ingest pre-made chunks (e.g. from scraper) with optional metadata."""
    store = VectorStore(collection_name=collection_name)
    ids = []
    docs = []
    out_metas: List[Dict[str, Any]] = []
    for i, chunk in enumerate(chunks):
        base_meta = (metadatas[i] if metadatas and i < len(metadatas) else {}) or {}
        if not base_meta.get("source"):
            base_meta = {**extract_metadata_from_text(chunk, source=source), **base_meta}
        else:
            base_meta.setdefault("source", source)
        chunk_id = hashlib.sha256(f"{source}_{i}_{chunk[:50]}".encode()).hexdigest()[:16]
        ids.append(chunk_id)
        docs.append(chunk)
        out_metas.append(base_meta)
    store.add(ids=ids, documents=docs, metadatas=out_metas)
    return len(ids)
