from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.case import Case
from app.models.user import User
from app.schemas.case import CaseCreate, CaseOut, AssignCaseRequest, StatusUpdate
from typing import List
import random, string

router = APIRouter(prefix="/cases", tags=["cases"])

def generate_mact_number():
    year = __import__('datetime').datetime.now().year
    rand = ''.join(random.choices(string.digits, k=5))
    return f"MACT/SC/{year}/{rand}"

@router.post("/", response_model=CaseOut)
def create_case(payload: CaseCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    case = Case(
        mact_case_number=generate_mact_number(),
        claimant_advocate_id=user.id,
        **payload.dict()
    )
    db.add(case)
    db.commit()
    db.refresh(case)
    return case

@router.get("/", response_model=List[CaseOut])
def get_my_cases(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    role = user.role
    if role == "claimant_advocate":
        return db.query(Case).filter(Case.claimant_advocate_id == user.id).all()
    elif role == "respondent_advocate":
        return db.query(Case).filter(Case.respondent_advocate_id == user.id).all()
    elif role == "insurer":
        return db.query(Case).filter(Case.insurer_id == user.id).all()
    elif role == "insurer_advocate":
        return db.query(Case).filter(Case.insurer_advocate_id == user.id).all()
    elif role == "investigator":
        return db.query(Case).filter(Case.investigator_id == user.id).all()
    return []

@router.get("/{case_id}", response_model=CaseOut)
def get_case(case_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    return case

@router.post("/{case_id}/assign")
def assign_case(case_id: int, payload: AssignCaseRequest, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if payload.insurer_advocate_id:
        case.insurer_advocate_id = payload.insurer_advocate_id
    if payload.investigator_id:
        case.investigator_id = payload.investigator_id
    db.commit()
    return {"message": "Case assigned successfully"}

@router.patch("/{case_id}/status")
def update_status(case_id: int, payload: StatusUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    case = db.query(Case).filter(Case.id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    case.status = payload.status
    db.commit()
    return {"message": "Status updated"}