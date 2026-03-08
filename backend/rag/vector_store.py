"""
ChromaDB vector store for tax knowledge base.
Uses sentence-transformers embeddings (injected when adding/querying).
ChromaDB metadata must be str, int, float, or bool — no None.
"""
from pathlib import Path
from typing import Any, Dict, List, Optional

import chromadb
from chromadb.config import Settings as ChromaSettings

from backend.config import settings
from backend.rag.embeddings import get_embeddings


def _sanitize_metadata(meta: Dict[str, Any]) -> Dict[str, Any]:
    """ChromaDB only accepts str, int, float, bool. Remove/convert None and invalid types."""
    out: Dict[str, Any] = {}
    for k, v in meta.items():
        if v is None:
            continue
        if isinstance(v, (str, int, float, bool)):
            out[k] = v
        elif isinstance(v, (list, dict)):
            out[k] = str(v)
        else:
            out[k] = str(v)
    return out


def get_chroma_client() -> chromadb.PersistentClient:
    path = str(settings.vector_db_absolute)
    Path(path).mkdir(parents=True, exist_ok=True)
    return chromadb.PersistentClient(
        path=path,
        settings=ChromaSettings(anonymized_telemetry=False),
    )


def get_collection(name: Optional[str] = None):
    name = name or settings.chroma_collection
    client = get_chroma_client()
    return client.get_or_create_collection(
        name=name,
        metadata={"description": "D_Duct tax knowledge base"},
    )


class VectorStore:
    """ChromaDB store with explicit sentence-transformers embeddings."""

    def __init__(self, collection_name: Optional[str] = None):
        self.collection = get_collection(collection_name)
        self.embedder = get_embeddings()

    def add(
        self,
        ids: List[str],
        documents: List[str],
        metadatas: Optional[List[Dict[str, Any]]] = None,
    ) -> None:
        embeddings = self.embedder.encode(documents)
        raw = metadatas or [{}] * len(ids)
        sanitized = [_sanitize_metadata(m) for m in raw]
        self.collection.add(
            ids=ids,
            documents=documents,
            embeddings=embeddings,
            metadatas=sanitized,
        )

    def query(
        self,
        query_texts: List[str],
        n_results: int = 10,
        where: Optional[Dict[str, Any]] = None,
        where_document: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        query_embeddings = self.embedder.encode(query_texts)
        kwargs: Dict[str, Any] = {
            "query_embeddings": query_embeddings,
            "n_results": n_results,
        }
        if where is not None:
            kwargs["where"] = where
        if where_document is not None:
            kwargs["where_document"] = where_document
        return self.collection.query(**kwargs)

    def count(self) -> int:
        return self.collection.count()
