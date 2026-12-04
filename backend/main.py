from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from db_models import Base
from database import engine

from routes.auth import router as auth_router
from routes.inspections import router as inspections_router
from routes.alerts import router as alerts_router
from routes.catalog import router as catalog_router
from routes.placements import router as placements_router
from routes.health import router as health_router
from routes.images import router as images_router

app = FastAPI(title="FreshScan API")

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$|^https://.*$",
    allow_credentials=False,
    allow_methods=["GET", "POST","PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)
app.include_router(inspections_router)
app.include_router(alerts_router)
app.include_router(catalog_router)
app.include_router(placements_router)
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(images_router)


@app.get("/")
def home():
    return {"message": "FreshScan API is running!"}
