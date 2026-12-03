
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, URL
from sqlalchemy.orm import sessionmaker

# Load environment variables
load_dotenv(Path(__file__).parent / ".env")

# Select database backend
DB_BACKEND = os.getenv("DB_BACKEND", "postgresql").strip().lower()


if DB_BACKEND == "postgresql":
    # Local PostgreSQL configuration
    database_url = URL.create(
        drivername="postgresql+psycopg",
        username=os.getenv("PGUSER", "postgres"),
        password=os.getenv("PGPASSWORD"),
        host=os.getenv("PGHOST", "localhost"),
        port=int(os.getenv("PGPORT", "5432")),
        database=os.getenv("PGDATABASE", "FreshScan"),
    )

elif DB_BACKEND == "mssql":
    # Azure SQL / SQL Server configuration
    required_vars = [
        "SQL_USER",
        "SQL_PASSWORD",
        "SQL_SERVER",
        "SQL_DATABASE",
    ]

    missing = [
        key for key in required_vars
        if not os.getenv(key)
    ]

    if missing:
        raise RuntimeError(
            "Missing SQL Server environment variables: "
            + ", ".join(missing)
        )

    database_url = URL.create(
        drivername="mssql+mssqlpython",
        username=os.getenv("SQL_USER"),
        password=os.getenv("SQL_PASSWORD"),
        host=os.getenv("SQL_SERVER"),
        port=int(os.getenv("SQL_PORT", "1433")),
        database=os.getenv("SQL_DATABASE"),
    )

else:
    raise ValueError(
        f"Unsupported DB_BACKEND: {DB_BACKEND}"
    )


# Create database engine
engine = create_engine(
    database_url,
    pool_pre_ping=True,
)

# Create database sessions
SessionLocal = sessionmaker(bind=engine)


# Opens a database session and closes it when done.
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
