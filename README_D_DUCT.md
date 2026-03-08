# D_Duct — AI Tax Copilot

AI tax assistant built on the existing RAG API and web scraper.

## Architecture

- **Backend API** (FastAPI): `backend/` — RAG, tax reasoning, profile, compliance, documents, feedback, scraping
- **RAG**: Sentence-Transformer `all-MiniLM-L6-v2`, ChromaDB, optional reranker, citations
- **Knowledge**: Ingestion pipeline (clean → chunk → metadata → embed → ChromaDB)
- **Scraping**: `backend/scraping/site_registry.py` — add domains to `LEGAL_SOURCES` to allow new legal sources
- **User profile**: In-memory store (or PostgreSQL via `DATABASE_URL`)
- **Frontend**: Next.js, React, TypeScript, Tailwind, Recharts

## Quick start

### Backend

```bash
# From project root
python -m venv venv
source venv/bin/activate   # or venv\Scripts\activate on Windows
pip install -r requirements.txt

# Optional: seed knowledge (run scraper once, then ingest)
# Or use existing data/chunks and run scripts/build_kb.py (writes to kb/); then set VECTOR_DB_PATH=kb if you prefer.

# Run API
export PYTHONPATH="${PYTHONPATH}:$(pwd)"
python run_backend.py
# Or: uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

- API: http://localhost:8000  
- Docs: http://localhost:8000/docs  

### Frontend

```bash
cd frontend
npm install
npm run dev
```

- App: http://localhost:3000  

### Ollama

- Run Ollama locally and pull a model: `ollama pull phi3` (or set `OLLAMA_CHAT_MODEL`).

## Environment (optional)

Create `.env` in project root:

- `OLLAMA_HOST` — default http://localhost:11434  
- `OLLAMA_CHAT_MODEL` — default phi3  
- `VECTOR_DB_PATH` — default vector_db  
- `CHROMA_COLLECTION` — default tax_kb  
- `JWT_SECRET` — for auth  
- `DATABASE_URL` — for PostgreSQL (optional)  

## Adding new legal sources

Edit `backend/scraping/site_registry.py` and add the domain to `LEGAL_SOURCES`:

```python
LEGAL_SOURCES = [
    "incometax.gov.in",
    "cleartax.in",
    "taxmann.com",
    "your-new-source.com",
]
```

Then trigger a scrape via `POST /scraping/run` or run the scheduler.

## API overview

| Area | Endpoints |
|------|-----------|
| Chat | `POST /chat/ask`, `GET /chat/ask`, `GET /chat/history` |
| Auth | `POST /auth/token`, `GET /auth/me` |
| Profile | `GET /profile`, `PUT /profile` |
| Deductions | `GET /deductions/potential`, `GET /deductions/advice`, `GET /deductions/simulate/elss` |
| Compliance | `GET /compliance/status`, `GET /compliance/checklist`, `GET /compliance/deadlines` |
| Documents | `POST /documents/upload`, `POST /documents/submit` |
| Insights | `GET /insights/income-vs-tax`, `GET /insights/deduction-breakdown`, `GET /insights/tax-savings-potential` |
| Feedback | `POST /feedback/submit` |
| Scraping | `GET /scraping/sources`, `POST /scraping/run` |

Responses that use RAG include `sources` and `confidence` where applicable.
