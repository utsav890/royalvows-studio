from sqlalchemy import Column, String, DateTime, Enum as SQLEnum, Text, UUID, Boolean, Integer
from sqlalchemy.sql import func
import uuid
import enum

from app.core.database import Base


class ProjectStatus(str, enum.Enum):
    DRAFT = "draft"
    READY = "ready"
    RENDERING = "rendering"
    COMPLETED = "completed"
    FAILED = "failed"


class ProjectType(str, enum.Enum):
    WEBSITE = "website"
    VIDEO = "video"


class Project(Base):
    __tablename__ = "projects"

    id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    template_id = Column(String(100), nullable=False, default="royal-burgundy")
    language = Column(String(20), nullable=False, default="bilingual")
    bride_name = Column(String(255), nullable=True)
    groom_name = Column(String(255), nullable=True)
    wedding_date = Column(String(20), nullable=True)
    wedding_time = Column(String(10), nullable=True)
    venue_name = Column(String(255), nullable=True)
    venue_address = Column(Text, nullable=True)
    invitation_message = Column(Text, nullable=True)
    theme_config = Column(Text, nullable=True)
    content_config = Column(Text, nullable=True)
    project_type = Column(String(20), nullable=False, default="website")
    publish_slug = Column(String(120), unique=True, nullable=True, index=True)
    is_published = Column(Boolean, nullable=False, default=False)
    public_base_url = Column(String(500), nullable=True)
    publishing_status = Column(String(30), nullable=False, default="draft")
    published_version = Column(Integer, nullable=False, default=0)
    published_at = Column(DateTime(timezone=True), nullable=True)
    last_published_update_at = Column(DateTime(timezone=True), nullable=True)
    hosting_provider = Column(String(50), nullable=False, default="manual_export")
    deployment_id = Column(String(120), nullable=True)
    noindex = Column(Boolean, nullable=False, default=False)
    og_image_url = Column(String(500), nullable=True)
    use_root_url = Column(Boolean, nullable=False, default=True)
    status = Column(SQLEnum(ProjectStatus), nullable=False, default=ProjectStatus.DRAFT)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())