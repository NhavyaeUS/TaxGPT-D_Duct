"""
Clean raw HTML/text: normalize whitespace, remove nav/ads patterns.
"""
import re
from typing import Optional


def clean_text(text: str) -> str:
    """Normalize spaces and newlines; strip."""
    if not text or not text.strip():
        return ""
    text = re.sub(r"\n+", "\n", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n ", "\n", text)
    return text.strip()


def clean_html_text(html_text: str, drop_short_lines: int = 20) -> str:
    """
    Clean text extracted from HTML: remove very short lines (nav/ads),
    normalize whitespace.
    """
    lines = html_text.split("\n")
    cleaned = []
    for line in lines:
        line = line.strip()
        if len(line) < drop_short_lines and not line.isdigit():
            continue
        cleaned.append(line)
    return clean_text("\n".join(cleaned))
