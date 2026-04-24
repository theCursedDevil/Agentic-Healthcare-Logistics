from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    APP_NAME: str = "Agentic Healthcare AI Service"
    DEBUG: bool = False
    PORT: int = 8000

    MONGO_URI: str = "mongodb://localhost:27017/healthcare"
    MONGO_DB_NAME: str = "healthcare"

    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: str = "healthcare123"

    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_TEMPERATURE: float = 0.1

    API_GATEWAY_URL: str = "http://localhost:5000"
    REDIS_URL: str = "redis://localhost:6379"
    SECRET_KEY: str = "ai-service-secret-key-change-in-production"

    class Config:
        env_file = ".env"
        case_sensitive = True


@lru_cache()
def get_settings() -> Settings:
    return Settings()
