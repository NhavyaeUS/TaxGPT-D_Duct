"""
Document upload and analysis: receipts, insurance, investment statements.
Pipeline: upload → OCR/text extraction → deduction mapping (stub).
"""
import hashlib
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, File, UploadFile
from pydantic import BaseModel

from backend.config import settings
from backend.knowledge.ingestion_pipeline import ingest_text

router = APIRouter(prefix="/documents", tags=["documents"])

# Store uploads under data/raw/uploads (or similar)
UPLOAD_DIR = settings.project_root / "data" / "raw" / "uploads"


class DocumentAnalysisResult(BaseModel):
    file_id: str
    filename: str
    extracted_text: Optional[str] = None
    deduction_mapping: Optional[Dict[str, Any]] = None
    chunks_ingested: int = 0


def _extract_text_from_file(content: bytes, filename: str) -> str:
    """Stub: try UTF-8 text; in production add OCR (e.g. pytesseract, unstructured)."""
    try:
        return content.decode("utf-8")
    except UnicodeDecodeError:
        return ""


def _map_to_deductions(text: str) -> Dict[str, Any]:
    """Stub: map extracted text to deduction categories (e.g. 80C, 80D)."""
    text_lower = text.lower()
    mapping = {}
    if "80c" in text_lower or "elss" in text_lower or "ppf" in text_lower:
        mapping["80C"] = "Possible 80C document"
    if "insurance" in text_lower or "health" in text_lower or "80d" in text_lower:
        mapping["80D"] = "Possible 80D document"
    if "rent" in text_lower or "hra" in text_lower:
        mapping["HRA"] = "Possible HRA document"
    return mapping


@router.post("/upload", response_model=DocumentAnalysisResult)
async def upload(
    file: UploadFile = File(...),
    user_id: Optional[str] = None,
) -> Dict[str, Any]:
    """Upload document; extract text; optionally ingest into user context; return deduction mapping."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    content = await file.read()
    file_id = hashlib.sha256(content[:1024] + file.filename.encode()).hexdigest()[:12]
    ext = Path(file.filename or "").suffix
    save_path = UPLOAD_DIR / f"{file_id}{ext}"
    save_path.write_bytes(content)

    extracted = _extract_text_from_file(content, file.filename or "")
    deduction_mapping = _map_to_deductions(extracted) if extracted else {}
    chunks_ingested = 0
    if extracted.strip():
        source = f"upload:{user_id or 'anon'}:{file.filename or file_id}"
        chunks_ingested = ingest_text(extracted, source=source, category="user_document")

    return {
        "file_id": file_id,
        "filename": file.filename or "unknown",
        "extracted_text": extracted[:2000] if extracted else None,
        "deduction_mapping": deduction_mapping,
        "chunks_ingested": chunks_ingested,
    }


class DocumentSubmission(BaseModel):
    user_name: str = "default"
    content: str


@router.post("/submit")
async def submit_document(body: DocumentSubmission) -> Dict[str, Any]:
    """Legacy-style: submit raw text as document (backward compatible with old /documents)."""
    chunks = [c.strip() for c in body.content.split("\n\n") if c.strip()]
    from backend.rag.vector_store import VectorStore
    store = VectorStore()
    ids = [f"{body.user_name}-chunk{i}" for i in range(len(chunks))]
    metadatas = [{"source": "profile", "user_name": body.user_name, "chunk_index": i} for i in range(len(chunks))]
    store.add(ids=ids, documents=chunks, metadatas=metadatas)
    return {"message": f"Added {len(chunks)} chunks for user '{body.user_name}'.", "user_name": body.user_name, "chunks_added": len(chunks)}
