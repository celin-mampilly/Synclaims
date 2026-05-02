from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey, Enum, JSON
from sqlalchemy.sql import func
import enum
from app.core.database import Base

class FraudReport(Base):
    __tablename__ = "fraud_reports"
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    extracted_facts = Column(JSON, nullable=True)
    contradictions = Column(JSON, nullable=True)
    risk_score = Column(Text, nullable=True)
    risk_explanation = Column(Text, nullable=True)
    recommended_action = Column(Text, nullable=True)
    raw_output = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())