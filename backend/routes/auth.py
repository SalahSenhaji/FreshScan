import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from pwdlib import PasswordHash
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from db_models.user import UserAccount


router = APIRouter(prefix="/api/auth", tags=["Authentication"])

password_hasher = PasswordHash.recommended()


class LoginRequest(BaseModel):
    employee_id: int
    password: str


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):

    # Find employee in PostgreSQL
    user = db.scalar(
        select(UserAccount).where(
            UserAccount.user_id == data.employee_id
        )
    )

    # Check that the employee exists and is active
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials"
        )

    # Verify password against the stored hash
    if not password_hasher.verify(data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid credentials"
        )

    # JWT secret must be configured in the environment
    secret_key = os.getenv("JWT_SECRET_KEY")

    if not secret_key:
        raise HTTPException(
            status_code=503,
            detail="Authentication is not configured"
        )

    # Generate a token valid for 60 minutes
    token = jwt.encode(
        {
            "sub": str(user.user_id),
            "exp": datetime.now(timezone.utc) + timedelta(minutes=60)
        },
        secret_key,
        algorithm="HS256"
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "user_id": user.user_id,
            "full_name": user.full_name,
            "role": user.role
        }
    }