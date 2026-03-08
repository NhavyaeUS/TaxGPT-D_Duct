"""
Sentence-Transformer based embeddings for RAG.
Uses all-MiniLM-L6-v2 as per spec.
"""
from typing import List, Union

from backend.config import settings


class EmbeddingModel:
    """Lazy-loaded SentenceTransformer wrapper."""

    _instance = None

    @classmethod
    def get(cls) -> "EmbeddingModel":
        if cls._instance is None:
            cls._instance = EmbeddingModel()
        return cls._instance

    def __init__(self) -> None:
        self._model = None

    @property
    def model(self):
        if self._model is None:
            from sentence_transformers import SentenceTransformer
            self._model = SentenceTransformer(settings.embedding_model)
        return self._model

    def encode(self, texts: Union[str, List[str]]) -> List[List[float]]:
        if isinstance(texts, str):
            texts = [texts]
        embeddings = self.model.encode(texts, convert_to_numpy=True)
        if len(embeddings.shape) == 1:
            embeddings = embeddings.reshape(1, -1)
        return embeddings.tolist()

    def encode_single(self, text: str) -> List[float]:
        return self.encode(text)[0]


def get_embeddings() -> EmbeddingModel:
    return EmbeddingModel.get()
