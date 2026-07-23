import os
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db, User
from app.services.document_service import (
    register_document,
    list_documents,
    delete_document,
    get_document_by_filename,
    get_cached_generated_content,
    save_generated_content,
)
from app.services.rag_service import generate_document_output
from app.auth import get_current_user

router = APIRouter(prefix="/documents", tags=["documents"])

UPLOAD_DIR = "data"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class GenerateRequest(BaseModel):
    mode: str
    target_language: str | None = None

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    user_dir = os.path.join(UPLOAD_DIR, str(current_user.id))
    os.makedirs(user_dir, exist_ok=True)

    save_path = os.path.join(user_dir, file.filename)

    with open(save_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    size = os.path.getsize(save_path)
    doc = register_document(db=db, filename=file.filename, size_bytes=size, user_id=current_user.id)

    return {
        "status": "uploaded",
        "document": doc,
    }

@router.get("/list")
def get_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return {"documents": list_documents(db=db, user_id=current_user.id)}

@router.delete("/{filename}")
def remove_document(
    filename: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    deleted = delete_document(db=db, filename=filename, user_id=current_user.id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"status": "deleted", "filename": filename}

@router.get("/{filename}/file")
def get_document_file(
    filename: str,
    current_user: User = Depends(get_current_user),
):
    file_path = os.path.join(UPLOAD_DIR, str(current_user.id), filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(file_path, media_type="application/pdf", filename=filename)

@router.post("/{filename}/generate")
def generate(
    filename: str,
    request: GenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        result = generate_document_output(
            filename=filename,
            user_id=current_user.id,
            mode=request.mode,
            target_language=request.target_language,
        )

        doc = get_document_by_filename(db=db, filename=filename, user_id=current_user.id)
        if doc:
            save_generated_content(
                db=db,
                document_id=doc.id,
                mode=request.mode,
                content=result["result"],
                target_language=request.target_language,
            )

        return result
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{filename}/generated")
def get_generated(
    filename: str,
    mode: str,
    target_language: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = get_document_by_filename(db=db, filename=filename, user_id=current_user.id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    cached = get_cached_generated_content(
        db=db, document_id=doc.id, mode=mode, target_language=target_language,
    )
    if not cached:
        raise HTTPException(status_code=404, detail="No cached result yet.")

    return cached