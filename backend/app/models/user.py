from sqlalchemy import Column, Integer, String, DateTime, Enum
from sqlalchemy.sql import func
import enum
from app.core.database import Base

class UserRole(str, enum.Enum):
    claimant_advocate = "claimant_advocate"
    respondent_advocate = "respondent_advocate"
    insurer = "insurer"
    insurer_advocate = "insurer_advocate"
    investigator = "investigator"

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(Enum(UserRole), nullable=False)
    organization = Column(String, nullable=True)
    bar_number = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())