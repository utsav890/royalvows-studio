from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    # App
    APP_NAME: str = "RoyalVows Studio"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    
    # API
    API_PREFIX: str = "/api"
    CORS_ORIGINS: List[str] = ["http://localhost:13301", "http://127.0.0.1:13301"]
    
    # Database
    DATABASE_URL: str = "sqlite:///./royalvows.db"
    
    # Storage
    STORAGE_BASE_DIR: str = "storage"
    STORAGE_UPLOADS_DIR: str = "storage/uploads"
    STORAGE_MUSIC_DIR: str = "storage/music"
    STORAGE_RENDERS_DIR: str = "storage/renders"
    STORAGE_TEMP_DIR: str = "storage/temp"
    
    # Upload limits
    MAX_IMAGE_SIZE: int = 10 * 1024 * 1024  # 10MB
    MAX_AUDIO_SIZE: int = 50 * 1024 * 1024  # 50MB
    ALLOWED_IMAGE_TYPES: List[str] = ["image/jpeg", "image/png", "image/webp"]
    ALLOWED_AUDIO_TYPES: List[str] = ["audio/mpeg", "audio/wav", "audio/mp3"]
    
    # Video rendering
    VIDEO_WIDTH: int = 1080
    VIDEO_HEIGHT: int = 1920
    VIDEO_FPS: int = 30
    VIDEO_DURATION_FRAMES: int = 1650  # 55 seconds at 30 FPS
    
    # Remotion
    REMOTION_BUNDLE_PATH: str = "../../packages/video-engine/build"
    REMOTION_COMPOSITION_ID: str = "RoyalBurgundyComposition"
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()