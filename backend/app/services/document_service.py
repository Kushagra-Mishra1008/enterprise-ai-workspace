import os
from datetime import datetime
from sqlalchemy.orm import Session
from app.database import Document

def register_document(db: Session, filename: str, size_bytes: int) -> dict:
    # Check if already registered
    existing = db.query(Document).filter(Document.filename == filename).first()
    if existing:
        return _to_dict(existing)

    doc = Document(
        filename=filename,
        uploaded_at=datetime.utcnow(),
        size_bytes=size_bytes,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return _to_dict(doc)

def list_documents(db: Session) -> list:
    docs = db.query(Document).all()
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
    }