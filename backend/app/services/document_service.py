import os
from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.database import Document, GeneratedContent

UPLOAD_DIR = "data"

def register_document(db: Session, filename: str, size_bytes: int, user_id: int) -> dict:
    existing = db.query(Document).filter(
        Document.filename == filename,
        Document.user_id == user_id,
    ).first()
    if existing:
        return _to_dict(existing)

    doc = Document(
        filename=filename,
        uploaded_at=datetime.utcnow(),
        size_bytes=size_bytes,
        user_id=user_id,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return _to_dict(doc)

def list_documents(db: Session, user_id: int) -> list:
    docs = db.query(Document).filter(Document.user_id == user_id).all()
    return [_to_dict(d) for d in docs]

def delete_document(db: Session, filename: str, user_id: int) -> bool:
    doc = db.query(Document).filter(
        Document.filename == filename,
        Document.user_id == user_id,
    ).first()
    if not doc:
        return False

    file_path = os.path.join(UPLOAD_DIR, str(user_id), filename)
    if os.path.exists(file_path):
        os.remove(file_path)

    db.delete(doc)
    db.commit()
    return True

def get_document_by_filename(db: Session, filename: str, user_id: int) -> Document | None:
    return db.query(Document).filter(
        Document.filename == filename,
        Document.user_id == user_id,
    ).first()

def get_cached_generated_content(db: Session, document_id: int, mode: str, target_language: str = None) -> dict | None:
    row = db.query(GeneratedContent).filter(
        GeneratedContent.document_id == document_id,
        GeneratedContent.mode == mode,
        GeneratedContent.target_language == target_language,
    ).first()
    if not row:
        return None
    return {
        "mode": row.mode,
        "target_language": row.target_language,
        "result": row.content,
        "generated_at": row.generated_at.isoformat() if row.generated_at else None,
    }

def save_generated_content(db: Session, document_id: int, mode: str, content: str, target_language: str = None) -> None:
    existing = db.query(GeneratedContent).filter(
        GeneratedContent.document_id == document_id,
        GeneratedContent.mode == mode,
        GeneratedContent.target_language == target_language,
    ).first()

    if existing:
        existing.content = content
        existing.generated_at = datetime.utcnow()
        db.commit()
        return

    new_row = GeneratedContent(
        document_id=document_id,
        mode=mode,
        target_language=target_language,
        content=content,
    )
    db.add(new_row)
    try:
        db.commit()
    except IntegrityError:
        # Another request beat us to it between our check and our insert.
        # Roll back this failed insert and update the row it created instead.
        db.rollback()
        existing = db.query(GeneratedContent).filter(
            GeneratedContent.document_id == document_id,
            GeneratedContent.mode == mode,
            GeneratedContent.target_language == target_language,
        ).first()
        if existing:
            existing.content = content
            existing.generated_at = datetime.utcnow()
            db.commit()

def _to_dict(doc: Document) -> dict:
    return {
        "id": doc.id,
        "filename": doc.filename,
        "uploaded_at": doc.uploaded_at.isoformat() if doc.uploaded_at else None,
        "size_bytes": doc.size_bytes,
        "user_id": doc.user_id,
    }