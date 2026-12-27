from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import FileResponse

from .database import initialize_database

ROOT = Path(__file__).resolve().parents[2]
WEB_DIR = ROOT / "web"


@asynccontextmanager
async def lifespan(_app: FastAPI):
    initialize_database()
    yield


app = FastAPI(
    title="Damen POS Manager Pro",
    version="0.1.0",
    docs_url=None,
    redoc_url=None,
    lifespan=lifespan,
)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["127.0.0.1", "localhost", "testserver"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": "Damen POS Manager Pro", "version": "0.1.0"}


@app.get("/")
def home():
    return FileResponse(WEB_DIR / "index.html")
