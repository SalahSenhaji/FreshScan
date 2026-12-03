
from datetime import datetime, timezone
from typing import Literal
from db_models.product import Product
from routes.auth import get_current_user
from db_models.user import UserAccount
from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from db_models import Alert, Inspection, Zone


router = APIRouter(
    prefix="/api/alerts",
    tags=["Alerts"]
)


# Get alerts from PostgreSQL
# Lists the alerts that match the filters.
@router.get("")
def get_alerts(
    status: Literal["Pending", "Resolved"] | None = None,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    statement = (
        select(
            Alert,
            Inspection.zone_id,
            Zone.zone_code,
            Inspection.classification,
            Product.name
        )
        .join(
            Inspection,
            Alert.inspection_id == Inspection.inspection_id
        )
        .join(
            Zone,
            Inspection.zone_id == Zone.zone_id
        )
        .join(
            Product,
            Inspection.product_id == Product.product_id
        )
        .order_by(
            Alert.created_at.desc(),
            Alert.alert_id.desc()
        )
    )

    if status is not None:
        statement = statement.where(Alert.status == status)

    rows = db.execute(
        statement.offset(offset).limit(limit)
    ).all()

    return [
        {
            "alert_id": alert.alert_id,
            "inspection_id": alert.inspection_id,
            "zone_id": zone_id,
            "zone_code": zone_code,
            "classification": classification,
            "product_name": product_name,
            "status": alert.status,
            "created_at": alert.created_at,
            "resolved_at": alert.resolved_at,
            "resolved_by_user_id": alert.resolved_by_user_id
        }
        for alert, zone_id, zone_code, classification, product_name in rows
    ]


# Resolve an alert in PostgreSQL
# Marks an alert as resolved by the signed-in user.
@router.patch("/{alert_id}/resolve")
def resolve_alert(
    alert_id: int = Path(gt=0),
    db: Session = Depends(get_db),
    current_user: UserAccount = Depends(get_current_user),
):
    try:
        # Lock the selected alert
        alert = db.scalar(
            select(Alert)
            .where(Alert.alert_id == alert_id)
            .with_for_update()
        )

        if alert is None:
            raise HTTPException(
                status_code=404,
                detail="Alert not found"
            )

        if alert.status == "Resolved":
            raise HTTPException(
                status_code=400,
                detail="Alert is already resolved"
            )

        alert.status = "Resolved"
        alert.resolved_at = datetime.now(timezone.utc)
        alert.resolved_by_user_id = current_user.user_id

        db.commit()
        db.refresh(alert)

        return {
            "message": "Alert resolved successfully",
            "data": alert
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while resolving alert"
        ) from exc
