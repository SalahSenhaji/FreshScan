
from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Shelf(Base):
    __tablename__ = "shelf"

    shelf_id: Mapped[int] = mapped_column(
        primary_key=True
    )

    code: Mapped[str] = mapped_column(
        String(20),
        unique=True
    )

    name: Mapped[str] = mapped_column(
        String(100)
    )

    location_description: Mapped[str | None] = mapped_column(
        Text
    )
