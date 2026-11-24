
from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Alert(Base):
    __tablename__ = "alert"

    alert_id: Mapped[int] = mapped_column(
        primary_key=True
    )

    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspection.inspection_id"),
        unique=True
    )

    resolved_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("user.user_id")
    )

    status: Mapped[str] = mapped_column(
        String(20),
        server_default="Pending"
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    resolved_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )
