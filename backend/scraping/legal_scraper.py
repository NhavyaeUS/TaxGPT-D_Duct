"""
Legal scraper: crawl approved domains, extract article text, remove nav/ads, store raw HTML.
Sends extracted text to ingestion pipeline.
"""
import os
import time
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup

from backend.config import settings
from backend.knowledge.cleaner import clean_html_text
from backend.knowledge.ingestion_pipeline import ingest_text
from backend.scraping.site_registry import LEGAL_SOURCES, is_allowed_url, SOURCE_CONFIG


HEADERS = {"User-Agent": settings.scrape_user_agent}
DELAY = settings.scrape_delay_seconds


def extract_article_text(html: str, url: str = "") -> str:
    """Extract main article text; strip nav, ads, scripts."""
    soup = BeautifulSoup(html, "html.parser")
    for tag in soup(["script", "style", "nav", "header", "footer", "aside", "form"]):
        tag.decompose()
    text = soup.get_text(separator="\n")
    return clean_html_text(text)


def fetch_page(url: str) -> Optional[str]:
    """Fetch URL; return HTML or None."""
    if not is_allowed_url(url):
        return None
    try:
        r = requests.get(url, headers=HEADERS, timeout=15)
        r.raise_for_status()
        return r.text
    except Exception:
        return None


def scrape_url(
    url: str,
    raw_dir: Optional[Path] = None,
    ingest: bool = True,
    source_label: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Scrape one URL: fetch, save raw HTML to raw_dir, optionally ingest text into RAG.
    Returns dict with url, success, raw_path, chunks_ingested, error.
    """
    raw_dir = raw_dir or settings.data_raw
    raw_dir = Path(raw_dir)
    raw_dir.mkdir(parents=True, exist_ok=True)
    result: Dict[str, Any] = {
        "url": url,
        "success": False,
        "raw_path": None,
        "chunks_ingested": 0,
        "error": None,
    }
    html = fetch_page(url)
    if not html:
        result["error"] = "Fetch failed or URL not allowed"
        return result
    parsed = urlparse(url)
    host = parsed.netloc or "unknown"
    safe_name = host.replace(".", "_") + "_" + (parsed.path or "index").strip("/").replace("/", "_") or "page"
    raw_path = raw_dir / f"{safe_name}.html"
    try:
        raw_path.write_text(html, encoding="utf-8")
        result["raw_path"] = str(raw_path)
    except Exception as e:
        result["error"] = str(e)
        return result
    text = extract_article_text(html, url)
    if not text.strip():
        result["success"] = True
        return result
    result["success"] = True
    if ingest:
        source = source_label or host
        result["chunks_ingested"] = ingest_text(text, source=source, category="legal")
    return result


def scrape_urls(
    urls: List[str],
    raw_dir: Optional[Path] = None,
    ingest: bool = True,
    delay: float = DELAY,
) -> List[Dict[str, Any]]:
    """Scrape multiple URLs with delay between requests."""
    results = []
    for url in urls:
        results.append(scrape_url(url, raw_dir=raw_dir, ingest=ingest))
        time.sleep(delay)
    return results
