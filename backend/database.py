
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, URL
from sqlalchemy.orm import sessionmaker

# Load configuration
load_dotenv(Path(__file__).parent / ".env")

# Database connection settings
database_url = URL.create(
    drivername="mssql+mssqlpython",
    username=os.getenv("SQL_USER"),
password=os.getenv("SQL_PASSWORD"),
host=os.getenv("SQL_SERVER"),
port=1433,
database=os.getenv("SQL_DATABASE")
)

# Create the connection engine
engine = create_engine(
    database_url,
    pool_pre_ping=True
)

# Create database sessions
SessionLocal = sessionmaker(bind=engine)


def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()
