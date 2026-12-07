import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import sessionmaker

load_dotenv(Path(__file__).parent / ".env")


# Keep SQL Server as the default in Azure, and allow PostgreSQL for local development.
def get_database_url() -> URL:
    backend = os.getenv("DB_BACKEND", "mssql").strip().lower()
    if backend == "mssql":
        return URL.create(
            drivername="mssql+mssqlpython",
            username=os.getenv("SQL_USER"),
            password=os.getenv("SQL_PASSWORD"),
            host=os.getenv("SQL_SERVER"),
            port=1433,
            database=os.getenv("SQL_DATABASE"),
        )
    if backend == "postgresql":
        return URL.create(
            drivername="postgresql+psycopg",
            username=os.getenv("PGUSER"),
            password=os.getenv("PGPASSWORD"),
            host=os.getenv("PGHOST", "localhost"),
            port=int(os.getenv("PGPORT", "5432")),
            database=os.getenv("PGDATABASE"),
        )
    raise ValueError("DB_BACKEND must be mssql or postgresql")


engine = create_engine(get_database_url(), pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine)


# Open one database session for the request.
def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
