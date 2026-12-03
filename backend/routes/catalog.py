
from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from db_models import Camera, Product, Shelf, Zone


router = APIRouter(tags=["Catalog"])


# Get all products
# Lists the products.
@router.get("/api/products")
def get_products(db: Session = Depends(get_db)):
    return db.scalars(
        select(Product).order_by(Product.product_id)
    ).all()


# Get all shelves
# Lists the shelves.
@router.get("/api/shelves")
def get_shelves(db: Session = Depends(get_db)):
    return db.scalars(
        select(Shelf).order_by(Shelf.shelf_id)
    ).all()


# Get zones, optionally filtered by shelf
# Lists the zones that match the filters.
@router.get("/api/zones")
def get_zones(
    shelf_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    statement = select(Zone).order_by(
        Zone.shelf_id,
        Zone.row_number,
        Zone.column_number
    )

    if shelf_id is not None:
        statement = statement.where(
            Zone.shelf_id == shelf_id
        )

    return db.scalars(statement).all()


# Get cameras, optionally filtered by shelf
# Lists the cameras that match the filters.
@router.get("/api/cameras")
def get_cameras(
    shelf_id: int | None = Query(default=None, gt=0),
    db: Session = Depends(get_db),
):
    statement = select(Camera).order_by(Camera.camera_id)

    if shelf_id is not None:
        statement = statement.where(
            Camera.shelf_id == shelf_id
        )

    return db.scalars(statement).all()
