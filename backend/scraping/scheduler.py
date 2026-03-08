"""
Simple scheduler for periodic scraping (e.g. daily legal source crawl).
Can be triggered via API or cron; full job queue left for production (Celery/Redis).
"""
from datetime import datetime
from typing import Callable, List, Optional

from backend.scraping.legal_scraper import scrape_url
from backend.scraping.site_registry import LEGAL_SOURCES, SOURCE_CONFIG


# Seed URLs per source (in production, discover via sitemap/crawl)
SEED_URLS: List[str] = [
    "https://cleartax.in/s/80c-deductions",
    "https://cleartax.in/s/80d-deduction-health-insurance",
    "https://cleartax.in/s/hra-exemption",
]


def run_scheduled_scrape(
    urls: Optional[List[str]] = None,
    ingest: bool = True,
) -> dict:
    """Run scrape on seed URLs (or provided). Returns summary."""
    urls = urls or SEED_URLS
    results = []
    for url in urls:
        r = scrape_url(url, ingest=ingest)
        results.append(r)
    return {
        "run_at": datetime.utcnow().isoformat() + "Z",
        "urls_processed": len(results),
        "success_count": sum(1 for x in results if x.get("success")),
        "chunks_ingested": sum(x.get("chunks_ingested", 0) for x in results),
        "results": results,
    }
