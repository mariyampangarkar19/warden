from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from warden import __version__
from warden.api import dashboard, gateway
from warden.config import get_settings
from warden.db import init_db
from warden.guards.policy import load_policies


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    app.state.policies = load_policies(get_settings().policy_dir)
    yield


app = FastAPI(title="Warden", version=__version__, lifespan=lifespan,
              description="Governance and reliability layer for AI agents")
app.add_middleware(CORSMiddleware, allow_origins=get_settings().cors_origins,
                   allow_methods=["*"], allow_headers=["*"])
app.include_router(gateway.router)
app.include_router(dashboard.router)


@app.get("/health")
def health():
    return {"ok": True, "version": __version__, "policies": sorted(app.state.policies)}
