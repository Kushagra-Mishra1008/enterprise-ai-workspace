import os
from sqlalchemy import create_engine, Column, Integer, String, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    raise ValueError("DATABASE_URL not set in .env file")

CA_CERT_PATH = os.path.join(os.path.dirname(__file__), "..", "ca.pem")

engine = create_engine(
    DATABASE_URL,
    connect_args={
        "ssl": {
            "ca": CA_CERT_PATH,
        }
    },
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Document table
class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (
        UniqueConstraint("user_id", "filename", name="uq_user_filename"),
    )

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    size_bytes = Column(Integer)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)

# User table
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

# Generated content table — caches the last summary/translation/SOP per document
class GeneratedContent(Base):
    __tablename__ = "generated_content"
    __table_args__ = (
        UniqueConstraint("document_id", "mode", "target_language", name="uq_doc_mode_lang"),
    )

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id"), nullable=False)
    mode = Column(String(20), nullable=False)  # "summarize" | "translate" | "sop"
    target_language = Column(String(50), nullable=True)  # only used for translate
    content = Column(Text, nullable=False)
    generated_at = Column(DateTime, default=datetime.utcnow)

# Login activity log — records every login attempt, successful or not
class LoginLog(Base):
    __tablename__ = "login_logs"

    id = Column(Integer, primary_key=True, index=True)
    email_attempted = Column(String(255), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # null if email didn't match any user
    success = Column(Integer, nullable=False)  # 1 = success, 0 = failure
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    attempted_at = Column(DateTime, default=datetime.utcnow)

# Chat message history — every question and answer, tied to a document, so
# conversations survive page refreshes and switching between documents
class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id"), nullable=False)
    role = Column(String(20), nullable=False)  # "user" | "assistant"
    content = Column(Text, nullable=False)
    citation = Column(String(255), nullable=True)  # e.g. "Page 1, 11, 15"
    rewritten_query = Column(Text, nullable=True)  # only set on assistant messages when query rewrite was used
    created_at = Column(DateTime, default=datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()