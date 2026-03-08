"""
Reranker for retrieved chunks (optional; improves relevance).
Uses cross-encoder style scoring when available, else identity pass-through.
"""
from typing import List, Tuple

# Optional: use sentence-transformers cross-encoder for reranking
# e.g. cross-encoder/ms-marco-MiniLM-L-6-v2
RERANKER_MODEL: str = "cross-encoder/ms-marco-MiniLM-L-6-v2"


class Reranker:
    """Rerank (query, doc) pairs by relevance. Lazy-loads model."""

    _instance = None

    @classmethod
    def get(cls, use_cross_encoder: bool = False) -> "Reranker":
        if cls._instance is None:
            cls._instance = Reranker(use_cross_encoder=use_cross_encoder)
        return cls._instance

    def __init__(self, use_cross_encoder: bool = False) -> None:
        self.use_cross_encoder = use_cross_encoder
        self._model = None

    @property
    def model(self):
        if not self.use_cross_encoder:
            return None
        if self._model is None:
            try:
                from sentence_transformers import CrossEncoder
                self._model = CrossEncoder(RERANKER_MODEL)
            except Exception:
                self.use_cross_encoder = False
        return self._model

    def rerank(
        self,
        query: str,
        documents: List[str],
        top_k: int = 5,
    ) -> List[Tuple[str, float]]:
        """Return top_k (doc, score) sorted by relevance (higher better)."""
        if not documents:
            return []
        if not self.use_cross_encoder or self.model is None:
            # Pass-through: return first top_k with neutral score
            return [(d, 1.0) for d in documents[:top_k]]
        pairs = [(query, d) for d in documents]
        scores = self.model.predict(pairs)
        if hasattr(scores, "tolist"):
            scores = scores.tolist()
        indexed = list(zip(documents, scores))
        indexed.sort(key=lambda x: x[1], reverse=True)
        return indexed[:top_k]


def rerank_results(
    query: str,
    documents: List[str],
    top_k: int = 5,
    use_cross_encoder: bool = False,
) -> List[Tuple[str, float]]:
    r = Reranker.get(use_cross_encoder=use_cross_encoder)
    return r.rerank(query, documents, top_k=top_k)
