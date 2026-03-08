"""
Identify potential deductions from user profile: 80C, 80D, HRA, education loan, etc.
"""
from typing import Any, Dict, List

from backend.user.profile_builder import get_profile
from backend.rag.retriever import retrieve


# Known deduction categories and rough limits (simplified)
DEDUCTION_HINTS = [
    {"section": "80C", "keywords": ["80c", "elss", "ppf", "lic", "ulip", "fd", "nsc"], "limit": 150000},
    {"section": "80D", "keywords": ["80d", "health insurance", "mediclaim"], "limit": 25000},  # + senior
    {"section": "80E", "keywords": ["80e", "education loan", "interest"], "limit": None},
    {"section": "80G", "keywords": ["80g", "donation", "charity"], "limit": None},
    {"section": "HRA", "keywords": ["hra", "house rent", "rent allowance"], "limit": None},
]


def find_potential_deductions(user_id: str) -> List[Dict[str, Any]]:
    """Match profile to deduction categories and return suggestions."""
    profile = get_profile(user_id)
    if not profile:
        return []
    suggestions = []
    inv = (profile.get("investments") or {})
    ins = (profile.get("insurance") or {})
    rent = profile.get("rent")
    loans = (profile.get("loans") or {})

    # 80C
    current_80c = inv.get("80c") or inv.get("elss") or inv.get("ppf") or 0
    try:
        current_80c = float(current_80c)
    except (TypeError, ValueError):
        current_80c = 0
    if current_80c < 150000:
        suggestions.append({
            "section": "80C",
            "category": "deduction",
            "current_value": current_80c,
            "limit": 150000,
            "message": f"You can invest up to ₹1.5L in 80C (ELSS, PPF, LIC, etc.). Current: ₹{current_80c:.0f}.",
        })

    # 80D
    health = ins.get("health") or 0
    try:
        health = float(health)
    except (TypeError, ValueError):
        health = 0
    suggestions.append({
        "section": "80D",
        "category": "deduction",
        "current_value": health,
        "limit": 25000,
        "message": "Health insurance premium up to ₹25,000 (₹50,000 for seniors) is deductible under 80D.",
    })

    # HRA
    if rent and profile.get("income"):
        suggestions.append({
            "section": "HRA",
            "category": "deduction",
            "current_value": rent,
            "limit": None,
            "message": "You may be eligible for HRA exemption if you receive HRA and pay rent.",
        })

    # Education loan
    if loans.get("education"):
        suggestions.append({
            "section": "80E",
            "category": "deduction",
            "current_value": loans.get("education"),
            "limit": None,
            "message": "Interest on education loan is deductible under 80E.",
        })

    return suggestions


def get_deduction_advice(user_id: str, query: str) -> Dict[str, Any]:
    """Combine retrieval with deduction finder for targeted advice."""
    rules = retrieve(query, top_k=5)
    deductions = find_potential_deductions(user_id)
    return {
        "retrieved_documents": rules.get("documents", []),
        "sources": rules.get("sources", []),
        "potential_deductions": deductions,
    }
