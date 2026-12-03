from collections.abc import Generator


from sqlalchemy import URL, create_engine, make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from core.config import settings


def _database_url() -> URL:
    direct_url = settings.DATABASE_URL
    if direct_url:
        return make_url(direct_url)

    query = {}
    if settings.DB_SSLMODE:
        query["sslmode"] = settings.DB_SSLMODE

    return URL.create(
        "postgresql+psycopg",
        username=settings.DB_USER,
        password=settings.DB_PASSWORD,
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        database=settings.DB_NAME,
        query=query,
    )


engine = create_engine(
    _database_url(),
    echo=False,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
