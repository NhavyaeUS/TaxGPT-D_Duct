"""
D_Duct — AI Tax Copilot. FastAPI application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import settings
from backend.api import (
    chat_router,
    auth_router,
    profile_router,
    deductions_router,
    compliance_router,
    documents_router,
    feedback_router,
    scraping_router,
)
from backend.api.insights import router as insights_router

app = FastAPI(
    title=settings.app_name,
    description="AI-powered tax assistant: RAG, deductions, planning, compliance.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router)
app.include_router(auth_router)
app.include_router(profile_router)
app.include_router(deductions_router)
app.include_router(compliance_router)
app.include_router(documents_router)
app.include_router(feedback_router)
app.include_router(scraping_router)
app.include_router(insights_router)


@app.get("/")
def root():
    return {"app": settings.app_name, "docs": "/docs", "health": "/health"}


@app.get("/health")
def health():
    return {"status": "ok"}
