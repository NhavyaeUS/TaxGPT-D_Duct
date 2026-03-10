from __future__ import annotations

from typing import Any, Dict, List, Tuple

import chromadb
import ollama

from app.utils.gemini_context import get_gemini_context
from backend.chat.memory import add_message, get_memory
from backend.database.users_db import get_user_by_id


def _retrieve_context(question: str, top_k: int = 5) -> Tuple[List[str], List[dict], float]:
    # Reuse the existing KB storage location ("kb/") and collection name ("tax_kb"),
    # but avoid importing `app.rag.query_kb` at startup because it hard-fails if the
    # collection hasn't been created yet.
    client = chromadb.PersistentClient(path="kb")
    try:
        collection = client.get_collection("tax_kb")
    except Exception:
        collection = client.get_or_create_collection("tax_kb")

    query_embedding = ollama.embeddings(
        model="nomic-embed-text",
        prompt=question,
    )["embedding"]

    results = collection.query(query_embeddings=[query_embedding], n_results=20)

    retrieved_docs = results["documents"][0]
    retrieved_meta = results["metadatas"][0]

    keywords = question.lower().split()
    scored_chunks: List[Tuple[int, str, dict]] = []

    for doc, meta in zip(retrieved_docs, retrieved_meta):
        score = 0
        doc_lower = doc.lower()
        for word in keywords:
            if len(word) > 2 and word in doc_lower:
                score += 1
        if len(doc) < 120:
            continue
        scored_chunks.append((score, doc, meta))

    scored_chunks.sort(reverse=True, key=lambda x: x[0])
    top_chunks = scored_chunks[:top_k]

    documents = [x[1] for x in top_chunks]
    sources = [x[2] for x in top_chunks]

    max_score = top_chunks[0][0] if top_chunks else 0
    confidence = 0.5 + min(max_score / 10.0, 0.5)

    return documents, sources, confidence


def _build_prompt(user: Dict[str, Any], history: List[dict], context_docs: List[str], question: str) -> str:
    profile_text = f"""
User financial profile:
- Name: {user.get('name')}
- Employment type: {user.get('employment_type')}
- Annual income: ₹{user.get('income')}
- Preferred tax regime: {user.get('tax_regime')}
- 80C used: ₹{user.get('80C_used')}
- 80D used: ₹{user.get('80D_used')}
- NPS (80CCD(1B)) used: ₹{user.get('NPS_used')}
- Annual rent paid: ₹{user.get('rent_paid')}
""".strip()

    history_text = ""
    if history:
        lines = []
        for m in history[-10:]:
            lines.append(f"{m['role'].upper()}: {m['content']}")
        history_text = "\n".join(lines)

    kb_context = "\n\n".join(context_docs)
    gemini_context = get_gemini_context(question)

    prompt = f"""
SYSTEM:
You are D_Duct, a professional Indian tax advisor.
You must always follow current Indian income tax rules and give practical, conservative guidance.
Explain in clear, simple language and show key numbers when doing calculations.
If something is uncertain or depends on future changes, clearly say so.

{profile_text}

Conversation so far (most recent last):
{history_text or "No previous conversation."}

Retrieved tax law context from the knowledge base:
{kb_context}

Additional background from external model:
{gemini_context}

User question:
{question}

Instructions:
- Use the user's financial profile when giving advice.
- If giving a tax estimate, clearly state it is an estimate, and specify the regime (old/new).
- Refer to sections of the Income Tax Act when relevant.
- Encourage the user to consult a CA for final filing, especially for complex cases.
Answer now as D_Duct.
"""
    return prompt.strip()


def handle_chat(user_id: str, message: str) -> Dict[str, Any]:
    user = get_user_by_id(user_id)
    if not user:
        raise ValueError("User not found")

    documents, sources, rag_conf = _retrieve_context(message, top_k=5)

    if not documents:
        answer = "I could not find anything relevant in the tax knowledge base for this query. Please try rephrasing or asking a more specific question about Indian taxation."
        add_message(user_id, "user", message)
        add_message(user_id, "assistant", answer)
        return {"answer": answer, "confidence": 0.5, "sources": []}

    history = get_memory(user_id)
    prompt = _build_prompt(user, history, documents, message)

    messages = [{"role": "user", "content": prompt}]

    response = ollama.chat(
        model="qwen2.5",
        options={"temperature": 0.2},
        messages=messages,
    )

    answer = response["message"]["content"]

    add_message(user_id, "user", message)
    add_message(user_id, "assistant", answer)

    return {"answer": answer, "confidence": rag_conf, "sources": sources}

