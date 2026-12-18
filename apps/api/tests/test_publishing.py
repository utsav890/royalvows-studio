from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import io
import zipfile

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


def _create_ready_project(client: TestClient, title: str, bride: str, groom: str, venue: str = "Udaipur Palace", wedding_date: str = "2027-02-14"):
    p = client.post("/api/projects", json={"title": title}).json()
    res = client.put(
        f"/api/projects/{p['id']}",
        json={
            "bride_name": bride,
            "groom_name": groom,
            "venue_name": venue,
            "wedding_date": wedding_date,
        },
    )
    assert res.status_code == 200
    return res.json()


def test_slug_generation_collisions_and_reserved_slugs():
    client = _setup_test_client()

    p1 = _create_ready_project(client, "Ananya & Aarav", "Ananya", "Aarav")
    p2 = _create_ready_project(client, "Ananya & Aarav 2", "Ananya", "Aarav")

    # Auto slug from couple names
    res1 = client.post(f"/api/projects/{p1['id']}/publish", json={})
    assert res1.status_code == 200
    assert res1.json()["publish_slug"] == "ananya-aarav"
    assert res1.json()["hosting_configured"] is False
    assert res1.json()["public_url"] is None

    # Collision appends suffix
    res2 = client.post(f"/api/projects/{p2['id']}/publish", json={})
    assert res2.status_code == 200
    assert res2.json()["publish_slug"] == "ananya-aarav-2"

    # Reserved slug rejected
    bad = client.post(f"/api/projects/{p1['id']}/publish", json={"slug": "admin"})
    assert bad.status_code == 400


def test_slug_customization_redirect_and_unpublish():
    client = _setup_test_client()

    p = _create_ready_project(client, "Priya & Rahul", "Priya", "Rahul")

    res1 = client.post(
        f"/api/projects/{p['id']}/publish",
        json={"public_base_url": "https://weddings.example.com", "noindex": True},
    )
    assert res1.status_code == 200
    data1 = res1.json()
    assert data1["publish_slug"] == "priya-rahul"
    assert data1["public_url"] == "https://weddings.example.com/invite/priya-rahul"
    assert data1["published_version"] == 1
    assert data1["noindex"] is True

    # Update slug & increment version
    res2 = client.put(
        f"/api/projects/{p['id']}/publish",
        json={"slug": "priya-weds-rahul", "public_base_url": "https://weddings.example.com"},
    )
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["publish_slug"] == "priya-weds-rahul"
    assert data2["published_version"] == 2

    # Old slug still resolves via SlugRedirect
    old_invite = client.get("/api/public/invites/priya-rahul")
    assert old_invite.status_code == 200
    assert old_invite.json()["project"]["publish_slug"] == "priya-weds-rahul"

    # Published list includes the project
    listed = client.get("/api/published")
    assert listed.status_code == 200
    assert any(item["project_id"] == p["id"] for item in listed.json())

    # Unpublish marks unpublished and blocks public invite
    unpub = client.post(f"/api/projects/{p['id']}/unpublish")
    assert unpub.status_code == 200
    assert unpub.json()["is_published"] is False
    assert unpub.json()["publishing_status"] == "unpublished"

    after_unpub = client.get("/api/public/invites/priya-weds-rahul")
    assert after_unpub.status_code == 404


def test_static_export_html_zip_and_qr_codes():
    client = _setup_test_client()

    p = _create_ready_project(client, "Utsav & Shreya", "Shreya", "Utsav", venue="City Palace", wedding_date="2027-02-14")

    # Publish without public URL -> QR code must reject unverified local URLs
    pub = client.post(f"/api/projects/{p['id']}/publish", json={"noindex": True})
    assert pub.status_code == 200
    qr_fail = client.get(f"/api/projects/{p['id']}/qr-code?format=png")
    assert qr_fail.status_code == 400

    # Export standalone HTML
    html_res = client.get(f"/api/projects/{p['id']}/export?format=html")
    assert html_res.status_code == 200
    html_text = html_res.text
    assert "Shreya" in html_text
    assert "Utsav" in html_text
    assert '<meta name="robots" content="noindex, nofollow"' in html_text
    # Ensure no creator controls or RSVP UI exist in standalone guest export
    assert "RSVP" not in html_text
    assert "Guest Management" not in html_text

    # Export ZIP archive and inspect contents
    zip_res = client.get(f"/api/projects/{p['id']}/export?format=zip")
    assert zip_res.status_code == 200
    with zipfile.ZipFile(io.BytesIO(zip_res.content), "r") as zf:
        names = set(zf.namelist())
        assert {"index.html", "styles.css", "app.js"}.issubset(names)
        zip_index = zf.read("index.html").decode("utf-8")
        assert 'href="styles.css"' in zip_index
        assert 'src="app.js"' in zip_index

    # Configure real public URL -> QR code PNG & SVG succeed
    client.put(
        f"/api/projects/{p['id']}/publish",
        json={"public_base_url": "https://invites.royalvows.org"},
    )
    qr_png = client.get(f"/api/projects/{p['id']}/qr-code?format=png&size=800&frame=true")
    assert qr_png.status_code == 200
    assert qr_png.headers["content-type"] == "image/png"
    assert qr_png.content[:8] == b"\x89PNG\r\n\x1a\n"

    qr_svg = client.get(f"/api/projects/{p['id']}/qr-code?format=svg&fg=%23520D20&bg=%23FBF7F0")
    assert qr_svg.status_code == 200
    assert "image/svg+xml" in qr_svg.headers["content-type"]
    assert "<svg" in qr_svg.text
