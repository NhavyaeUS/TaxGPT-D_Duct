"""
Ollama LLM client: chat completion, context injection, optional structured output.
"""
from typing import Any, Dict, List, Optional

import ollama
from backend.config import settings


def chat(
    messages: List[Dict[str, str]],
    model: Optional[str] = None,
    stream: bool = False,
) -> Any:
    """Send chat completion to Ollama."""
    model = model or settings.ollama_chat_model
    if stream:
        return ollama.chat(
            model=model,
            messages=messages,
            stream=True,
        )
    return ollama.chat(model=model, messages=messages)


def chat_with_context(
    user_message: str,
    context: str,
    system_prompt: Optional[str] = None,
    model: Optional[str] = None,
) -> str:
    """Build messages with context and optional system prompt; return assistant content."""
    system = system_prompt or (
        "You are a helpful Indian tax assistant. Answer based only on the provided context. "
        "If the context does not contain relevant information, say so. "
        "Cite sections (e.g. Section 80C) when applicable."
    )
    content = f"""Context:\n{context}\n\nQuestion: {user_message}"""
    messages: List[Dict[str, str]] = [
        {"role": "system", "content": system},
        {"role": "user", "content": content},
    ]
    response = chat(messages=messages, model=model)
    return response["message"]["content"]


def stream_chat_with_context(
    user_message: str,
    context: str,
    system_prompt: Optional[str] = None,
    model: Optional[str] = None,
):
    """Stream response with context."""
    system = system_prompt or (
        "You are a helpful Indian tax assistant. Answer based on the provided context. "
        "Cite sections when applicable."
    )
    content = f"""Context:\n{context}\n\nQuestion: {user_message}"""
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": content},
    ]
    return chat(messages=messages, model=model, stream=True)
