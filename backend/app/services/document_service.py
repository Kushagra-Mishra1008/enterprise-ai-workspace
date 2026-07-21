import os
from datetime import datetime
from sqlalchemy.orm import Session
from app.database import Document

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

def delete_document(db: Session, filename: str) -> bool:
    doc = db.query(Document).filter(Document.filename == filename).first()
    if not doc:
        return False
    db.delete(doc)
    db.commit()
    return True

def _to_dict(doc: Document) -> dict:
    return {
        "id": doc.id,
        "filename": doc.filename,
        "uploaded_at": doc.uploaded_at.isoformat() if doc.uploaded_at else None,
        "size_bytes": doc.size_bytes,
        "user_id": doc.user_id,
    }