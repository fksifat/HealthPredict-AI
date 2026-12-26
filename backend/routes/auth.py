import re
import secrets
from threading import BoundedSemaphore
from time import time
from uuid import uuid4

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, SecretStr
from sqlalchemy.exc import IntegrityError

from backend import database
from backend.config import settings
from backend.database import Credentials, session_digest
from backend.models import Account, LoginSession

router = APIRouter(prefix="/auth", tags=["Accounts"])
hasher = PasswordHasher()
# Bound concurrent memory use from password hashing on a local machine.
hash_slots = BoundedSemaphore(2)
dummy_hash = hasher.hash(secrets.token_urlsafe(32))


class Login(BaseModel):
    username: str
    password: SecretStr


class SessionResponse(BaseModel):
    owner: str
    token: str
    expires_in: int


def start_session(db, account):
    token = "hp_" + secrets.token_urlsafe(32)
    now = int(time())
    lifetime = 8 * 3600
    db.query(LoginSession).filter(LoginSession.expires <= now).delete()
    db.add(
        LoginSession(
            digest=session_digest(token), account_id=account.id, expires=now + lifetime
        )
    )
    db.commit()
    return SessionResponse(owner=account.username, token=token, expires_in=lifetime)


@router.post("/signup", status_code=201)
def signup(login: Login) -> SessionResponse:
    name = login.username.strip().lower()
    password = login.password.get_secret_value()
    if not re.fullmatch(r"[a-z0-9_]{3,32}", name):
        raise HTTPException(
            400, "Use 3–32 letters, numbers or underscores for your username."
        )
    if not 12 <= len(password) <= 128 or not password.strip():
        raise HTTPException(400, "Choose a password of 12–128 characters.")
    unavailable = HTTPException(409, "That username is taken. Choose another.")
    if name in {"owner", *(key.lower() for key in settings.APP_KEYS)}:
        raise unavailable
    with hash_slots:
        account = Account(
            id="user:" + uuid4().hex, username=name, password_hash=hasher.hash(password)
        )
    with database.SessionLocal() as db:
        db.add(account)
        try:
            db.flush()
        except IntegrityError:
            raise unavailable from None
        return start_session(db, account)


@router.post("/signin")
def signin(login: Login) -> SessionResponse:
    with hash_slots, database.SessionLocal() as db:
        account = (
            db.query(Account).filter_by(username=login.username.strip().lower()).first()
        )
        try:
            hasher.verify(
                account.password_hash if account else dummy_hash,
                login.password.get_secret_value(),
            )
        except VerifyMismatchError:
            raise HTTPException(401, "Incorrect username or password.") from None
        if not account:
            raise HTTPException(401, "Incorrect username or password.")
        return start_session(db, account)


@router.post("/signout", status_code=204)
def signout(credentials: Credentials):
    with database.SessionLocal() as db:
        db.query(LoginSession).filter(
            LoginSession.digest == session_digest(credentials.credentials)
        ).delete()
        db.commit()
