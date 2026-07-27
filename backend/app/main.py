from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.documents import router as documents_router
from app.routes.chat import router as chat_router
from app.database import init_db
from app.routes.auth import router as auth_router

app = FastAPI(
    title="Enterprise AI Workspace",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:5175",
        "https://enterprise-ai-workspace.netlify.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()

app.include_router(documents_router)
app.include_router(chat_router)
app.include_router(auth_router)

@app.get("/")
def root():
    return {"status": "ok", "message": "Enterprise AI Workspace API is running"}

@app.get("/health")
def health():
    return {"status": "healthy"}