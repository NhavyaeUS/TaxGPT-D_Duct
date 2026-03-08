"""
Registry of approved legal/tax sources for scraping.
Add new sources by appending to LEGAL_SOURCES and optionally to SOURCE_CONFIG.
"""
from typing import Dict, List, Optional

# Domains we are allowed to crawl (no scheme, no path)
LEGAL_SOURCES: List[str] = [
    "incometax.gov.in",
    "cleartax.in",
    "taxmann.com",
]

# Optional per-source config: start paths, rate limit, etc.
SOURCE_CONFIG: Dict[str, Dict[str, Optional[str]]] = {
    "cleartax.in": {"start_path": "/s/", "notes": "Tax guides"},
    "incometax.gov.in": {"start_path": "/", "notes": "Official IT dept"},
    "taxmann.com": {"start_path": "/", "notes": "Tax commentary"},
}


def get_allowed_domain(host: str) -> Optional[str]:
    """Return the registered domain if host is in LEGAL_SOURCES, else None."""
    host = host.lower().strip()
    if host.startswith("www."):
        host = host[4:]
    return host if host in LEGAL_SOURCES else None


def is_allowed_url(url: str) -> bool:
    """Check if URL's host is in LEGAL_SOURCES."""
    from urllib.parse import urlparse
    try:
        parsed = urlparse(url)
        return get_allowed_domain(parsed.netloc or "") is not None
    except Exception:
        return False
