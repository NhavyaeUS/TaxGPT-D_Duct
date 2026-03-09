import chromadb
import ollama
from scripts.gemini_context import get_gemini_context


conversation_history = []

# Connect to chroma database (module-level so it can be reused)
client = chromadb.PersistentClient(path="kb")
collection = client.get_or_create_collection("tax_kb")


def build_rag_context(question: str):
    """
    Core RAG pipeline used by both the CLI tool and the FastAPI backend.

    Returns (final_context, sources, documents).
    """
    # ---------------- EMBED QUERY ----------------
    query_embedding = ollama.embeddings(
        model="nomic-embed-text", prompt=question
    )["embedding"]

    # ---------------- VECTOR SEARCH ----------------
    results = collection.query(query_embeddings=[query_embedding], n_results=20)

    retrieved_docs = results["documents"][0]
    retrieved_meta = results["metadatas"][0]

    # ---------------- HYBRID KEYWORD SCORING ----------------
    keywords = question.lower().split()

    scored_chunks = []

    for doc, meta in zip(retrieved_docs, retrieved_meta):
        score = 0

        doc_lower = doc.lower()

        # keyword matching score
        for word in keywords:
            if len(word) > 2 and word in doc_lower:
                score += 1

        # skip tiny fragments
        if len(doc) < 120:
            continue

        scored_chunks.append((score, doc, meta))

    # ---------------- RERANK ----------------
    scored_chunks.sort(reverse=True, key=lambda x: x[0])

    top_chunks = scored_chunks[:5]

    documents = [x[1] for x in top_chunks]
    sources = [x[2] for x in top_chunks]

    # ---------------- NO CONTEXT FOUND ----------------
    if not documents:
        return None, [], []

    MAX_CONTEXT = 5000

    context = ""
    for doc in documents:
        if len(context) + len(doc) > MAX_CONTEXT:
            break
        context += doc + "\n\n"
    gemini_context = get_gemini_context(question)
    final_context = f"""
    Database Context:
    {context}

    External Knowledge:
    {gemini_context}
    """
    return final_context, sources, documents


def rag_answer(question: str):
    """
    High-level helper: run RAG and get a natural language answer.

    Returns (answer, final_context).
    """
    global conversation_history

    final_context, sources, _ = build_rag_context(question)
    if not final_context:
        return "I don't know based on the current knowledge base.", ""

    # ---------------- LLM PROMPT ----------------

    prompt = f"""
        You are TaxGPT, an expert AI assistant specialized in Indian taxation.

        Your job:
        - Explain tax rules clearly
        - Answer conversationally
        - Help users understand tax laws
        - Use retrieved context when relevant

        Guidelines:
        - Prefer information from the context
        - If context is insufficient, say you are unsure
        - Speak naturally like a human assistant
        - Explain step-by-step if needed

        Retrieved context:
        {final_context}

        User question:
        {question}
        """

    messages = [
        {"role": "system", "content": "You are TaxGPT, an AI tax assistant."}
    ]

    messages += conversation_history
    messages.append({"role": "user", "content": prompt})

    response = ollama.chat(
        model="qwen2.5", options={"temperature": 0.2}, messages=messages
    )

    answer = response["message"]["content"]
    conversation_history.append({"role": "user", "content": question})
    conversation_history.append({"role": "assistant", "content": answer})
    if len(conversation_history) > 10:
        conversation_history = conversation_history[-10:]

    return answer, final_context


if __name__ == "__main__":
    # Preserve the original CLI behaviour for terminal use
    print("TaxGPT ready. Ask your tax questions.")
    print("Type 'exit' to quit.\n")

    while True:
        question = input("You: ").strip()

        if question.lower() in ["exit", "quit"]:
            break

        answer, final_context = rag_answer(question)

        print("\nRetrieved Context:\n")
        print(final_context)
        print()
        print("TaxGPT:", answer)
