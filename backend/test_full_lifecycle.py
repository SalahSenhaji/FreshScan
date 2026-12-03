
import json
from uuid import uuid4
from urllib.request import Request, urlopen
from urllib.error import HTTPError

from sqlalchemy import select, delete, func

from database import SessionLocal
from db_models import (
    Product, Shelf, Zone, Camera,
    Placement, Inspection, Alert
)


BASE_URL = "http://127.0.0.1:8000"


# Sends a test request to the API.
def api(method, path, payload=None):
    data = (
        json.dumps(payload).encode("utf-8")
        if payload is not None else None
    )

    request = Request(
        BASE_URL + path,
        data=data,
        headers={"Content-Type": "application/json"},
        method=method
    )

    try:
        with urlopen(request, timeout=10) as response:
            return response.status
    except HTTPError as error:
        return error.code


# Stops the test when a check fails.
def check(condition, message):
    if not condition:
        raise AssertionError(message)

    print(f"[OK] {message}")


# Finds the active placement for a zone.
def get_active_placement(db, zone_id):
    db.expire_all()

    return db.scalar(
        select(Placement).where(
            Placement.zone_id == zone_id,
            Placement.status == "Active"
        )
    )


# Finds the alerts for a placement.
def get_alerts(db, placement_id):
    db.expire_all()

    return db.scalars(
        select(Alert)
        .join(
            Inspection,
            Alert.inspection_id == Inspection.inspection_id
        )
        .where(
            Inspection.placement_id == placement_id
        )
    ).all()


# Tests the full placement and alert flow.
def run_test():
    db = SessionLocal()
    shelf_id = None
    zone_id = None

    try:
        # Create isolated test data
        tag = uuid4().hex[:8]

        product_id = db.scalar(
            select(Product.product_id).limit(1)
        )

        check(
            product_id is not None,
            "A product exists for testing"
        )

        shelf = Shelf(
            code=f"TEST-{tag}",
            name="Lifecycle Test Shelf"
        )

        db.add(shelf)
        db.flush()
        shelf_id = shelf.shelf_id

        zone = Zone(
            shelf_id=shelf_id,
            product_id=product_id,
            row_number=1,
            column_number=1,
            zone_code=f"TEST-{tag}"
        )

        camera = Camera(
            shelf_id=shelf_id,
            name="Lifecycle Test Camera",
            status="Active"
        )

        db.add_all([zone, camera])
        db.flush()

        zone_id = zone.zone_id
        camera_id = camera.camera_id

        db.commit()

        # 1. Create initial placement
        status = api(
            "POST",
            f"/api/zones/{zone_id}/placements",
            {"product_id": product_id}
        )

        check(
            status in (200, 201),
            "Initial placement created"
        )

        first = get_active_placement(db, zone_id)

        check(
            first is not None,
            "Placement is Active"
        )

        first_id = first.placement_id

        # 2. First Bad inspection
        inspection = {
            "zone_id": zone_id,
            "camera_id": camera_id,
            "classification": "Bad"
        }

        status = api(
            "POST",
            "/api/inspections",
            inspection
        )

        check(
            status in (200, 201),
            "Bad inspection accepted"
        )

        alerts = get_alerts(db, first_id)

        check(
            len(alerts) == 1
            and alerts[0].status == "Pending",
            "First Bad inspection creates one Pending alert"
        )

        alert_id = alerts[0].alert_id

        # 3. Duplicate Bad inspection
        status = api(
            "POST",
            "/api/inspections",
            inspection
        )

        check(
            status in (200, 201),
            "Second Bad inspection accepted"
        )

        check(
            len(get_alerts(db, first_id)) == 1,
            "Duplicate alert prevented"
        )

        # 4. Replacement must wait for resolution
        replacement = {
            "product_id": product_id,
            "expected_placement_id": first_id
        }

        status = api(
            "POST",
            f"/api/zones/{zone_id}/replace",
            replacement
        )

        check(
            status == 409,
            "Replacement blocked while alert is Pending"
        )

        # 5. Resolve alert
        status = api(
            "PATCH",
            f"/api/alerts/{alert_id}/resolve"
        )

        check(
            status in (200, 204),
            "Alert resolution accepted"
        )

        alerts = get_alerts(db, first_id)

        check(
            alerts[0].status == "Resolved",
            "Alert status changed to Resolved"
        )

        # 6. Another Bad must not create a new alert
        status = api(
            "POST",
            "/api/inspections",
            inspection
        )

        check(
            status in (200, 201),
            "Another Bad inspection accepted"
        )

        check(
            len(get_alerts(db, first_id)) == 1,
            "No duplicate after alert resolution"
        )

        # 7. Replace fruit
        status = api(
            "POST",
            f"/api/zones/{zone_id}/replace",
            replacement
        )

        check(
            status in (200, 201),
            "Fruit replacement accepted"
        )

        second = get_active_placement(db, zone_id)

        check(
            second is not None
            and second.placement_id != first_id,
            "New active placement created"
        )

        second_id = second.placement_id

        db.expire_all()
        old = db.get(Placement, first_id)

        check(
            old.status == "Closed"
            and old.removed_at is not None,
            "Previous placement closed"
        )

        inspection_count = db.scalar(
            select(func.count())
            .select_from(Inspection)
            .where(Inspection.placement_id == second_id)
        )

        check(
            inspection_count == 0,
            "New placement has no previous inspections"
        )

        # 8. New cycle can generate a new alert
        status = api(
            "POST",
            "/api/inspections",
            inspection
        )

        check(
            status in (200, 201),
            "Bad inspection accepted in new cycle"
        )

        new_alerts = get_alerts(db, second_id)

        check(
            len(new_alerts) == 1
            and new_alerts[0].status == "Pending",
            "New placement generates its own alert"
        )

        print("\nSUCCESS: Full placement lifecycle passed.")

    finally:
        # Remove test data without touching existing zones
        db.rollback()

        try:
            if zone_id is not None:
                inspection_ids = select(
                    Inspection.inspection_id
                ).where(Inspection.zone_id == zone_id)

                db.execute(
                    delete(Alert).where(
                        Alert.inspection_id.in_(inspection_ids)
                    )
                )

                db.execute(
                    delete(Inspection).where(
                        Inspection.zone_id == zone_id
                    )
                )

                db.execute(
                    delete(Placement).where(
                        Placement.zone_id == zone_id
                    )
                )

            if shelf_id is not None:
                db.execute(
                    delete(Camera).where(
                        Camera.shelf_id == shelf_id
                    )
                )

            if zone_id is not None:
                db.execute(
                    delete(Zone).where(
                        Zone.zone_id == zone_id
                    )
                )

            if shelf_id is not None:
                db.execute(
                    delete(Shelf).where(
                        Shelf.shelf_id == shelf_id
                    )
                )

            db.commit()
            print("[OK] Temporary test data removed")

        finally:
            db.close()


if __name__ == "__main__":
    run_test()
