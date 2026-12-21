import secrets
from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from backend.config import settings

engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True, hide_parameters=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)
Base = declarative_base()


def current_owner(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(HTTPBearer())],
):
    token = credentials.credentials
    if token.isascii():
        for owner, key in settings.APP_KEYS.items():
            if secrets.compare_digest(key.get_secret_value(), token):
                return owner
    raise HTTPException(401, "Invalid access key")


Owner = Annotated[str, Depends(current_owner)]


def get_db(owner: Owner):
    with SessionLocal(info={"owner": owner}) as db:
        yield db


Database = Annotated[Session, Depends(get_db)]


def records(db, model):
    return db.query(model).filter(model.owner == db.info["owner"])


def init_db():
    import backend.models  # noqa: F401

    Base.metadata.create_all(engine)
    with engine.begin() as conn:
        for table in Base.metadata.sorted_tables:
            columns = inspect(conn).get_columns(table.name)
            if not any(c["name"] == "owner" for c in columns):
                conn.execute(
                    text(
                        f"ALTER TABLE {table.name} ADD COLUMN owner VARCHAR(64) NOT NULL DEFAULT 'owner'"
                    )
                )
