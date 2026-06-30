import os
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.document_service import register_document, list_documents

router = APIRouter(prefix="/documents", tags=["documents"])

UPLOAD_DIR = "data"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/upload")
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    save_path = os.path.join(UPLOAD_DIR, file.filename)

    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    size = os.path.getsize(save_path)
    doc = register_document(db=db, filename=file.filename, size_bytes=size)

    return {
        "status": "uploaded",
        "document": doc,
    }

@router.get("/list")
def get_documents(db: Session = Depends(get_db)):
    return {"documents": list_documents(db=db)}