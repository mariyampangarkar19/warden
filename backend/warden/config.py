from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All settings come from env vars prefixed WARDEN_ (or a .env file)."""

    model_config = SettingsConfigDict(env_prefix="WARDEN_", env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./warden.db"
    llm_provider: str = "stub"  # "stub" | "anthropic"
    llm_model: str = "claude-haiku-5-5"
    policy_dir: Path = Path(__file__).resolve().parent.parent / "policies"
    cors_origins: list[str] = ["http://localhost:5173"]
    # Shared keys. Empty means open (fine on your laptop, never on a server).
    agent_key: str = ""  # agents send it as X-Warden-Key on every /v1 call
    reviewer_key: str = ""  # required to approve or reject a held action


@lru_cache
def get_settings() -> Settings:
    return Settings()
