
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Path

from storage import (
    inspections,
    alerts,
    replacements,
    replacement_markers
)

router = APIRouter(
    prefix="/api/positions",
    tags=["Positions"]
)


# Register a banana replacement
# Marks a banana as replaced at this position.
@router.post("/{position_id}/replace")
def replace_banana(position_id: int = Path(gt=0)):

    # Find the last inspection for this position
    last_inspection = next(
        (
            inspection
            for inspection in reversed(inspections)
            if inspection["position_id"] == position_id
        ),
        None
    )

    if last_inspection is None:
        raise HTTPException(
            status_code=404,
            detail="No inspections found for this position"
        )

    # Avoid replacing the same banana twice
    if replacement_markers.get(position_id) == last_inspection["id"]:
        raise HTTPException(
            status_code=400,
            detail="Position is already waiting for a new inspection"
        )

    # Close pending alerts for this position
    for alert in alerts:
        if (
            alert["position_id"] == position_id
            and alert["status"] == "Pending"
        ):
            alert["status"] = "Resolved"
            alert["resolved_at"] = datetime.now(timezone.utc).isoformat()
            alert["resolution_reason"] = "Banana replaced"

    # Save the replacement
    new_replacement = {
        "id": len(replacements) + 1,
        "position_id": position_id,
        "previous_inspection_id": last_inspection["id"],
        "replaced_at": datetime.now(timezone.utc).isoformat()
    }

    replacements.append(new_replacement)

    # Mark where the new banana's history begins
    replacement_markers[position_id] = last_inspection["id"]

    return {
        "message": "Banana replacement registered successfully",
        "data": new_replacement
    }
