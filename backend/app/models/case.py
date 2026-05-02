from sqlalchemy import Column, Integer, String, Float, DateTime, Enum, ForeignKey, Text
from sqlalchemy.sql import func
import enum
from app.core.database import Base

class CaseStatus(str, enum.Enum):
    filed = "filed"
    under_investigation = "under_investigation"
    hearing_scheduled = "hearing_scheduled"
    settled = "settled"
    rejected = "rejected"

class FraudRisk(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    pending = "pending"

class Case(Base):
    __tablename__ = "cases"
    id = Column(Integer, primary_key=True, index=True)
    mact_case_number = Column(String, unique=True, nullable=True)
    accident_date = Column(DateTime, nullable=False)
    accident_location = Column(String, nullable=False)
    claimed_amount = Column(Float, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(Enum(CaseStatus), default=CaseStatus.filed)
    fraud_risk = Column(Enum(FraudRisk), default=FraudRisk.pending)
    claimant_advocate_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    respondent_advocate_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    insurer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    insurer_advocate_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    investigator_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    next_hearing_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())