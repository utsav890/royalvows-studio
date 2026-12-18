from sqlalchemy import Column, String, DateTime, Enum as SQLEnum, Text, ForeignKey, UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import uuid
import enum

from app.core.database import Base


class MediaType(str, enum.Enum):
    COUPLE = "couple"
    BRIDE = "bride"
    GROOM = "groom"
    EVENT = "event"
    GALLERY = "gallery"
    BLESSING = "blessing"
    MUSIC = "music"


class Media(Base):
    __tablename__ = "media"

    id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(UUID(as_uuid=False), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    media_type = Column(SQLEnum(MediaType), nullable=False)
    stored_filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_size = Column(String(20), nullable=True)
    mime_type = Column(String(100), nullable=True)
    section = Column(String(50), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationship
    project = relationship("Project", backref="media")