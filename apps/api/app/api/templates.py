from fastapi import APIRouter, HTTPException
from typing import List

from app.schemas.template import TemplateResponse, get_all_templates, get_template

router = APIRouter()


@router.get("/templates", response_model=List[TemplateResponse])
def get_templates():
    return get_all_templates()


@router.get("/templates/{template_id}", response_model=TemplateResponse)
def get_template_by_id(template_id: str):
    template = get_template(template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found")
    return template