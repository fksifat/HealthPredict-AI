from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from backend.config import settings
from backend.database import Database, engine, init_db
from backend.routes import auth, chat, dashboard, medicines, reports, symptoms


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield
    engine.dispose()


app = FastAPI(title=settings.PROJECT_NAME, version=settings.VERSION, lifespan=lifespan)


@app.exception_handler(RequestValidationError)
async def invalid_request(request: Request, exc: RequestValidationError):
    # Validation errors can include the full password or medical record in "input".
    errors = [
        {key: error[key] for key in ("loc", "msg", "type")} for error in exc.errors()
    ]
    return JSONResponse({"detail": errors}, status_code=422)


@app.middleware("http")
async def request_limits(request: Request, call_next):
    if request.method == "POST":
        length = request.headers.get("content-length", "")
        if not length.isdecimal() or "transfer-encoding" in request.headers:
            return JSONResponse({"detail": "Content length required"}, 411)
        limit = (
            (settings.MAX_FILE_SIZE_MB + 1) * 1024**2
            if request.url.path.endswith(("/reports/analyze", "/reports/preview"))
            else 65536
        )
        if len(length) > 10 or int(length) > limit:
            return JSONResponse({"detail": "Request too large"}, 413)
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-store"
    return response


for module in (auth, symptoms, reports, chat, dashboard, medicines):
    app.include_router(module.router, prefix=settings.API_PREFIX)


@app.get("/api/account")
def account(db: Database):
    from backend.models import Account

    owner = db.info["owner"]
    if owner.startswith("user:"):
        owner = db.get(Account, owner).username
    return {"owner": owner}


@app.get("/api/health")
def health_check():
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except SQLAlchemyError:
        return JSONResponse({"status": "unavailable"}, 503)
    return {"status": "healthy", "version": settings.VERSION, "database": "connected"}


@app.get("/")
def root():
    return {"message": settings.PROJECT_NAME, "docs": "/docs", "health": "/api/health"}
