"""
LLM Provider Factory — supports Groq API, local Ollama, and OpenAI fallback
via LangChain's OpenAI-compatible ChatOpenAI interface + Pydantic structured output.
"""
from typing import Type, TypeVar
from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from loguru import logger
from config import get_settings

T = TypeVar("T", bound=BaseModel)

_PLACEHOLDERS = ("", "gsk_your-groq-api-key", "sk-your-openai-key", "sk-your-openai-api-key-here")


def _is_real_key(key: str | None) -> bool:
    return bool(key and key.strip() and key.strip() not in _PLACEHOLDERS)


def get_active_provider_name() -> str:
    """Return the primary configured LLM provider name."""
    s = get_settings()
    pref = (s.LLM_PROVIDER or "auto").lower()
    if pref == "groq" and _is_real_key(s.GROQ_API_KEY):
        return "groq"
    if pref == "ollama" and s.OLLAMA_BASE_URL:
        return "ollama"
    if pref == "openai" and _is_real_key(s.OPENAI_API_KEY):
        return "openai"
    if pref == "auto":
        if _is_real_key(s.GROQ_API_KEY):
            return "groq"
        if s.OLLAMA_BASE_URL:
            return "ollama"
        if _is_real_key(s.OPENAI_API_KEY):
            return "openai"
    return "rule-based"


def get_llm_candidates() -> list[tuple[str, ChatOpenAI]]:
    """
    Build ordered (provider_name, ChatOpenAI) candidates according to LLM_PROVIDER.
    In 'auto' mode: Groq -> Ollama -> OpenAI.
    """
    s = get_settings()
    pref = (s.LLM_PROVIDER or "auto").lower()
    candidates: list[tuple[str, ChatOpenAI]] = []

    def add_groq():
        if _is_real_key(s.GROQ_API_KEY):
            candidates.append((
                "groq",
                ChatOpenAI(
                    model=s.GROQ_MODEL,
                    temperature=s.LLM_TEMPERATURE,
                    api_key=s.GROQ_API_KEY,
                    base_url=s.GROQ_BASE_URL,
                    timeout=15.0,
                    max_retries=1,
                ),
            ))

    def add_ollama():
        if s.OLLAMA_BASE_URL:
            candidates.append((
                "ollama",
                ChatOpenAI(
                    model=s.OLLAMA_MODEL,
                    temperature=s.LLM_TEMPERATURE,
                    api_key="ollama",
                    base_url=s.OLLAMA_BASE_URL,
                    timeout=10.0,
                    max_retries=0,
                ),
            ))

    def add_openai():
        if _is_real_key(s.OPENAI_API_KEY):
            candidates.append((
                "openai",
                ChatOpenAI(
                    model=s.OPENAI_MODEL,
                    temperature=s.OPENAI_TEMPERATURE,
                    api_key=s.OPENAI_API_KEY,
                    timeout=15.0,
                    max_retries=1,
                ),
            ))

    if pref == "groq":
        add_groq()
    elif pref == "ollama":
        add_ollama()
    elif pref == "openai":
        add_openai()
    elif pref == "auto":
        add_groq()
        add_ollama()
        add_openai()

    return candidates


def _strip_code_fences(raw: str) -> str:
    text = raw.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()
    return text


_GROQ_FALLBACK_MODEL = "openai/gpt-oss-120b"


def _parse_structured_result(schema_cls: Type[T], result) -> T | None:
    if isinstance(result, schema_cls):
        return result
    if isinstance(result, dict):
        return schema_cls.model_validate(result)
    return None


async def _invoke_once(schema_cls: Type[T], llm: ChatOpenAI, provider: str, messages: list) -> T:
    try:
        structured_llm = llm.with_structured_output(schema_cls)
        result = await structured_llm.ainvoke(messages)
        parsed = _parse_structured_result(schema_cls, result)
        if parsed is not None:
            return parsed
    except Exception as structured_err:
        if "model_not_found" in str(structured_err):
            raise
        logger.debug(f"{provider} structured_output failed ({structured_err}), trying JSON parse")
    raw_resp = await llm.ainvoke(messages)
    cleaned = _strip_code_fences(str(raw_resp.content))
    return schema_cls.model_validate_json(cleaned)


async def invoke_structured(schema_cls: Type[T], messages: list) -> tuple[T | None, str | None]:
    """
    Invoke LLM candidates in order with Pydantic structured output,
    falling back to raw JSON parsing for local Ollama models that lack tool-calling.
    Returns (parsed_model, provider_used) or (None, None) if all fail.
    """
    s = get_settings()
    for provider, llm in get_llm_candidates():
        try:
            return await _invoke_once(schema_cls, llm, provider, messages), provider
        except Exception as err:
            if provider == "groq" and "model_not_found" in str(err) and llm.model_name != _GROQ_FALLBACK_MODEL:
                try:
                    fallback_llm = ChatOpenAI(
                        model=_GROQ_FALLBACK_MODEL,
                        temperature=s.LLM_TEMPERATURE,
                        api_key=s.GROQ_API_KEY,
                        base_url=s.GROQ_BASE_URL,
                        timeout=15.0,
                        max_retries=1,
                    )
                    return await _invoke_once(schema_cls, fallback_llm, provider, messages), provider
                except Exception as fallback_err:
                    logger.warning(f"{provider} fallback model failed: {fallback_err}")
                    continue
            logger.warning(f"{provider} LLM invocation failed: {err}")
            continue
    return None, None
