from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.document import Document
from app.models.user import User
import boto3, uuid
from app.core.config import settings

router = APIRouter(prefix="/documents", tags=["documents"])

def get_s3():
    return boto3.client(
        "s3",
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.AWS_REGION,
    )

@router.post("/upload/{case_id}")
async def upload_document(
    case_id: int,
    document_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    s3_key = f"cases/{case_id}/{uuid.uuid4()}_{file.filename}"
    try:
        s3 = get_s3()
        s3.upload_fileobj(file.file, settings.AWS_BUCKET_NAME, s3_key)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

    doc = Document(
        case_id=case_id,
        uploaded_by=user.id,
        document_type=document_type,
        file_name=file.filename,
        s3_key=s3_key,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return {"id": doc.id, "file_name": doc.file_name, "document_type": doc.document_type}

@router.get("/case/{case_id}")
def get_case_documents(case_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    docs = db.query(Document).filter(Document.case_id == case_id).all()
    return docs

@router.get("/{doc_id}/url")
def get_download_url(doc_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    s3 = get_s3()
    url = s3.generate_presigned_url("get_object", Params={"Bucket": settings.AWS_BUCKET_NAME, "Key": doc.s3_key}, ExpiresIn=3600)
    return {"url": url}