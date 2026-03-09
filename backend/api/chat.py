from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.chat.chat_service import handle_chat


router = APIRouter()


class ChatRequest(BaseModel):
    user_id: str
    message: str


class ChatResponse(BaseModel):
    answer: str
    confidence: float
    sources: list


@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest) -> ChatResponse:
    try:
        result = handle_chat(payload.user_id, payload.message)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return ChatResponse(
        answer=result.get("answer", ""),
        confidence=float(result.get("confidence", 0.0) or 0.0),
        sources=result.get("sources") or [],
    )

