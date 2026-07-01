import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app import models  # noqa: E402,F401
from app.database import Base, engine  # noqa: E402
from app.routers import (  # noqa: E402
    analytics,
    campaigns,
    content,
    copilot,
    demo,
    experiments,
    leads,
    memory,
    referrals,
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="ClearTraction API", version="0.1.0")

origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(leads.router)
app.include_router(campaigns.router)
app.include_router(content.router)
app.include_router(analytics.router)
app.include_router(copilot.router)
app.include_router(referrals.router)
app.include_router(experiments.router)
app.include_router(memory.router)
app.include_router(demo.router)


@app.get("/health")
def health():
    return {"status": "ok"}
