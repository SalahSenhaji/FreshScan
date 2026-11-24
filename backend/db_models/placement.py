
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Placement(Base):
    __tablename__ = "placement"

    placement_id: Mapped[int] = mapped_column(
        primary_key=True
    )

    zone_id: Mapped[int] = mapped_column(
        ForeignKey("zone.zone_id")
    )

    product_id: Mapped[int] = mapped_column(
        ForeignKey("product.product_id")
    )

    placed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    removed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )

    status: Mapped[str] = mapped_column(
        String(20),
        server_default="Active"
    )
