
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, Field


class InspectionInput(BaseModel):
    zone_id: int = Field(gt=0)
    camera_id: int = Field(gt=0)
    classification: Literal["Good", "Medium", "Bad"]

    confidence_score: Decimal | None = Field(
        default=None,
        ge=0,
        le=1,
        decimal_places=3
    )

    # Optional Azure Blob name returned by POST /api/images/upload.
    # Existing clients that do not upload images remain compatible.
    image_path: str | None = Field(default=None, max_length=1024)
