from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache
from typing import Optional


class Settings(BaseSettings):
    APP_NAME: str = "Agentic Healthcare AI Service"
    DEBUG: bool = False
    PORT: int = 8000
    LOG_LEVEL: str = "INFO"

    MONGO_URI: str = "mongodb://localhost:27017/healthcare"
    MONGO_DB_NAME: str = "healthcare"

    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: str = "healthcare123"

    # LLM Provider: auto (Groq -> Ollama -> OpenAI -> rule-based) | groq | ollama | openai
    LLM_PROVIDER: str = "auto"
    LLM_TEMPERATURE: float = 0.1

    # Groq API (OpenAI-compatible)
    GROQ_API_KEY: Optional[str] = None
    GROQ_BASE_URL: str = "https://api.groq.com/openai/v1"
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    GROQ_WHISPER_MODEL: str = "whisper-large-v3-turbo"

    # Ollama Local LLM (OpenAI-compatible)
    OLLAMA_BASE_URL: str = "http://localhost:11434/v1"
    OLLAMA_MODEL: str = "llama3.2"

    # Optional OpenAI fallback
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_MODEL: str = "gpt-4o-mini"
    OPENAI_TEMPERATURE: float = 0.1

    API_GATEWAY_URL: str = "http://localhost:5000"
    INTERNAL_API_SECRET: Optional[str] = None
    REDIS_URL: str = "redis://localhost:6379"
    SECRET_KEY: str = "ai-service-secret-key-change-in-production"

    model_config = SettingsConfigDict(env_file=(".env", "../.env"), case_sensitive=True, extra="ignore")


@lru_cache()
def get_settings() -> Settings:
    return Settings()
