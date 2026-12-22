import os
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    # SZA_ENV_FILE can point at an existing file that already holds the keys.
    model_config = SettingsConfigDict(
        env_file=os.environ.get("SZA_ENV_FILE", ROOT / ".env"), extra="ignore"
    )

    database_url: str = "postgresql://sza:sza_local_dev@localhost:5433/sza"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    # The names are easy to mix up, so the key's prefix decides which provider it is for.
    grok_api_key: str = ""
    xai_api_key: str = ""
    groq_api_key: str = ""
    xai_model: str = "grok-4.7"
    groq_model: str = "openai/gpt-oss-120b"
    llm_timeout: float = 10  # Gemini rejects anything shorter

    # Both run locally through ONNX, so retrieval needs no API key.
    embed_model: str = "BAAI/bge-small-en-v1.5"
    embed_dim: int = 384
    rerank_model: str = "Xenova/ms-marco-MiniLM-L-6-v2"
    model_cache: str = str(ROOT / ".models")

    candidates: int = 20
    top_k: int = 5

    history_turns: int = 4
    history_days: int = 30
    requests_per_minute: int = 15
    allowed_origins: str = "http://localhost:5173,http://localhost:5174"


settings = Settings()
