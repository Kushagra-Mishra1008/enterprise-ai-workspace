from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.database import get_db, User
from app.services.rag_service import get_answer
from app.services.query_rewrite_graph import get_answer_with_rewrite
from app.services.document_service import (
    get_document_by_filename,
    save_chat_message,
    get_chat_history,
    clear_chat_history,
)
from app.auth import get_current_user

router = APIRouter(prefix="/chat", tags=["chat"])

class ChatRequest(BaseModel):
    filename: str
    question: str
    use_query_rewrite: bool = False

@router.post("/ask")
async def ask_question(
    request: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        if request.use_query_rewrite:
            result = get_answer_with_rewrite(
                filename=request.filename,
                question=request.question,
                user_id=current_user.id,
            )
        else:
            result = get_answer(
                filename=request.filename,
                question=request.question,
                user_id=current_user.id,
            )

        doc = get_document_by_filename(db=db, filename=request.filename, user_id=current_user.id)
        if doc:
            source_pages = [p for p in result.get("source_pages", []) if p != "?"]
            citation = f"Page {', '.join(str(p) for p in source_pages)}" if source_pages else None

            save_chat_message(db=db, document_id=doc.id, role="user", content=request.question)
            save_chat_message(
                db=db,
                document_id=doc.id,
                role="assistant",
                content=result["answer"],
                citation=citation,
                rewritten_query=result.get("rewritten_query"),
            )

        return result
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{filename}/history")
def get_history(
    filename: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = get_document_by_filename(db=db, filename=filename, user_id=current_user.id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    return {"messages": get_chat_history(db=db, document_id=doc.id)}

@router.delete("/{filename}/history")
def delete_history(
    filename: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = get_document_by_filename(db=db, filename=filename, user_id=current_user.id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    clear_chat_history(db=db, document_id=doc.id)
    return {"status": "cleared"}