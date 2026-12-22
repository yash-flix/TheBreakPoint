import pytest
from langchain_core.messages import AIMessage, HumanMessage

from app import llm
from app.chunking import PDF_NAME, apply_exclusions, load_chunks
from app.config import ROOT, settings
from app.retrieval import fuse


needs_pdf = pytest.mark.skipif(
    not (ROOT / "data" / PDF_NAME).exists(), reason="the knowledge base PDF is not in git"
)


@needs_pdf
def test_faq_question_stays_with_its_answer():
    chunk = next(c for c in load_chunks(ROOT / "data") if c.heading == "How much does it cost?")
    assert chunk.page == 17
    assert chunk.body == (
        "There is no fixed price here. The team scopes the workflow, integrations and support"
        " needs before giving an estimate."
    )


@needs_pdf
def test_statements_about_the_old_sza_are_not_searchable():
    text = " ".join(c.text for c in load_chunks(ROOT / "data"))
    for stale in ("rules-based website guide", "matched in your browser", "not sent or saved", "PR #13"):
        assert stale not in text


@needs_pdf
def test_changed_pdf_fails_instead_of_leaking_excluded_sections():
    with pytest.raises(ValueError):
        apply_exclusions(load_chunks(ROOT / "data"))


def test_fusion_prefers_chunks_found_by_both_searches():
    assert fuse([1, 2, 3], [4, 2, 5])[0] == 2


class Fake:
    def __init__(self, reply):
        self.reply = reply

    def invoke(self, _):
        if isinstance(self.reply, Exception):
            raise self.reply
        return AIMessage(self.reply, response_metadata={"model_name": "m"})


@pytest.mark.parametrize("bad", [TimeoutError("slow"), "", "  "])
def test_falls_back_when_the_main_model_fails_or_is_empty(monkeypatch, bad):
    monkeypatch.setattr(llm, "providers", lambda: (("gemini", Fake(bad)), ("xai", Fake("hi"))))
    assert llm.complete([HumanMessage("q")]) == ("hi", "xai/m")


def test_raises_when_every_model_fails(monkeypatch):
    monkeypatch.setattr(llm, "providers", lambda: (("gemini", Fake(TimeoutError())),))
    with pytest.raises(llm.LLMUnavailable):
        llm.complete([HumanMessage("q")])


@pytest.mark.parametrize("key, host", [("gsk_x", "api.groq.com"), ("xai-x", "api.x.ai")])
def test_fallback_key_only_goes_to_its_own_provider(monkeypatch, key, host):
    for field in ("xai_api_key", "groq_api_key", "grok_api_key"):
        monkeypatch.setattr(settings, field, "")
    monkeypatch.setattr(settings, "grok_api_key", key)
    assert host in llm.fallback()[1].openai_api_base
