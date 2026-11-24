
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Zone(Base):
    __tablename__ = "zone"

    zone_id: Mapped[int] = mapped_column(
        primary_key=True
    )

    shelf_id: Mapped[int] = mapped_column(
        ForeignKey("shelf.shelf_id")
    )

    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("product.product_id")
    )

    row_number: Mapped[int]
    column_number: Mapped[int]

    zone_code: Mapped[str] = mapped_column(
        String(20),
        unique=True
    )
