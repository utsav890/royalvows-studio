from pydantic import BaseModel, ConfigDict
from typing import List, Dict, Optional


class TemplateBase(BaseModel):
    id: str
    name: str
    description: str
    preview_image: str
    supported_languages: List[str]
    supported_scene_types: List[str]
    color_config: Dict[str, str]
    duration_config: Dict[str, int]
    required_fields: List[str]
    optional_fields: List[str]
    is_available: bool = True
    category: str = "Royal"
    featured: bool = False


class TemplateResponse(TemplateBase):
    model_config = ConfigDict(from_attributes=True)


# Template registry
TEMPLATES = {
    "royal-burgundy": TemplateResponse(
        id="royal-burgundy",
        name="Royal Burgundy",
        description="Classic burgundy & gold palace theme with cinematic transitions",
        preview_image="/assets/templates/royal-burgundy-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#0F4C5C",
            "secondary": "#C5A059",
            "background": "#FBF7F0",
            "accent": "#E6F0F2",
        },
        duration_config={
            "opening": 180,
            "ganesh": 180,
            "couple": 270,
            "photos": 240,
            "events": 330,
            "details": 270,
            "closing": 180,
        },
        required_fields=[
            "bride_name",
            "groom_name",
            "wedding_date",
            "wedding_time",
            "venue_name",
            "venue_address",
        ],
        optional_fields=[
            "bride_family_names",
            "groom_family_names",
            "invitation_message",
            "couple_photo",
            "bride_photo",
            "groom_photo",
            "events",
            "music",
        ],
        is_available=True,
        category="Royal",
        featured=True,
    ),
    "pastel-floral": TemplateResponse(
        id="pastel-floral",
        name="Pastel Floral",
        description="Blush pink, ivory and champagne with watercolor flowers and soft romantic transitions",
        preview_image="/assets/templates/pastel-floral-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#7E3B4E",
            "secondary": "#C99B52",
            "background": "#FDF2F5",
            "accent": "#F3DCE3",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
        category="Floral",
        featured=True,
    ),
    "royal-palace": TemplateResponse(
        id="royal-palace",
        name="Royal Palace",
        description="Mughal and Rajasthani architectural inspiration with palace arches and jharokha frames",
        preview_image="/assets/templates/royal-palace-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#1B365D",
            "secondary": "#D4AF37",
            "background": "#FDF8EE",
            "accent": "#F3E0A3",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
        category="Royal",
        featured=True,
    ),
    "minimal-ivory": TemplateResponse(
        id="minimal-ivory",
        name="Minimal Ivory",
        description="Ivory, beige and muted gold with minimalist editorial typography and spacious layouts",
        preview_image="/assets/templates/minimal-ivory-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#291711",
            "secondary": "#C8A45D",
            "background": "#FEFEFC",
            "accent": "#F4EFE6",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
        category="Minimal",
        featured=False,
    ),
    "traditional-indian": TemplateResponse(
        id="traditional-indian",
        name="Traditional Indian",
        description="Vermilion red and gold with mandala, paisley patterns and traditional temple borders",
        preview_image="/assets/templates/traditional-indian-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#8B1A1A",
            "secondary": "#D99B26",
            "background": "#FFF7E8",
            "accent": "#F4D19B",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
        category="Traditional",
        featured=False,
    ),
    "botanical-romance": TemplateResponse(
        id="botanical-romance",
        name="Botanical Romance",
        description="Sage green and cream with botanical illustrations, natural floral patterns & gentle animations",
        preview_image="/assets/templates/botanical-romance-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#2D4F3E",
            "secondary": "#A68A56",
            "background": "#F6F8F3",
            "accent": "#DCE6DF",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
        category="Floral",
        featured=True,
    ),
    "kanjeevaram-temple": TemplateResponse(
        id="kanjeevaram-temple",
        name="Kanjeevaram Temple",
        description="South Indian heritage with arched gopuram headers, kolam dividers & antique zari borders",
        preview_image="/assets/templates/kanjeevaram-temple-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#7A1C1C",
            "secondary": "#C69214",
            "background": "#FBF5E6",
            "accent": "#2E5E4E",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
    ),
    "kerala-kasavu": TemplateResponse(
        id="kerala-kasavu",
        name="Kerala Kasavu",
        description="Coastal minimalism with crisp double-line kasavu gold borders & generous whitespace",
        preview_image="/assets/templates/kerala-kasavu-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#C9A227",
            "secondary": "#1E4D2B",
            "background": "#FAF8F2",
            "accent": "#2B2623",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
    ),
    "punjabi-phulkari": TemplateResponse(
        id="punjabi-phulkari",
        name="Punjabi Phulkari",
        description="Festive folk vibrance with geometric diamond phulkari dividers & vibrant event badges",
        preview_image="/assets/templates/punjabi-phulkari-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#C2185B",
            "secondary": "#E69F00",
            "background": "#FFF9EE",
            "accent": "#005B96",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
    ),
    "rajasthani-pichwai": TemplateResponse(
        id="rajasthani-pichwai",
        name="Rajasthani Pichwai",
        description="Palatial lotus & indigo with scalloped jharokha arch frames and peacock dividers",
        preview_image="/assets/templates/rajasthani-pichwai-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#1B365D",
            "secondary": "#D96C80",
            "background": "#F7F2E7",
            "accent": "#B08D57",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
    ),
    "bengali-alpona": TemplateResponse(
        id="bengali-alpona",
        name="Bengali Alpona",
        description="Sindoor & Jamdani ivory laal-paar aesthetic with circular alpona motifs & gold hairlines",
        preview_image="/assets/templates/bengali-alpona-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#B22222",
            "secondary": "#8B3A2B",
            "background": "#FCFBF7",
            "accent": "#D4AF37",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
    ),
    "udaipur-blue-city": TemplateResponse(
        id="udaipur-blue-city",
        name="Udaipur Blue City",
        description="Periwinkle blue & antique gold Rajasthani jharokha arches, marigold garlands, mandap split ceremony & dark navy Polaroid carousel",
        preview_image="/assets/templates/udaipur-blue-city-preview.jpg",
        supported_languages=["hindi", "english", "bilingual"],
        supported_scene_types=["opening", "ganesh", "couple", "photos", "events", "details", "closing"],
        color_config={
            "primary": "#286fd1",
            "secondary": "#d4af37",
            "background": "#faf6ef",
            "accent": "#9bb7e8",
        },
        duration_config={},
        required_fields=["bride_name", "groom_name", "wedding_date", "venue_name"],
        optional_fields=["invitation_message", "events", "gallery"],
        is_available=True,
        category="Regional",
        featured=True,
    ),
}


def get_all_templates() -> List[TemplateResponse]:
    return list(TEMPLATES.values())


def get_template(template_id: str) -> Optional[TemplateResponse]:
    return TEMPLATES.get(template_id)