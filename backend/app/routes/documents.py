import os
import io
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db, User
from app.services.document_service import (
    register_document,
    list_documents,
    delete_document,
    rename_document,
    get_document_by_filename,
    get_cached_generated_content,
    save_generated_content,
)
from app.services.rag_service import generate_document_output
from app.services.workflow_graph import run_summarize_translate_sop
from app.services.storage_service import upload_file, get_file_bytes, file_exists
from app.auth import get_current_user

router = APIRouter(prefix="/documents", tags=["documents"])

class GenerateRequest(BaseModel):
    mode: str
    target_language: str | None = None

class RenameRequest(BaseModel):
    new_filename: str

class WorkflowRequest(BaseModel):
    target_language: str

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    # Read the file into memory once so we can both measure its size
    # and upload it, without needing to touch local disk at all
    file_bytes = await file.read()
    size = len(file_bytes)

    upload_file(current_user.id, file.filename, io.BytesIO(file_bytes))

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

@router.patch("/{filename}/rename")
def rename_document_route(
    filename: str,
    request: RenameRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not request.new_filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Filename must end with .pdf")

    result = rename_document(
        db=db,
        old_filename=filename,
        new_filename=request.new_filename,
        user_id=current_user.id,
    )

    if result["status"] == "not_found":
        raise HTTPException(status_code=404, detail="Document not found.")
    if result["status"] == "conflict":
        raise HTTPException(status_code=409, detail="A document with that name already exists.")

    return {"status": "renamed", "document": result["document"]}

@router.get("/{filename}/file")
def get_document_file(
    filename: str,
    current_user: User = Depends(get_current_user),
):
    if not file_exists(current_user.id, filename):
        raise HTTPException(status_code=404, detail="File not found.")

    file_bytes = get_file_bytes(current_user.id, filename)
    return Response(content=file_bytes, media_type="application/pdf")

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

@router.post("/{filename}/workflow")
def run_workflow(
    filename: str,
    request: WorkflowRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        result = run_summarize_translate_sop(
            filename=filename,
            user_id=current_user.id,
            target_language=request.target_language,
        )
        return result
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))