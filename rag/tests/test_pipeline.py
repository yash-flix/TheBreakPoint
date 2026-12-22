"""End-to-end through the real API, graph, search and database, with a fake language model."""

import uuid

import psycopg
import pytest
from fastapi.testclient import TestClient

from app import db, llm, main
from app.config import settings

try:
    psycopg.connect(settings.database_url, connect_timeout=2).close()
except psycopg.OperationalError:
    pytest.skip("database is not running", allow_module_level=True)


@pytest.fixture(scope="module")
def client():
    with TestClient(main.app) as c:
        yield c


@pytest.fixture
def session():
    value = str(uuid.uuid4())
    yield value
    with db.pool.connection() as conn:
        conn.execute("DELETE FROM messages WHERE session_id = %s", (value,))


def test_conversation_is_stored_and_used_for_follow_ups(client, session, monkeypatch):
    prompts = []

    def fake(messages):
        prompts.append(messages)
        rewriting = "standalone search query" in messages[0].content
        return ("How much does it cost pricing estimate" if rewriting else "An answer."), "fake/m"

    monkeypatch.setattr(llm, "complete", fake)

    first = client.post("/chat", json={"session_id": session, "message": "Do you build WhatsApp bots?"})
    assert first.status_code == 200
    assert len(first.json()["sources"]) == settings.top_k
    assert len(prompts) == 1  # no rewrite on a first message

    second = client.post("/chat", json={"session_id": session, "message": "how much is it?"})
    assert "How much does it cost?" in [s["heading"] for s in second.json()["sources"]]
    assert len(prompts) == 3
    assert [m.content for m in prompts[2][1:]] == [
        "Do you build WhatsApp bots?",
        "An answer.",
        "how much is it?",
    ]

    with db.pool.connection() as conn:
        rows = conn.execute(
            "SELECT question, search_query FROM messages WHERE session_id = %s ORDER BY id", (session,)
        ).fetchall()
    assert rows[1] == {
        "question": "how much is it?",
        "search_query": "How much does it cost pricing estimate",
    }


def test_model_outage_returns_503_and_stores_nothing(client, session, monkeypatch):
    monkeypatch.setattr(llm, "providers", lambda: ())
    reply = client.post("/chat", json={"session_id": session, "message": "hello"})
    assert reply.status_code == 503
    with db.pool.connection() as conn:
        count = conn.execute(
            "SELECT count(*) AS n FROM messages WHERE session_id = %s", (session,)
        ).fetchone()["n"]
    assert count == 0


@pytest.mark.parametrize("message", ["", "   ", "x" * 501])
def test_rejects_bad_messages(client, session, message):
    reply = client.post("/chat", json={"session_id": session, "message": message})
    assert reply.status_code == 422


def test_rate_limit(client, session, monkeypatch):
    monkeypatch.setattr(llm, "complete", lambda _: ("ok", "fake/m"))
    monkeypatch.setattr(settings, "requests_per_minute", 2)
    main._hits.clear()
    codes = [
        client.post("/chat", json={"session_id": session, "message": "hi"}).status_code
        for _ in range(3)
    ]
    main._hits.clear()
    assert codes == [200, 200, 429]
