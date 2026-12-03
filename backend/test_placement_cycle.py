
import json
from urllib.request import Request, urlopen
from urllib.error import HTTPError

BASE_URL = "http://127.0.0.1:8000"


# Sends a test request to the API.
def request(method, endpoint, data=None):
    body = json.dumps(data).encode() if data is not None else None

    req = Request(
        BASE_URL + endpoint,
        data=body,
        headers={"Content-Type": "application/json"},
        method=method
    )

    try:
        with urlopen(req, timeout=10) as response:
            return response.status, json.load(response)

    except HTTPError as error:
        return error.code, json.loads(
            error.read().decode("utf-8")
        )


# Stops the test when a check fails.
def check(condition, message):
    assert condition, message
    print(f"[OK] {message}")


# Tests how products are placed and replaced.
def main():
    # Find the active placement
    code, placements = request(
        "GET", "/api/zones/1/placements"
    )

    check(code == 200, "Placement endpoint works")

    active = [
        p for p in placements
        if p["status"] == "Active"
    ]

    check(
        len(active) == 1,
        "Zone has exactly one active placement"
    )

    placement_id = active[0]["placement_id"]

    # Check that the new placement has no old status
    code, latest = request(
        "GET", "/api/inspections/latest"
    )

    zone = next(
        z for z in latest if z["zone_id"] == 1
    )

    check(
        zone["placement_id"] == placement_id,
        "Correct active placement"
    )

    check(
        zone["classification"] is None,
        "New placement has no previous classification"
    )

    # Test invalid classification
    code, _ = request(
        "POST",
        "/api/inspections",
        {
            "zone_id": 1,
            "camera_id": 1,
            "classification": "Rotten"
        }
    )

    check(code == 422, "Invalid classification rejected")

    # Test unknown zone
    code, _ = request(
        "POST",
        "/api/inspections",
        {
            "zone_id": 999999,
            "camera_id": 1,
            "classification": "Good"
        }
    )

    check(code == 404, "Unknown zone rejected")

    # First Bad inspection after replacement
    inspection = {
        "zone_id": 1,
        "camera_id": 1,
        "classification": "Bad",
        "confidence_score": 0.95
    }

    code, first = request(
        "POST", "/api/inspections", inspection
    )

    check(
        code == 201 and first["alert_created"] is True,
        "New placement creates a new alert"
    )

    check(
        first["data"]["placement_id"] == placement_id,
        "Inspection linked to correct placement"
    )

    # Repeated Bad must not create another alert
    code, second = request(
        "POST", "/api/inspections", inspection
    )

    check(
        code == 201 and second["alert_created"] is False,
        "Duplicate alert prevented"
    )

    # Check latest inspection
    code, latest = request(
        "GET", "/api/inspections/latest"
    )

    zone = next(
        z for z in latest if z["zone_id"] == 1
    )

    check(
        code == 200
        and zone["classification"] == "Bad"
        and zone["pending_alert"] is True,
        "Latest inspection and pending alert are correct"
    )

    print("\nSUCCESS: Placement cycle tests passed.")


if __name__ == "__main__":
    main()
