"""Gemini first, then Grok (xAI) or Groq if Gemini fails."""

import logging
from functools import lru_cache

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import BaseMessage
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_openai import ChatOpenAI

from .config import settings

log = logging.getLogger("sza.llm")


# Includes hidden reasoning, so this is well above the length of a reply.
MAX_TOKENS = 2048


class LLMUnavailable(Exception):
    pass


def fallback() -> tuple[str, ChatOpenAI] | None:
    """The provider is chosen by key prefix, so a key is never sent to the wrong one."""
    for key in (settings.xai_api_key, settings.grok_api_key, settings.groq_api_key):
        if key.startswith("gsk_"):
            name, model, url = "groq", settings.groq_model, "https://api.groq.com/openai/v1"
            extra = (
                {"reasoning_effort": "low", "extra_body": {"include_reasoning": False}}
                if "gpt-oss" in model
                else {}
            )
        elif key.startswith("xai-"):
            name, model, url = "xai", settings.xai_model, "https://api.x.ai/v1"
            extra = {}
        elif key:
            log.warning("Ignoring a fallback key that is neither Groq (gsk_) nor xAI (xai-)")
            continue
        else:
            continue
        return name, ChatOpenAI(
            model=model,
            api_key=key,
            base_url=url,
            max_tokens=MAX_TOKENS,
            timeout=settings.llm_timeout,
            max_retries=1,
            **extra,
        )
    return None


@lru_cache
def providers() -> tuple[tuple[str, BaseChatModel], ...]:
    """Every configured model, in the order they should be tried."""
    found: list[tuple[str, BaseChatModel]] = []
    if settings.gemini_api_key:
        gemini = ChatGoogleGenerativeAI(
            model=settings.gemini_model,
            google_api_key=settings.gemini_api_key,
            max_output_tokens=MAX_TOKENS,
            timeout=settings.llm_timeout,
            max_retries=1,
        )
        found.append(("gemini", gemini))
    if second := fallback():
        found.append(second)
    return tuple(found)


def complete(messages: list[BaseMessage]) -> tuple[str, str]:
    """Return (text, "provider/model that answered"). Raises LLMUnavailable if all fail."""
    for name, model in providers():
        try:
            reply = model.invoke(messages)
            text = reply.text.strip() if isinstance(reply.text, str) else reply.text().strip()
            if text:
                # Providers can reroute retired models, so record what they report.
                served = reply.response_metadata.get("model_name", "unknown")
                return text, f"{name}/{served}"
            log.warning("%s returned an empty reply", name)
        except Exception as error:  # any provider failure should try the next one
            log.warning("%s failed: %s: %s", name, type(error).__name__, str(error)[:300])
    raise LLMUnavailable("No language model is configured or responding")
