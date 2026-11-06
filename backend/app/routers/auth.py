"""Authentication endpoints."""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import User, Concept, Attempt
from app.schemas.auth import UserRegister, UserLogin, UserResponse, Token, DevBypassRequest
from app.services.auth_service import verify_password, get_password_hash, create_access_token
from app.routers.deps import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _ensure_demo_user(db: Session, role: str) -> User:
    """Helper to locate or auto-seed demo user with curriculum and history."""
    email = "admin@retain.ai" if role.lower() == "admin" else "student@retain.ai"
    user = db.query(User).filter(User.email == email).first()

    # If user doesn't exist or if curriculum is empty, seed data
    concept_count = db.query(Concept).count()
    if not user or concept_count == 0:
        try:
            from scripts.seed_data import seed_database
            seed_database()
            user = db.query(User).filter(User.email == email).first()
        except Exception as e:
            print(f"Auto-seed exception: {e}")

    # Fallback create user if still not found
    if not user:
        is_admin = (role.lower() == "admin")
        name = "Research Admin" if is_admin else "Samanwita Paul"
        user = User(
            name=name,
            email=email,
            password_hash=get_password_hash("password123"),
            is_active=True,
            is_admin=is_admin,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    return user


@router.post("/dev-bypass", response_model=Token)
@router.get("/dev-bypass", response_model=Token)
def dev_bypass(
    role: Optional[str] = Query(None, description="'student' or 'admin'"),
    body: Optional[DevBypassRequest] = None,
    db: Session = Depends(get_db)
):
    """
    Developer bypass to instantly sign in as a demo student or research admin.
    Automatically populates sample curriculum and interaction history if not present.
    """
    target_role = (role or (body.role if body else None) or "student").lower()
    user = _ensure_demo_user(db, target_role)

    access_token = create_access_token({"sub": str(user.id), "email": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    """Register a new student account."""
    existing = db.query(User).filter(User.email == user_in.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )

    user = User(
        name=user_in.name.strip(),
        email=user_in.email.lower().strip(),
        password_hash=get_password_hash(user_in.password),
        is_active=True,
        is_admin=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    access_token = create_access_token({"sub": str(user.id), "email": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.post("/login", response_model=Token)
def login(user_in: UserLogin, db: Session = Depends(get_db)):
    """Authenticate student and issue JWT session token."""
    email_clean = user_in.email.lower().strip()
    user = db.query(User).filter(User.email == email_clean).first()
    
    # Check demo users and auto-seed if needed
    if not user and email_clean in ("student@retain.ai", "admin@retain.ai"):
        role = "admin" if "admin" in email_clean else "student"
        user = _ensure_demo_user(db, role)

    if not user or not verify_password(user_in.password, user.password_hash):
        # Allow convenient default demo passwords for developer testing
        is_demo_email = email_clean in ("student@retain.ai", "admin@retain.ai")
        is_demo_pass = user_in.password in ("student123", "admin123", "password123")
        if user and is_demo_email and is_demo_pass:
            pass  # Allow demo credentials
        else:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password.",
                headers={"WWW-Authenticate": "Bearer"},
            )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is deactivated."
        )

    access_token = create_access_token({"sub": str(user.id), "email": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    """Get the profile of currently signed-in user."""
    return current_user


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    """Sign out the student session."""
    return {"message": "Successfully logged out."}
