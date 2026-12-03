
import json
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

BASE_URL = "http://127.0.0.1:8000"


# Calls the API and checks the expected status.
def get(path, expected=200):
    try:
        with urlopen(BASE_URL + path, timeout=10) as response:
            code = response.status
            data = json.load(response)

    except HTTPError as error:
        code = error.code
        data = json.loads(error.read().decode("utf-8"))

    except URLError as error:
        raise RuntimeError(
            "Start FastAPI before running the tests"
        ) from error

    assert code == expected, (
        f"GET {path}: {code} -> {data}"
    )

    return data


# Runs the basic API checks.
def main():
    # Test database connection
    health = get("/api/health/database")
    assert health["database"] == "connected"

    print(
        f"[OK] PostgreSQL: "
        f"{health['inspection_count']} inspections"
    )

    # Test catalog
    products = get("/api/products")
    shelves = get("/api/shelves")
    zones = get("/api/zones")
    cameras = get("/api/cameras")

    assert products and shelves and zones and cameras
    print("[OK] Products, shelves, zones and cameras")

    # Test zone filtering
    first_zone = zones[0]
    zone_id = first_zone["zone_id"]
    shelf_id = first_zone["shelf_id"]

    filtered_zones = get(
        f"/api/zones?shelf_id={shelf_id}"
    )

    assert all(
        zone["shelf_id"] == shelf_id
        for zone in filtered_zones
    )

    print("[OK] Zone filtering")

    # Test inspections
    inspections = get("/api/inspections?limit=5")
    assert len(inspections) <= 5

    latest = get("/api/inspections/latest")
    assert len(latest) == len(zones)

    assert any(
        item["zone_id"] == zone_id
        for item in latest
    )

    history = get(
        f"/api/inspections/zone/{zone_id}"
    )

    assert history["zone_id"] == zone_id
    assert history["total_inspections"] >= len(
        history["inspections"]
    )

    print(
        "[OK] Inspection listing, latest status "
        "and zone history"
    )

    # Test alerts
    alerts = get("/api/alerts")
    pending = get("/api/alerts?status=Pending")

    assert all(
        alert["status"] == "Pending"
        for alert in pending
    )

    assert all(
        "zone_code" in alert
        for alert in alerts
    )

    print("[OK] Alerts and status filter")

    # Test missing zone
    error = get(
        "/api/inspections/zone/999999",
        expected=404
    )

    assert error["detail"] == "Zone not found"

    print("[OK] Missing zone returns 404")

    print(
        "\nSUCCESS: All read-only "
        "integration checks passed."
    )


if __name__ == "__main__":
    main()
