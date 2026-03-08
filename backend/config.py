"""
D_Duct — Central configuration.
Load from environment; defaults for local development.
"""
import os
from pathlib import Path
from typing import Optional


def _env(key: str, default: str = "") -> str:
    return os.environ.get(key, default).strip() or default


def _env_int(key: str, default: int) -> int:
    try:
        return int(os.environ.get(key, default))
    except (TypeError, ValueError):
        return default


def _env_float(key: str, default: float) -> float:
    try:
        return float(os.environ.get(key, default))
    except (TypeError, ValueError):
        return default


def _env_bool(key: str, default: bool = False) -> bool:
    v = os.environ.get(key, "").strip().lower()
    return v in ("1", "true", "yes") if v else default


class Settings:
    """Application settings from env and defaults."""

    def __init__(self) -> None:
        self.app_name = _env("APP_NAME", "D_Duct")
        self.debug = _env_bool("DEBUG", False)
        self.project_root = Path(__file__).resolve().parent.parent
        self.data_dir = Path(_env("DATA_DIR", "data"))
        self.vector_db_path = _env("VECTOR_DB_PATH", "vector_db")
        self.chroma_collection = _env("CHROMA_COLLECTION", "tax_kb")
        self.embedding_model = _env("EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2")
        self.rag_top_k = _env_int("RAG_TOP_K", 10)
        self.rag_chunk_size = _env_int("RAG_CHUNK_SIZE", 300)
        self.rag_chunk_overlap = _env_int("RAG_CHUNK_OVERLAP", 50)
        self.ollama_host = _env("OLLAMA_HOST", "http://localhost:11434")
        self.ollama_chat_model = _env("OLLAMA_CHAT_MODEL", "phi3")
        self.ollama_embedding_model = _env("OLLAMA_EMBEDDING_MODEL", "nomic-embed-text")
        self.database_url = _env("DATABASE_URL") or None
        self.jwt_secret = _env("JWT_SECRET", "change-me-in-production")
        self.jwt_algorithm = _env("JWT_ALGORITHM", "HS256")
        self.jwt_expire_minutes = _env_int("JWT_EXPIRE_MINUTES", 60 * 24 * 7)
        self.rate_limit_per_minute = _env_int("RATE_LIMIT_PER_MINUTE", 60)
        self.scrape_user_agent = _env("SCRAPE_USER_AGENT", "D_Duct-Bot/1.0 (Tax Research)")
        self.scrape_delay_seconds = _env_float("SCRAPE_DELAY_SECONDS", 1.0)

    @property
    def vector_db_absolute(self) -> Path:
        return self.project_root / self.vector_db_path

    @property
    def data_raw(self) -> Path:
        return self.project_root / self.data_dir / "raw"

    @property
    def data_cleaned(self) -> Path:
        return self.project_root / self.data_dir / "cleaned"

    @property
    def data_chunks(self) -> Path:
        return self.project_root / self.data_dir / "chunks"


settings = Settings()
