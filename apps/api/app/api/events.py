from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.models.project import Project
from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate, EventResponse

router = APIRouter()


def get_project_or_404(db: Session, project_id: str) -> Project:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.get("/projects/{project_id}/events", response_model=List[EventResponse])
def get_project_events(project_id: str, db: Session = Depends(get_db)):
    get_project_or_404(db, project_id)
    events = db.query(Event).filter(Event.project_id == project_id).order_by(Event.sort_order).all()
    return [EventResponse.model_validate(e) for e in events]


@router.post("/projects/{project_id}/events", response_model=EventResponse, status_code=201)
def create_event(project_id: str, event_data: EventCreate, db: Session = Depends(get_db)):
    get_project_or_404(db, project_id)
    
    event = Event(
        project_id=project_id,
        name=event_data.name,
        event_date=event_data.event_date,
        event_time=event_data.event_time,
        venue=event_data.venue,
        sort_order=event_data.sort_order,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return EventResponse.model_validate(event)


@router.put("/projects/{project_id}/events/{event_id}", response_model=EventResponse)
def update_event(
    project_id: str, 
    event_id: str, 
    event_data: EventUpdate, 
    db: Session = Depends(get_db)
):
    get_project_or_404(db, project_id)
    event = db.query(Event).filter(Event.id == event_id, Event.project_id == project_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    update_data = event_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(event, field, value)
    
    db.commit()
    db.refresh(event)
    return EventResponse.model_validate(event)


@router.delete("/projects/{project_id}/events/{event_id}", status_code=204)
def delete_event(project_id: str, event_id: str, db: Session = Depends(get_db)):
    get_project_or_404(db, project_id)
    event = db.query(Event).filter(Event.id == event_id, Event.project_id == project_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    db.delete(event)
    db.commit()