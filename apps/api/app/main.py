from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from app.core.config import settings
from app.core.database import init_db
from app.api import projects, media, events, templates, renders, health, guests, publishing


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    init_db()
    # Create storage directories
    os.makedirs(settings.STORAGE_UPLOADS_DIR, exist_ok=True)
    os.makedirs(settings.STORAGE_MUSIC_DIR, exist_ok=True)
    os.makedirs(settings.STORAGE_RENDERS_DIR, exist_ok=True)
    os.makedirs(settings.STORAGE_TEMP_DIR, exist_ok=True)
    yield
    # Shutdown


app = FastAPI(
    title="RoyalVows Studio API",
    description="Indian Wedding Invitation Video Generator API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploaded media
storage_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), "storage")
app.mount("/storage", StaticFiles(directory=storage_dir), name="storage")

# Include routers
app.include_router(health.router, prefix="/api", tags=["health"])
app.include_router(projects.router, prefix="/api", tags=["projects"])
app.include_router(media.router, prefix="/api", tags=["media"])
app.include_router(events.router, prefix="/api", tags=["events"])
app.include_router(templates.router, prefix="/api", tags=["templates"])
app.include_router(renders.router, prefix="/api", tags=["renders"])
app.include_router(guests.router, prefix="/api", tags=["guests"])
app.include_router(publishing.router, prefix="/api", tags=["publishing"])


@app.get("/")
async def root():
    return {
        "name": "RoyalVows Studio API",
        "version": "1.0.0",
        "status": "running",
    }