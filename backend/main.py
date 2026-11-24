
from fastapi import FastAPI

from routes.inspections import router as inspections_router
from routes.alerts import router as alerts_router
from routes.catalog import router as catalog_router
from routes.placements import router as placements_router
from routes.health import router as health_router


app = FastAPI(title="FreshScan API")

app.include_router(inspections_router)
app.include_router(alerts_router)
app.include_router(catalog_router)
app.include_router(placements_router)
app.include_router(health_router)


@app.get("/")
def home():
    return {"message": "FreshScan API is running!"}
