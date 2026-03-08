from backend.scraping.site_registry import LEGAL_SOURCES, SOURCE_CONFIG, is_allowed_url, get_allowed_domain
from backend.scraping.legal_scraper import scrape_url, scrape_urls, extract_article_text, fetch_page
from backend.scraping.scheduler import run_scheduled_scrape, SEED_URLS

__all__ = [
    "LEGAL_SOURCES",
    "SOURCE_CONFIG",
    "is_allowed_url",
    "get_allowed_domain",
    "scrape_url",
    "scrape_urls",
    "extract_article_text",
    "fetch_page",
    "run_scheduled_scrape",
    "SEED_URLS",
]
