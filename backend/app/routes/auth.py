from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from app.database import get_db, User, LoginLog
from app.schemas import UserCreate, UserLogin, UserOut
from app.security import hash_password, verify_password
from app.auth import create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

def _log_login_attempt(db: Session, email_attempted: str, success: bool, request: Request, user_id: int = None):
    ip_address = request.client.host if request.client else None
    user_agent = request.headers.get("user-agent")

    log = LoginLog(
        email_attempted=email_attempted,
        user_id=user_id,
        success=1 if success else 0,
        ip_address=ip_address,
        user_agent=user_agent,
    )
    db.add(log)
    db.commit()

@router.post("/register", response_model=UserOut)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered.")

    user = User(
        email=user_in.email,
        hashed_password=hash_password(user_in.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

@router.post("/login")
def login(credentials: UserLogin, request: Request, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()

    if not user or not verify_password(credentials.password, user.hashed_password):
        _log_login_attempt(
            db=db,
            email_attempted=credentials.email,
            success=False,
            request=request,
            user_id=user.id if user else None,
        )
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    _log_login_attempt(
        db=db,
        email_attempted=credentials.email,
        success=True,
        request=request,
        user_id=user.id,
    )

    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}

@router.get("/activity")
def get_login_activity(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    logs = (
        db.query(LoginLog)
        .filter(LoginLog.user_id == current_user.id)
        .order_by(LoginLog.attempted_at.desc())
        .limit(50)
        .all()
    )

    return {
        "activity": [
            {
                "id": log.id,
                "success": bool(log.success),
                "ip_address": log.ip_address,
                "user_agent": log.user_agent,
                "attempted_at": log.attempted_at.isoformat() if log.attempted_at else None,
            }
            for log in logs
        ]
    }