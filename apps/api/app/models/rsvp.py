from sqlalchemy import Column, String, DateTime, Integer, Text, ForeignKey, UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import uuid

from app.core.database import Base


class RSVP(Base):
    __tablename__ = "rsvps"

    id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(UUID(as_uuid=False), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    guest_id = Column(UUID(as_uuid=False), ForeignKey("guests.id", ondelete="SET NULL"), nullable=True, index=True)
    guest_name = Column(String(255), nullable=False)
    response = Column(String(10), nullable=False)  # "yes" | "no"
    attendee_count = Column(Integer, nullable=False, default=1)
    message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    project = relationship("Project", backref="rsvps")
    guest = relationship("Guest", backref="rsvps")
