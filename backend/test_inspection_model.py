
from sqlalchemy import select

from database import SessionLocal
from db_models import Inspection


# Open a database session
with SessionLocal() as db:

    # Get the first 3 inspections
    statement = (
        select(Inspection)
        .order_by(Inspection.inspection_id)
        .limit(3)
    )

    inspections = db.scalars(statement).all()

    # Display the results
    for inspection in inspections:
        print(
            inspection.inspection_id,
            inspection.classification,
            inspection.confidence_score
        )
