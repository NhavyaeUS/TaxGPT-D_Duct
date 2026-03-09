from typing import Dict, Any, Optional, Literal

from fastapi import FastAPI
from pydantic import BaseModel

from scripts.detect_intent import detect_intent
from scripts.extract_financial_entities import extract_financial_entities
from scripts.suggest_deductions import suggest_deductions
from scripts.gemini_context import get_gemini_context
from scripts.query_kb import rag_answer

from tax_engine.individual_tax import calculate_individual_tax
from tax_engine.business_tax import calculate_business_tax
from tax_engine.firm_tax import calculate_firm_tax
from tax_engine.regime_compare import compare_regimes


ConversationStage = Literal[
    "greeting",
    "collect_taxpayer_type",
    "collect_income",
    "collect_deductions",
    "collect_expenses",
    "calculation_complete",
    "general_chat",
]


class ChatRequest(BaseModel):
    session_id: str
    message: Optional[str] = ""


class ChatResponse(BaseModel):
    reply: str
    profile: Dict[str, Any]
    stage: ConversationStage


class SessionState(BaseModel):
    stage: ConversationStage = "greeting"
    profile: Dict[str, Any] = {
        "taxpayer_type": None,
        "income": None,
        "deductions": None,
        "expenses": None,
        "raw_messages": [],
    }
    history: list = []


app = FastAPI(title="TaxGPT Conversational Backend")


sessions: Dict[str, SessionState] = {}


def get_session(session_id: str) -> SessionState:
    if session_id not in sessions:
        sessions[session_id] = SessionState()
    return sessions[session_id]


def normalize_number_from_text(text: str) -> Optional[float]:
    try:
        cleaned = (
            text.replace(",", "")
            .replace("₹", "")
            .replace("rs.", "")
            .replace("rs", "")
            .strip()
        )
        return float(cleaned)
    except Exception:
        return None


def handle_greeting(session: SessionState) -> str:
    session.stage = "collect_taxpayer_type"
    return (
        "Hello! I'm TaxGPT, your AI tax assistant.\n\n"
        "I can help you understand your taxes and calculate your tax liability.\n\n"
        "To get started, I need to understand your financial situation.\n\n"
        "First question:\n"
        "What type of taxpayer are you?\n\n"
        "Options:\n"
        "- Salaried individual\n"
        "- Business owner\n"
        "- Firm/partnership"
    )


def handle_taxpayer_type(session: SessionState, message: str) -> str:
    text = message.lower()
    taxpayer_type = None
    if "salary" in text or "salaried" in text or "individual" in text:
        taxpayer_type = "individual"
    elif "business" in text or "self-employed" in text:
        taxpayer_type = "business"
    elif "firm" in text or "partnership" in text:
        taxpayer_type = "firm"

    if not taxpayer_type:
        return (
            "Please choose one of the following taxpayer types:\n"
            "- Salaried individual\n"
            "- Business owner\n"
            "- Firm/partnership"
        )

    session.profile["taxpayer_type"] = taxpayer_type
    session.stage = "collect_income"
    return "Got it. What is your approximate annual income (in INR)?"


def handle_income(session: SessionState, message: str) -> str:
    number = normalize_number_from_text(message)
    if number is None:
        return "Please provide your approximate annual income as a number. For example: 1200000"

    session.profile["income"] = number
    session.stage = "collect_deductions"
    return (
        "Noted.\n\n"
        "Do you have any deductions under Section 80C (PPF, ELSS, LIC etc.) or other deductions? "
        "If yes, please share the approximate total deduction amount in INR. "
        "If none, you can reply with 0."
    )


def handle_deductions(session: SessionState, message: str) -> str:
    number = normalize_number_from_text(message)
    if number is None:
        return (
            "Please provide the total deduction amount as a number. For example: 150000 or 0 if none."
        )

    session.profile["deductions"] = number

    if session.profile.get("taxpayer_type") == "business":
        session.stage = "collect_expenses"
        return (
            "Thanks. For your business, what are your approximate annual business expenses "
            "(rent, salaries, utilities etc.) in INR?"
        )

    # For individual / firm we can move to calculation
    session.stage = "calculation_complete"
    return perform_tax_calculation(session)


def handle_expenses(session: SessionState, message: str) -> str:
    number = normalize_number_from_text(message)
    if number is None:
        return (
            "Please provide your approximate annual business expenses as a number. "
            "For example: 500000"
        )

    session.profile["expenses"] = number
    session.stage = "calculation_complete"
    return perform_tax_calculation(session)


def perform_tax_calculation(session: SessionState) -> str:
    taxpayer_type = session.profile.get("taxpayer_type")
    income = session.profile.get("income") or 0
    deductions = session.profile.get("deductions") or 0
    expenses = session.profile.get("expenses") or 0

    taxable_income = max(income - deductions, 0)

    if taxpayer_type == "business":
        result = calculate_business_tax(income, expenses)
    elif taxpayer_type == "firm":
        result = calculate_firm_tax(income)
    else:
        result = calculate_individual_tax(taxable_income)

    comparison = compare_regimes(income, deductions)

    summary_lines = [
        "Great. Let me calculate your estimated tax based on the information you provided.\n",
        f"Taxpayer type: {taxpayer_type}",
        f"Annual income: ₹{income:,.2f}",
        f"Deductions: ₹{deductions:,.2f}",
    ]
    if taxpayer_type == "business":
        summary_lines.append(f"Business expenses: ₹{expenses:,.2f}")

    summary_lines.extend(
        [
            f"\nTaxable income (approx): ₹{taxable_income:,.2f}",
            f"Estimated tax: ₹{result['tax']:,.2f}",
            f"Cess: ₹{result['cess']:,.2f}",
            f"Total tax: ₹{result['total_tax']:,.2f}",
            "\nRegime comparison (approx):",
            f"- Old regime total tax: ₹{comparison['old_regime_tax']:,.2f}",
            f"- New regime total tax: ₹{comparison['new_regime_tax']:,.2f}",
        ]
    )

    session.stage = "general_chat"

    summary_lines.append(
        "\nYou can now ask follow-up questions about your taxes, deductions, or anything else related to Indian tax law."
    )

    # Suggest possible deductions using RAG + Gemini context
    try:
        context = get_gemini_context(
            "Indian income tax deductions and common tax-saving options."
        )
        suggestions = suggest_deductions(
            f"Income: {income}, deductions: {deductions}, expenses: {expenses}", context
        )
        summary_lines.append("\nSome possible tax-saving ideas based on your profile:\n")
        summary_lines.append(suggestions)
    except Exception:
        # Fail silently, calculation result is still valid
        pass

    return "\n".join(summary_lines)


def handle_general_chat(session: SessionState, message: str) -> str:
    """
    After initial profile-based calculation, treat this as a general assistant:
    - Use intent detection for tax_calculation vs tax_question
    - For tax_calculation, leverage the financial entity extractor & tax engine
    - For tax_question, use the RAG pipeline from query_kb.rag_answer
    """
    intent = detect_intent(message)

    if intent == "tax_calculation":
        try:
            # Use unified RAG + Gemini context from rag_answer
            base_answer, final_context = rag_answer(message)
        except Exception:
            final_context = get_gemini_context(message)

        entities = extract_financial_entities(message, final_context)
        if not entities:
            return (
                "I couldn't clearly detect your income and deductions from that message. "
                "Could you share your income, major deductions, and (if applicable) business expenses in numbers?"
            )

        income_sources = entities.get("income_sources", [])
        if not income_sources:
            return (
                "I couldn't find any explicit income amounts in your message. "
                "Please tell me your approximate annual income in INR."
            )

        income = sum(i.get("amount", 0) for i in income_sources)
        deduction_list = entities.get("deductions", [])
        deductions = sum(d.get("amount", 0) for d in deduction_list)
        expenses = sum(e.get("amount", 0) for e in entities.get("expenses", []))

        taxpayer_type = entities.get("taxpayer_type", session.profile.get("taxpayer_type", "individual"))

        if taxpayer_type == "business":
            result = calculate_business_tax(income, expenses)
        elif taxpayer_type == "firm":
            result = calculate_firm_tax(income)
        else:
            taxable_income = max(income - deductions, 0)
            result = calculate_individual_tax(taxable_income)

        comparison = compare_regimes(income, deductions)

        reply = [
            "Here's an estimated tax calculation based on your message:",
            f"Detected income (approx): ₹{income:,.2f}",
            f"Detected deductions (approx): ₹{deductions:,.2f}",
        ]
        if taxpayer_type == "business":
            reply.append(f"Detected business expenses (approx): ₹{expenses:,.2f}")

        reply.extend(
            [
                f"\nEstimated tax: ₹{result['tax']:,.2f}",
                f"Cess: ₹{result['cess']:,.2f}",
                f"Total tax: ₹{result['total_tax']:,.2f}",
                "\nRegime comparison (approx):",
                f"- Old regime total tax: ₹{comparison['old_regime_tax']:,.2f}",
                f"- New regime total tax:   ₹{comparison['new_regime_tax']:,.2f}",
            ]
        )

        return "\n".join(reply)

    # Default: informational tax question using RAG assistant
    answer, _ = rag_answer(message)
    return answer


@app.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest) -> ChatResponse:
    session = get_session(request.session_id)
    message = (request.message or "").strip()

    # Track raw messages in profile for potential future analytics
    session.profile.setdefault("raw_messages", []).append(message)

    if session.stage == "greeting":
        reply = handle_greeting(session)
    elif session.stage == "collect_taxpayer_type":
        reply = handle_taxpayer_type(session, message)
    elif session.stage == "collect_income":
        reply = handle_income(session, message)
    elif session.stage == "collect_deductions":
        reply = handle_deductions(session, message)
    elif session.stage == "collect_expenses":
        reply = handle_expenses(session, message)
    elif session.stage in ("calculation_complete", "general_chat"):
        reply = handle_general_chat(session, message)
    else:
        # Fallback to safe greeting state
        session.stage = "greeting"
        reply = handle_greeting(session)

    # Maintain a short conversational history (not currently used by RAG pipeline,
    # but kept for future extension and debugging).
    session.history.append({"role": "user", "content": message})
    session.history.append({"role": "assistant", "content": reply})
    if len(session.history) > 20:
        session.history = session.history[-20:]

    return ChatResponse(reply=reply, profile=session.profile, stage=session.stage)

