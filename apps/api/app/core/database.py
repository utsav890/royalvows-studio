from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from app.core.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in settings.DATABASE_URL else {},
    echo=settings.DEBUG,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    from app.models import project, media, event, render_job, guest, rsvp, message_template, slug_redirect  # noqa: F401
    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_columns()


def _ensure_sqlite_columns():
    """Safely add new columns to existing SQLite tables without dropping data."""
    if "sqlite" not in settings.DATABASE_URL:
        return
    migrations = [
        ("projects", "theme_config", "TEXT"),
        ("projects", "content_config", "TEXT"),
        ("projects", "project_type", "VARCHAR(20) NOT NULL DEFAULT 'website'"),
        ("projects", "publish_slug", "VARCHAR(120)"),
        ("projects", "is_published", "BOOLEAN NOT NULL DEFAULT 0"),
        ("projects", "public_base_url", "VARCHAR(500)"),
        ("projects", "publishing_status", "VARCHAR(30) NOT NULL DEFAULT 'draft'"),
        ("projects", "published_version", "INTEGER NOT NULL DEFAULT 0"),
        ("projects", "published_at", "DATETIME"),
        ("projects", "last_published_update_at", "DATETIME"),
        ("projects", "hosting_provider", "VARCHAR(50) NOT NULL DEFAULT 'manual_export'"),
        ("projects", "deployment_id", "VARCHAR(120)"),
        ("projects", "noindex", "BOOLEAN NOT NULL DEFAULT 0"),
        ("projects", "og_image_url", "VARCHAR(500)"),
        ("projects", "use_root_url", "BOOLEAN NOT NULL DEFAULT 1"),
        ("media", "section", "VARCHAR(50)"),
        ("events", "description", "TEXT"),
        ("guests", "sent_at", "DATETIME"),
        ("guests", "updated_at", "DATETIME"),
    ]
    with engine.begin() as conn:
        for table, col, col_type in migrations:
            existing = {row[1] for row in conn.exec_driver_sql(f"PRAGMA table_info({table})")}
            if col not in existing:
                conn.exec_driver_sql(f"ALTER TABLE {table} ADD COLUMN {col} {col_type}")