
from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy import and_, func, select, update
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from db_models import Alert, Camera, Inspection, Placement, Zone
from models import InspectionInput


router = APIRouter(
    prefix="/api/inspections",
    tags=["Inspections"]
)


# Get inspection history with pagination
# Lists inspections that match the filters.
@router.get("")
def get_inspections(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db)
):
    statement = (
        select(Inspection)
        .order_by(Inspection.inspection_id)
        .offset(offset)
        .limit(limit)
    )

    return db.scalars(statement).all()


# Create an inspection for the active placement
# Saves an inspection and creates an alert if needed.
@router.post("", status_code=201)
def create_inspection(
    inspection: InspectionInput,
    db: Session = Depends(get_db)
):
    try:
        zone = db.scalar(
            select(Zone)
            .where(Zone.zone_id == inspection.zone_id)
            .with_for_update()
        )

        if zone is None:
            raise HTTPException(404, "Zone not found")

        placement = db.scalar(
            select(Placement)
            .where(
                Placement.zone_id == zone.zone_id,
                Placement.status == "Active"
            )
        )

        if placement is None:
            raise HTTPException(
                status_code=409,
                detail="Zone has no active placement"
            )

        camera = db.get(Camera, inspection.camera_id)

        if camera is None:
            raise HTTPException(404, "Camera not found")

        if camera.shelf_id != zone.shelf_id:
            raise HTTPException(
                status_code=400,
                detail="Camera and zone belong to different shelves"
            )

        if camera.status != "Active":
            raise HTTPException(
                status_code=400,
                detail="Camera is not active"
            )

        new_inspection = Inspection(
            zone_id=zone.zone_id,
            placement_id=placement.placement_id,
            camera_id=camera.camera_id,
            product_id=placement.product_id,
            classification=inspection.classification,
            confidence_score=inspection.confidence_score
        )

        db.add(new_inspection)
        db.flush()

        alert_created = False

        if inspection.classification in ("Medium", "Bad"):

            # Look for a pending alert for the same placement.
            existing_alert = db.execute(
                select(Alert.alert_id, Alert.inspection_id, Inspection.classification)
                .join(
                    Inspection,
                    Alert.inspection_id == Inspection.inspection_id
                )
                .where(
                    Inspection.placement_id == placement.placement_id,
                    Alert.status == "Pending"
                )
                .limit(1)
            ).first()

            if existing_alert is None:
                db.add(
                    Alert(
                        inspection_id=new_inspection.inspection_id,
                        status="Pending"
                    )
                )
                alert_created = True
            elif existing_alert.classification == "Medium" and inspection.classification == "Bad":
                # Point the same alert to the worse inspection if it is still pending.
                db.execute(
                    update(Alert)
                    .where(
                        Alert.alert_id == existing_alert.alert_id,
                        Alert.inspection_id == existing_alert.inspection_id,
                        Alert.status == "Pending"
                    )
                    .values(inspection_id=new_inspection.inspection_id)
                )

        db.commit()
        db.refresh(new_inspection)

        return {
            "message": "Inspection saved successfully",
            "data": new_inspection,
            "alert_created": alert_created
        }

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Database error while saving inspection"
        ) from exc


# Get the latest inspection of the ACTIVE placement
# Gets the latest inspection for each zone.
@router.get("/latest")
def get_latest_inspections(
    db: Session = Depends(get_db)
):
    latest_id = (
        select(Inspection.inspection_id)
        .where(
            Inspection.placement_id == Placement.placement_id
        )
        .order_by(
            Inspection.inspected_at.desc(),
            Inspection.inspection_id.desc()
        )
        .limit(1)
        .correlate(Placement)
        .scalar_subquery()
    )

    has_pending_alert = (
        select(Alert.alert_id)
        .join(
            Inspection,
            Alert.inspection_id == Inspection.inspection_id
        )
        .where(
            Inspection.placement_id == Placement.placement_id,
            Alert.status == "Pending"
        )
        .correlate(Placement)
        .exists()
    )

    statement = (
        select(
            Zone,
            Placement,
            Inspection,
            has_pending_alert.label("pending_alert")
        )
        .outerjoin(
            Placement,
            and_(
                Placement.zone_id == Zone.zone_id,
                Placement.status == "Active"
            )
        )
        .outerjoin(
            Inspection,
            Inspection.inspection_id == latest_id
        )
        .order_by(
            Zone.shelf_id,
            Zone.row_number,
            Zone.column_number
        )
    )

    rows = db.execute(statement).all()

    return [
        {
            "zone_id": zone.zone_id,
            "zone_code": zone.zone_code,
            "shelf_id": zone.shelf_id,
            "placement_id": (
                placement.placement_id if placement else None
            ),
            "product_id": (
                placement.product_id if placement else None
            ),
            "placement_status": (
                "Active" if placement else "Unassigned"
            ),
            "classification": (
                item.classification if item else None
            ),
            "last_inspected_at": (
                item.inspected_at if item else None
            ),
            "pending_alert": bool(pending)
        }
        for zone, placement, item, pending in rows
    ]


# Get full inspection history for a zone
# Gets the inspection history for one zone.
@router.get("/zone/{zone_id}")
def get_inspections_by_zone(
    zone_id: int = Path(gt=0),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db)
):
    zone = db.get(Zone, zone_id)

    if zone is None:
        raise HTTPException(404, "Zone not found")

    total = db.scalar(
        select(func.count())
        .select_from(Inspection)
        .where(Inspection.zone_id == zone_id)
    )

    history = db.scalars(
        select(Inspection)
        .where(Inspection.zone_id == zone_id)
        .order_by(
            Inspection.inspected_at.desc(),
            Inspection.inspection_id.desc()
        )
        .offset(offset)
        .limit(limit)
    ).all()

    return {
        "zone_id": zone_id,
        "zone_code": zone.zone_code,
        "total_inspections": total,
        "inspections": history
    }
