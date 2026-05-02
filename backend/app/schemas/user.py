from pydantic import BaseModel, EmailStr
from enum import Enum

class UserRole(str, Enum):
    claimant_advocate = "claimant_advocate"
    respondent_advocate = "respondent_advocate"
    insurer = "insurer"
    insurer_advocate = "insurer_advocate"
    investigator = "investigator"

class RegisterRequest(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    role: UserRole
    organization: str | None = None
    bar_number: str | None = None

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    organization: str | None = None
    class Config:
        from_attributes = True

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut