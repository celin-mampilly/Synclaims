from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum
from sqlalchemy.sql import func
import enum
from app.core.database import Base

class DocumentType(str, enum.Enum):
    fir = "fir"
    medical_bills = "medical_bills"
    hospital_records = "hospital_records"
    injury_photos = "injury_photos"
    rc_book = "rc_book"
    driving_licence = "driving_licence"
    insurance_policy = "insurance_policy"
    vakalathnama = "vakalathnama"
    return_statement = "return_statement"
    investigation_report = "investigation_report"
    other = "other"

class Document(Base):
    __tablename__ = "documents"
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    document_type = Column(Enum(DocumentType), nullable=False)
    file_name = Column(String, nullable=False)
    s3_key = Column(String, nullable=False)
    s3_url = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())