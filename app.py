"""Serve the public study notebook; the API does not store personal notes."""
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

PUBLIC = Path(__file__).resolve().parent / "docs"
app = FastAPI(title="臨床心理の学習室", docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/health")
def health() -> dict[str, str]:
    """Used by hosts to verify the ASGI application is serving."""
    return {"status": "ok", "service": "clinical-study"}


app.mount("/", StaticFiles(directory=PUBLIC, html=True), name="study")
