from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class CaseCreate(BaseModel):
    accident_date: datetime
    accident_location: str
    claimed_amount: float
    description: Optional[str] = None

class CaseOut(BaseModel):
    id: int
    mact_case_number: Optional[str]
    accident_date: datetime
    accident_location: str
    claimed_amount: float
    status: str
    fraud_risk: str
    next_hearing_date: Optional[datetime]
    created_at: datetime
    class Config:
        from_attributes = True

class AssignCaseRequest(BaseModel):
    insurer_advocate_id: Optional[int] = None
    investigator_id: Optional[int] = None

class StatusUpdate(BaseModel):
    status: str