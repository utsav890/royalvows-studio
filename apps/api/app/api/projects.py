from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
import json
import math

from app.core.database import get_db
from app.models.project import Project, ProjectStatus
from app.models.event import Event
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=ProjectListResponse)
def get_projects(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(Project).order_by(desc(Project.created_at))
    total = query.count()
    projects = query.offset((page - 1) * page_size).limit(page_size).all()
    
    return ProjectListResponse(
        items=[ProjectResponse.model_validate(p) for p in projects],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectResponse.model_validate(project)


@router.post("", response_model=ProjectResponse, status_code=201)
def create_project(project_data: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(**project_data.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return ProjectResponse.model_validate(project)


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, project_data: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    update_data = project_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field in ("theme_config", "content_config") and isinstance(value, dict):
            value = json.dumps(value)
        setattr(project, field, value)
    
    db.commit()
    db.refresh(project)
    return ProjectResponse.model_validate(project)


@router.post("/{project_id}/duplicate", response_model=ProjectResponse, status_code=201)
def duplicate_project(project_id: str, db: Session = Depends(get_db)):
    source = db.query(Project).filter(Project.id == project_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Project not found")

    copy = Project(
        title=f"{source.title} (Copy)",
        template_id=source.template_id,
        language=source.language,
        bride_name=source.bride_name,
        groom_name=source.groom_name,
        wedding_date=source.wedding_date,
        wedding_time=source.wedding_time,
        venue_name=source.venue_name,
        venue_address=source.venue_address,
        invitation_message=source.invitation_message,
        theme_config=source.theme_config,
        content_config=source.content_config,
        status=ProjectStatus.DRAFT,
    )
    db.add(copy)
    db.flush()

    source_events = db.query(Event).filter(Event.project_id == source.id).all()
    for ev in source_events:
        db.add(
            Event(
                project_id=copy.id,
                name=ev.name,
                event_date=ev.event_date,
                event_time=ev.event_time,
                venue=ev.venue,
                description=ev.description,
                sort_order=ev.sort_order,
                media_id=ev.media_id,
            )
        )

    db.commit()
    db.refresh(copy)
    return ProjectResponse.model_validate(copy)


@router.delete("/{project_id}", status_code=204)
def delete_project(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db.delete(project)
    db.commit()