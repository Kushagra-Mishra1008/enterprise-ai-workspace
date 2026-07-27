from datetime import datetime
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from app.database import Document, GeneratedContent, ChatMessage
from app.services.rag_service import chroma_client
from app.services.storage_service import delete_file, rename_file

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

    db.query(GeneratedContent).filter(
        GeneratedContent.document_id == doc.id
    ).delete()
    db.query(ChatMessage).filter(
        ChatMessage.document_id == doc.id
    ).delete()

    delete_file(user_id, filename)

    db.delete(doc)
    db.commit()
    return True

def rename_document(db: Session, old_filename: str, new_filename: str, user_id: int) -> dict:
    """
    Returns a dict like {"status": "ok", "document": {...}} on success,
    {"status": "not_found"} if the original doc doesn't exist for this user,
    or {"status": "conflict"} if the user already has a doc with the new name.
    """
    doc = db.query(Document).filter(
        Document.filename == old_filename,
        Document.user_id == user_id,
    ).first()
    if not doc:
        return {"status": "not_found"}

    if old_filename == new_filename:
        return {"status": "ok", "document": _to_dict(doc)}

    conflict = db.query(Document).filter(
        Document.filename == new_filename,
        Document.user_id == user_id,
    ).first()
    if conflict:
        return {"status": "conflict"}

    rename_file(user_id, old_filename, new_filename)

    old_collection_name = f"user_{user_id}_doc_{old_filename.replace('.', '_')}"
    new_collection_name = f"user_{user_id}_doc_{new_filename.replace('.', '_')}"
    try:
        collection = chroma_client.get_collection(name=old_collection_name)
        collection.modify(name=new_collection_name)
    except Exception:
        pass

    doc.filename = new_filename
    db.commit()
    db.refresh(doc)
    return {"status": "ok", "document": _to_dict(doc)}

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

def save_chat_message(
    db: Session,
    document_id: int,
    role: str,
    content: str,
    citation: str = None,
    rewritten_query: str = None,
) -> None:
    message = ChatMessage(
        document_id=document_id,
        role=role,
        content=content,
        citation=citation,
        rewritten_query=rewritten_query,
    )
    db.add(message)
    db.commit()

def get_chat_history(db: Session, document_id: int) -> list:
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.document_id == document_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "citation": m.citation,
            "rewritten_query": m.rewritten_query,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in messages
    ]

def clear_chat_history(db: Session, document_id: int) -> None:
    db.query(ChatMessage).filter(
        ChatMessage.document_id == document_id
    ).delete()
    db.commit()

def _to_dict(doc: Document) -> dict:
    return {
        "id": doc.id,
        "filename": doc.filename,
        "uploaded_at": doc.uploaded_at.isoformat() if doc.uploaded_at else None,
        "size_bytes": doc.size_bytes,
        "user_id": doc.user_id,
    }