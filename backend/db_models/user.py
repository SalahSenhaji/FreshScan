
from sqlalchemy import Boolean, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class UserAccount(Base):
    __tablename__ = "user"

    user_id: Mapped[int] = mapped_column(
        primary_key=True
    )

    full_name: Mapped[str] = mapped_column(
        String(100)
    )

    email: Mapped[str] = mapped_column(
        String(150),
        unique=True
    )

    password_hash: Mapped[str] = mapped_column(
        Text
    )

    role: Mapped[str] = mapped_column(
        String(20)
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean
    )
