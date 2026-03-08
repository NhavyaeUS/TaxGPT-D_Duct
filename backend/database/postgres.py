"""
PostgreSQL connection and session (optional).
When DATABASE_URL is not set, app uses in-memory stores.
"""
from contextlib import contextmanager
from typing import Generator, Optional

from backend.config import settings

# Lazy SQLAlchemy setup only if DATABASE_URL is set
_engine = None
_session_factory = None


def get_engine():
    global _engine
    if _engine is None and settings.database_url:
        from sqlalchemy import create_engine
        _engine = create_engine(settings.database_url, pool_pre_ping=True)
    return _engine


@contextmanager
def session_scope() -> Generator:
    """Provide a transactional scope (when DB is configured)."""
    if not settings.database_url:
        yield None
        return
    from sqlalchemy.orm import sessionmaker
    engine = get_engine()
    if engine is None:
        yield None
        return
    Session = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
    session = Session()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        session.close()
