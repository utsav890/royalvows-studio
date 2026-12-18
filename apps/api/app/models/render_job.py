from sqlalchemy import Column, String, DateTime, Integer, Enum as SQLEnum, ForeignKey, Text, UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import uuid
import enum

from app.core.database import Base


class RenderStatus(str, enum.Enum):
    QUEUED = "queued"
    PREPARING = "preparing"
    RENDERING = "rendering"
    ENCODING = "encoding"
    COMPLETED = "completed"
    FAILED = "failed"


class RenderJob(Base):
    __tablename__ = "render_jobs"

    id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(UUID(as_uuid=False), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(SQLEnum(RenderStatus), nullable=False, default=RenderStatus.QUEUED)
    progress = Column(Integer, nullable=False, default=0)
    output_filename = Column(String(255), nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    completed_at = Column(DateTime(timezone=True), nullable=True)

    # Relationship
    project = relationship("Project", backref="render_jobs")