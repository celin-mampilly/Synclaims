from langgraph.graph import StateGraph, END
from typing import TypedDict, List, Optional
from app.ai.agents.document_extractor import extract_documents
from app.ai.agents.cross_checker import cross_check
from app.ai.agents.risk_scorer import score_risk
from app.ai.agents.action_agent import decide_action

class FraudState(TypedDict):
    case_id: int
    documents: List[dict]
    extracted_facts: Optional[dict]
    contradictions: Optional[List[str]]
    risk_level: Optional[str]
    risk_explanation: Optional[str]
    recommended_action: Optional[str]

def build_fraud_graph():
    graph = StateGraph(FraudState)
    graph.add_node("extract", extract_documents)
    graph.add_node("cross_check", cross_check)
    graph.add_node("score_risk", score_risk)
    graph.add_node("action", decide_action)
    graph.set_entry_point("extract")
    graph.add_edge("extract", "cross_check")
    graph.add_edge("cross_check", "score_risk")
    graph.add_edge("score_risk", "action")
    graph.add_edge("action", END)
    return graph.compile()

fraud_graph = build_fraud_graph()