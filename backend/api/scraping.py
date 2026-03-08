"""
Scraping API: trigger crawl, list sources.
"""
import traceback

from fastapi import APIRouter, HTTPException, Query

from backend.scraping import LEGAL_SOURCES, SOURCE_CONFIG, run_scheduled_scrape, SEED_URLS

router = APIRouter(prefix="/scraping", tags=["scraping"])


@router.get("/sources")
def sources():
    """List registered legal sources."""
    return {"sources": LEGAL_SOURCES, "config": SOURCE_CONFIG}


@router.post("/run")
def run(
    ingest: bool = Query(True),
    urls: str | None = Query(None, description="Comma-separated URLs; default seed URLs"),
):
    """Run scheduled scrape (seed URLs or provided)."""
    try:
        url_list = [u.strip() for u in urls.split(",") if u.strip()] if urls else SEED_URLS
        return run_scheduled_scrape(urls=url_list, ingest=ingest)
    except Exception as e:
        tb = traceback.format_exc()
        raise HTTPException(status_code=500, detail=f"{type(e).__name__}: {e}\n\n{tb}")
