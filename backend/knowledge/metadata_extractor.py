"""
Extract metadata for chunks: section, category, source, year.
"""
import re
from typing import Any, Dict, Optional


# Patterns to detect section numbers (e.g. 80C, 80D, Section 80G)
SECTION_PATTERN = re.compile(
    r"(?:section|sec\.?|§)\s*(\d+[A-Za-z]?)",
    re.IGNORECASE,
)
YEAR_PATTERN = re.compile(r"\b(20\d{2})\b")


def extract_metadata_from_text(
    text: str,
    source: Optional[str] = None,
    default_category: str = "general",
) -> Dict[str, Any]:
    """
    Heuristic metadata from chunk text.
    Returns dict with section, category, source, year.
    """
    meta: Dict[str, Any] = {
        "section": None,
        "category": default_category,
        "source": source or "unknown",
        "year": None,
    }
    sections = SECTION_PATTERN.findall(text)
    if sections:
        meta["section"] = sections[0]
        # Map common sections to category
        s = sections[0].upper()
        if "80C" in s or "80c" in text.lower():
            meta["category"] = "deduction"
        elif "80D" in s or "80d" in text.lower():
            meta["category"] = "deduction"
        elif "80G" in s:
            meta["category"] = "deduction"
        elif "hra" in text.lower() or "house rent" in text.lower():
            meta["category"] = "deduction"
    years = YEAR_PATTERN.findall(text)
    if years:
        meta["year"] = int(years[-1])
    return meta
