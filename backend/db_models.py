
from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    func
)
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    mapped_column
)


class Base(DeclarativeBase):
    pass


class Product(Base):
    __tablename__ = "product"

    product_id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), unique=True)
    description: Mapped[str | None] = mapped_column(Text)


class Shelf(Base):
    __tablename__ = "shelf"

    shelf_id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(20), unique=True)
    name: Mapped[str] = mapped_column(String(100))
    location_description: Mapped[str | None] = mapped_column(Text)


class Zone(Base):
    __tablename__ = "zone"

    zone_id: Mapped[int] = mapped_column(primary_key=True)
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


class Camera(Base):
    __tablename__ = "camera"

    camera_id: Mapped[int] = mapped_column(primary_key=True)
    shelf_id: Mapped[int] = mapped_column(
        ForeignKey("shelf.shelf_id")
    )
    name: Mapped[str] = mapped_column(String(100))
    status: Mapped[str] = mapped_column(String(20))


class UserAccount(Base):
    __tablename__ = "user"

    user_id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(
        String(150),
        unique=True
    )
    password_hash: Mapped[str] = mapped_column(Text)
    role: Mapped[str] = mapped_column(String(20))
    is_active: Mapped[bool] = mapped_column(Boolean)


# A specific batch of fruit placed in a zone
class Placement(Base):
    __tablename__ = "placement"

    placement_id: Mapped[int] = mapped_column(primary_key=True)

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


class Inspection(Base):
    __tablename__ = "inspection"

    inspection_id: Mapped[int] = mapped_column(primary_key=True)

    zone_id: Mapped[int] = mapped_column(
        ForeignKey("zone.zone_id")
    )

    camera_id: Mapped[int] = mapped_column(
        ForeignKey("camera.camera_id")
    )

    product_id: Mapped[int] = mapped_column(
        ForeignKey("product.product_id")
    )

    # Nullable for our 34 historical inspections
    placement_id: Mapped[int | None] = mapped_column(
        ForeignKey("placement.placement_id"),
        nullable=True
    )

    classification: Mapped[str] = mapped_column(String(10))

    confidence_score: Mapped[Decimal | None] = mapped_column(
        Numeric(4, 3)
    )

    image_path: Mapped[str | None] = mapped_column(Text)

    inspected_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class Alert(Base):
    __tablename__ = "alert"

    alert_id: Mapped[int] = mapped_column(primary_key=True)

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
