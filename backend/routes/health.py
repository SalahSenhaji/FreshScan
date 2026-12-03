
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from database import get_db

router = APIRouter(
    prefix="/api/health",
    tags=["Health"]
)


# Checks that the database responds.
@router.get("/database")
def check_database(db: Session = Depends(get_db)):
    try:
        result = db.execute(
            text("SELECT COUNT(*) FROM inspection")
        )

        total = result.scalar_one()

        return {
            "database": "connected",
            "inspection_count": total
        }

    except SQLAlchemyError as exc:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed"
        ) from exc
