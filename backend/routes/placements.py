
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Path
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from db_models import Alert, Inspection, Placement, Product, Zone


router = APIRouter(
    prefix="/api/zones",
    tags=["Placements"]
)


class PlacementInput(BaseModel):
    product_id: int = Field(gt=0)


class ReplacementInput(PlacementInput):
    expected_placement_id: int = Field(gt=0)


# Get placement history for a zone
# Lists the placements for a zone.
@router.get("/{zone_id}/placements")
def get_placements(
    zone_id: int = Path(gt=0),
    db: Session = Depends(get_db)
):
    if db.get(Zone, zone_id) is None:
        raise HTTPException(
            status_code=404,
            detail="Zone not found"
        )

    return db.scalars(
        select(Placement)
        .where(Placement.zone_id == zone_id)
        .order_by(
            Placement.placed_at.desc(),
            Placement.placement_id.desc()
        )
    ).all()


# Register the first placement in a zone
# Puts a product in an empty zone.
@router.post("/{zone_id}/placements", status_code=201)
def create_placement(
    data: PlacementInput,
    zone_id: int = Path(gt=0),
    db: Session = Depends(get_db)
):
    try:
        zone = db.scalar(
            select(Zone)
            .where(Zone.zone_id == zone_id)
            .with_for_update()
        )

        if zone is None:
            raise HTTPException(404, "Zone not found")

        if db.get(Product, data.product_id) is None:
            raise HTTPException(404, "Product not found")

        active = db.scalar(
            select(Placement)
            .where(
                Placement.zone_id == zone_id,
                Placement.status == "Active"
            )
        )

        if active is not None:
            raise HTTPException(
                status_code=409,
                detail="Zone already has an active placement"
            )

        new_placement = Placement(
            zone_id=zone_id,
            product_id=data.product_id,
            status="Active"
        )

        db.add(new_placement)

        # Keep the zone's current product synchronized
        zone.product_id = data.product_id

        db.commit()
        db.refresh(new_placement)

        return new_placement

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while creating placement"
        ) from exc


# Close an old placement and start a new one
# Closes the old placement and starts a new one.
@router.post("/{zone_id}/replace", status_code=201)
def replace_placement(
    data: ReplacementInput,
    zone_id: int = Path(gt=0),
    db: Session = Depends(get_db)
):
    try:
        zone = db.scalar(
            select(Zone)
            .where(Zone.zone_id == zone_id)
            .with_for_update()
        )

        if zone is None:
            raise HTTPException(404, "Zone not found")

        if db.get(Product, data.product_id) is None:
            raise HTTPException(404, "Product not found")

        active = db.scalar(
            select(Placement)
            .where(
                Placement.zone_id == zone_id,
                Placement.status == "Active"
            )
        )

        if active is None:
            raise HTTPException(
                status_code=404,
                detail="No active placement found"
            )

        # Prevent accidentally repeating a replacement
        if active.placement_id != data.expected_placement_id:
            raise HTTPException(
                status_code=409,
                detail="The active placement has changed"
            )

        # Require pending alerts to be reviewed first
        pending_alert = db.scalar(
            select(Alert.alert_id)
            .join(
                Inspection,
                Alert.inspection_id == Inspection.inspection_id
            )
            .where(
                Inspection.placement_id == active.placement_id,
                Alert.status == "Pending"
            )
            .limit(1)
        )

        if pending_alert is not None:
            raise HTTPException(
                status_code=409,
                detail="Resolve pending alerts before replacement"
            )

        now = datetime.now(timezone.utc)

        # Close the previous placement
        active.status = "Closed"
        active.removed_at = now

        # Update the database before inserting a new Active row
        db.flush()

        new_placement = Placement(
            zone_id=zone_id,
            product_id=data.product_id,
            placed_at=now,
            status="Active"
        )

        db.add(new_placement)
        zone.product_id = data.product_id

        db.commit()
        db.refresh(new_placement)

        return {
            "message": "Fruit replaced successfully",
            "previous_placement_id": active.placement_id,
            "new_placement": new_placement
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while replacing fruit"
        ) from exc
