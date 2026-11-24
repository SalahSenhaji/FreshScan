
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Camera(Base):
    __tablename__ = "camera"

    camera_id: Mapped[int] = mapped_column(
        primary_key=True
    )

    shelf_id: Mapped[int] = mapped_column(
        ForeignKey("shelf.shelf_id")
    )

    name: Mapped[str] = mapped_column(
        String(100)
    )

    status: Mapped[str] = mapped_column(
        String(20)
    )
