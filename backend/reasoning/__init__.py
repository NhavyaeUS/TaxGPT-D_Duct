from backend.reasoning.tax_rules_engine import get_relevant_rules, answer_with_rules
from backend.reasoning.deduction_finder import find_potential_deductions, get_deduction_advice
from backend.reasoning.tax_planner import simulate_elss_investment, future_tax_liability
from backend.reasoning.compliance_checker import get_compliance_checklist, get_upcoming_deadlines, compliance_status

__all__ = [
    "get_relevant_rules",
    "answer_with_rules",
    "find_potential_deductions",
    "get_deduction_advice",
    "simulate_elss_investment",
    "future_tax_liability",
    "get_compliance_checklist",
    "get_upcoming_deadlines",
    "compliance_status",
]
