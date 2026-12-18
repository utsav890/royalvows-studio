from sqlalchemy import Column, String, DateTime, Enum as SQLEnum, Text, ForeignKey, UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import uuid
import enum

from app.core.database import Base


class GuestCategory(str, enum.Enum):
    IMMEDIATE_FAMILY = "Immediate family"
    FAMILY = "Family"
    RELATIVES = "Relatives"
    FRIENDS = "Friends"
    COLLEAGUES = "Colleagues"
    OTHER = "Other"


class InvitationStatus(str, enum.Enum):
    NOT_PREPARED = "not_prepared"
    READY_TO_SEND = "ready_to_send"
    WHATSAPP_OPENED = "whatsapp_opened"
    MARKED_SENT = "marked_sent"
    FAILED_TO_PREPARE = "failed_to_prepare"


class RSVPStatus(str, enum.Enum):
    PENDING = "pending"
    CONFIRMED = "confirmed"
    DECLINED = "declined"


class Guest(Base):
    __tablename__ = "guests"

    id = Column(UUID(as_uuid=False), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(UUID(as_uuid=False), ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    phone_number = Column(String(30), nullable=False, index=True)
    category = Column(SQLEnum(GuestCategory), nullable=False, default=GuestCategory.FAMILY)
    group_name = Column(String(120), nullable=True)
    personalized_greeting = Column(Text, nullable=True)
    invitation_status = Column(SQLEnum(InvitationStatus), nullable=False, default=InvitationStatus.NOT_PREPARED)
    rsvp_status = Column(SQLEnum(RSVPStatus), nullable=False, default=RSVPStatus.PENDING)
    rsvp_token = Column(String(64), unique=True, nullable=False, default=lambda: uuid.uuid4().hex)
    sent_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    project = relationship("Project", backref="guests")
