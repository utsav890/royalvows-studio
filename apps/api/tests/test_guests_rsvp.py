from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import io

from app.main import app
from app.core.database import Base, get_db


def _setup_test_client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app)


def test_guest_crud_duplicate_csv_publish_and_rsvp():
    client = _setup_test_client()

    # 1. Create project
    p_res = client.post(
        "/api/projects",
        json={"title": "Ananya & Aarav", "template_id": "royal-burgundy", "language": "bilingual"},
    )
    assert p_res.status_code == 201
    project_id = p_res.json()["id"]
    upd_res = client.put(
        f"/api/projects/{project_id}",
        json={"bride_name": "Ananya", "groom_name": "Aarav", "venue_name": "Taj Lake Palace"},
    )
    assert upd_res.status_code == 200

    # 2. Create guest (E.164 normalization & Immediate family category)
    g_res = client.post(
        f"/api/projects/{project_id}/guests",
        json={
            "name": "Meera Rathore",
            "phone_number": "+91 98765 43210",
            "category": "Immediate family",
            "group_name": "Bride Side",
            "personalized_greeting": "Can't wait to celebrate with you!",
        },
    )
    assert g_res.status_code == 201
    guest = g_res.json()
    assert guest["phone_number"] == "+919876543210"
    guest_id = guest["id"]
    token = guest["rsvp_token"]

    # 3. Prevent duplicate phone in same project
    dup_res = client.post(
        f"/api/projects/{project_id}/guests",
        json={"name": "Duplicate", "phone_number": "919876543210", "category": "Friends"},
    )
    assert dup_res.status_code == 409

    # 4. CSV import (1 new, 1 duplicate)
    csv_body = (
        "name,phone_number,category,group_name\n"
        "Meera Dup,919876543210,Family,Bride Side\n"
        "Rohan Kapoor,919123456789,Friends,College\n"
    )
    csv_res = client.post(
        f"/api/projects/{project_id}/guests/import-csv",
        files={"file": ("guests.csv", io.BytesIO(csv_body.encode("utf-8")), "text/csv")},
    )
    assert csv_res.status_code == 200
    assert csv_res.json()["imported"] == 1
    assert csv_res.json()["skipped_duplicates"] == 1

    # 5. Publish invitation
    pub_res = client.post(
        f"/api/projects/{project_id}/publish",
        json={"public_base_url": "https://royalvows.example.com"},
    )
    assert pub_res.status_code == 200
    slug = pub_res.json()["publish_slug"]
    assert pub_res.json()["public_url"] == f"https://royalvows.example.com/invite/{slug}"

    # 6. Public invitation accessibility (no private guest list exposed)
    inv_res = client.get(f"/api/public/invites/{slug}?t={token}")
    assert inv_res.status_code == 200
    inv_data = inv_res.json()
    assert inv_data["guest_name"] == "Meera Rathore"
    assert "guests" not in inv_data

    # 7. Message Studio & Preview (English + Hindi) + Prepare + Status + Token Revocation
    msg_save = client.post(
        f"/api/projects/{project_id}/messages",
        json={
            "name": "Hindi Invite",
            "language": "hindi",
            "message_body": "प्रिय {{guest_name}}, {{invitation_link}}",
            "is_default": True,
        },
    )
    assert msg_save.status_code == 201

    prev_res = client.post(
        f"/api/projects/{project_id}/messages/preview",
        json={"guest_id": guest_id, "message_body": "प्रिय {{guest_name}}, {{invitation_link}}"},
    )
    assert prev_res.status_code == 200
    assert "Meera Rathore" in prev_res.json()["rendered_message"]
    assert prev_res.json()["whatsapp_url"].startswith("https://wa.me/919876543210?text=")

    prep_res = client.post(
        f"/api/projects/{project_id}/invitations/prepare",
        json={"guest_ids": [guest_id]},
    )
    assert prep_res.status_code == 200
    assert guest_id in prep_res.json()["prepared_ids"]

    status_res = client.put(
        f"/api/projects/{project_id}/guests/{guest_id}/invitation-status",
        json={"invitation_status": "marked_sent"},
    )
    assert status_res.status_code == 200
    assert status_res.json()["sent_at"] is not None

    rev_res = client.post(f"/api/projects/{project_id}/guests/{guest_id}/revoke-token")
    assert rev_res.status_code == 200
    assert rev_res.json()["rsvp_token"] != token
    token = rev_res.json()["rsvp_token"]

    export_res = client.get(f"/api/projects/{project_id}/guests/export")
    assert export_res.status_code == 200
    assert "+919876543210" in export_res.text

    # 8. Public RSVP submission & dashboard stats
    rsvp_res = client.post(
        f"/api/public/invites/{slug}/rsvp",
        json={"guest_name": "Meera Rathore", "response": "yes", "attendee_count": 3, "token": token},
    )
    assert rsvp_res.status_code == 201

    list_res = client.get(f"/api/projects/{project_id}/guests")
    assert list_res.status_code == 200
    stats = list_res.json()["stats"]
    assert stats["total_invited"] == 2
    assert stats["confirmed_guests"] == 1
    assert stats["pending_responses"] == 1
    assert stats["total_expected_attendees"] == 3

    app.dependency_overrides.clear()
