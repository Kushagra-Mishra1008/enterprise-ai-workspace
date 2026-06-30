from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.rag_service import get_answer

router = APIRouter(prefix="/chat", tags=["chat"])

class ChatRequest(BaseModel):
    filename: str
    question: str

@router.post("/ask")
async def ask_question(request: ChatRequest):
    try:
        result = get_answer(
            filename=request.filename,
            question=request.question,
        )
        return result
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))