
from datetime import datetime
from decimal import Decimal

from sqlalchemy import DateTime, ForeignKey, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Inspection(Base):
    __tablename__ = "inspection"

    inspection_id: Mapped[int] = mapped_column(
        primary_key=True
    )

    zone_id: Mapped[int] = mapped_column(
        ForeignKey("zone.zone_id")
    )

    camera_id: Mapped[int] = mapped_column(
        ForeignKey("camera.camera_id")
    )

    product_id: Mapped[int] = mapped_column(
        ForeignKey("product.product_id")
    )

    placement_id: Mapped[int | None] = mapped_column(
        ForeignKey("placement.placement_id"),
        nullable=True
    )

    classification: Mapped[str] = mapped_column(
        String(10)
    )

    confidence_score: Mapped[Decimal | None] = mapped_column(
        Numeric(4, 3)
    )

    image_path: Mapped[str | None] = mapped_column(
        Text
    )

    inspected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )
