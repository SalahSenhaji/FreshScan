
from fastapi import APIRouter, Depends, HTTPException, Path, Query
from sqlalchemy import and_, func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import get_db
from db_models import Alert, Camera, Inspection, Placement, Zone
from models import InspectionInput
from storage import get_image_url


router = APIRouter(
    prefix="/api/inspections",
    tags=["Inspections"]
)


# Get inspection history with pagination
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

    inspections = db.scalars(statement).all()
    result = []
    for item in inspections:
        result.append({
            "inspection_id": item.inspection_id,
            "zone_id": item.zone_id,
            "camera_id": item.camera_id,
            "product_id": item.product_id,
            "placement_id": item.placement_id,
            "classification": item.classification,
            "confidence_score": item.confidence_score,
            "image_path": item.image_path,
            "image_url": get_image_url(item.image_path) if item.image_path else None,
            "inspected_at": item.inspected_at,
        })
    return result


# Create an inspection for the active placement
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
            confidence_score=inspection.confidence_score,
            image_path=inspection.image_path
        )

        db.add(new_inspection)
        db.flush()

        alert_created = False

        if inspection.classification in ("Medium", "Bad"):

            # Prevent duplicate pending alerts for the same placement
            existing_alert = db.scalar(
                select(Alert.alert_id)
                .join(
                    Inspection,
                    Alert.inspection_id == Inspection.inspection_id
                )
                .where(
                    Inspection.placement_id == placement.placement_id,
                    Alert.status == "Pending"
                )
                .limit(1)
            )

            if existing_alert is None:
                db.add(
                    Alert(
                        inspection_id=new_inspection.inspection_id,
                        status="Pending"
                    )
                )
                alert_created = True

        db.commit()
        db.refresh(new_inspection)

        return {
            "message": "Inspection saved successfully",
            "data": {
                "inspection_id": new_inspection.inspection_id,
                "zone_id": new_inspection.zone_id,
                "camera_id": new_inspection.camera_id,
                "product_id": new_inspection.product_id,
                "placement_id": new_inspection.placement_id,
                "classification": new_inspection.classification,
                "confidence_score": new_inspection.confidence_score,
                "image_path": new_inspection.image_path,
                "image_url": get_image_url(new_inspection.image_path) if new_inspection.image_path else None,
                "inspected_at": new_inspection.inspected_at,
            },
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
            "image_path": (item.image_path if item else None),
            "image_url": (
                get_image_url(item.image_path)
                if item and item.image_path else None
            ),
            "last_inspected_at": (
                item.inspected_at if item else None
            ),
            "pending_alert": bool(pending)
        }
        for zone, placement, item, pending in rows
    ]


# Get full inspection history for a zone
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

    inspection_items = [
        {
            "inspection_id": item.inspection_id,
            "zone_id": item.zone_id,
            "camera_id": item.camera_id,
            "product_id": item.product_id,
            "placement_id": item.placement_id,
            "classification": item.classification,
            "confidence_score": item.confidence_score,
            "image_path": item.image_path,
            "image_url": get_image_url(item.image_path) if item.image_path else None,
            "inspected_at": item.inspected_at,
        }
        for item in history
    ]

    return {
        "zone_id": zone_id,
        "zone_code": zone.zone_code,
        "total_inspections": total,
        "inspections": inspection_items
    }
