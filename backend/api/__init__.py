from backend.api.chat import router as chat_router
from backend.api.auth import router as auth_router
from backend.api.profile import router as profile_router
from backend.api.deductions import router as deductions_router
from backend.api.compliance import router as compliance_router
from backend.api.documents import router as documents_router
from backend.api.feedback import router as feedback_router
from backend.api.scraping import router as scraping_router

__all__ = [
    "chat_router",
    "auth_router",
    "profile_router",
    "deductions_router",
    "compliance_router",
    "documents_router",
    "feedback_router",
    "scraping_router",
]
