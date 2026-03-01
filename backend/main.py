from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, settings, Base
import models  # noqa: F401 – ensure models are loaded before create_all
from routers import invoices, companies

# Create tables on startup (use Alembic in production)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Invoice Generator API",
    description="REST API for generating and managing invoices",
    version="1.0.0",
)

# ── CORS ─────────────────────────────────────────────────────────────────────
origins = [o.strip() for o in settings.ALLOWED_ORIGINS.split(",")]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(companies.router, prefix="/api")
app.include_router(invoices.router, prefix="/api")


@app.get("/health")
def health():
    return {"status": "ok"}
