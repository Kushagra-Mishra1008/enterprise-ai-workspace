from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from app.services.rag_service import get_answer
from app.auth import get_current_user
from app.database import User

router = APIRouter(prefix="/chat", tags=["chat"])

class ChatRequest(BaseModel):
    filename: str
    question: str

@router.post("/ask")
async def ask_question(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    try:
        result = get_answer(
            filename=request.filename,
            question=request.question,
            user_id=current_user.id,
        )
        return result
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))