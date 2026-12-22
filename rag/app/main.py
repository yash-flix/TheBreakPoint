import logging
import threading
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from uuid import UUID

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import llm
from .config import settings
from .db import open_db, pool, purge_old_messages
from .graph import pipeline
from .ingest import ingest
from .models import embedder, reranker

logging.basicConfig(level=logging.INFO)
logging.getLogger("httpx").setLevel(logging.WARNING)
log = logging.getLogger("sza")


def purge_daily(stop: threading.Event) -> None:
    while True:
        try:
            log.info("Purged %d expired messages", purge_old_messages())
        except Exception:
            log.exception("Purging old messages failed")
        if stop.wait(86400):
            return


@asynccontextmanager
async def lifespan(_: FastAPI):
    open_db()
    log.info(ingest())
    # Load now rather than on the first visitor's question.
    embedder()
    reranker()
    names = [name for name, _ in llm.providers()]
    log.info("Language models: %s", ", ".join(names) or "NONE - set keys in rag/.env")
    stop = threading.Event()
    threading.Thread(target=purge_daily, args=(stop,), daemon=True).start()
    yield
    stop.set()
    pool.close()


app = FastAPI(title="Sza RAG", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.allowed_origins.split(",") if o.strip()],
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)

_hits: dict[str, deque] = defaultdict(deque)
_hits_lock = threading.Lock()


def rate_limit(client: str) -> None:
    """Per-client limit, so one visitor can't run up the model bill."""
    now = time.monotonic()
    with _hits_lock:
        for key in [k for k, q in _hits.items() if q[-1] < now - 60]:
            del _hits[key]
        hits = _hits[client]
        while hits and hits[0] < now - 60:
            hits.popleft()
        if len(hits) >= settings.requests_per_minute:
            raise HTTPException(429, "Too many messages. Please wait a minute.")
        hits.append(now)


class ChatRequest(BaseModel):
    session_id: UUID
    message: str = Field(min_length=1, max_length=500, pattern=r"\S")


class Source(BaseModel):
    page: int | None
    heading: str
    score: float


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source]
    model: str


@app.post("/chat")
def chat(body: ChatRequest, request: Request) -> ChatResponse:
    # Behind Render every request comes from its proxy. Cloudflare sets this header there
    # and visitors can't forge it, unlike X-Forwarded-For.
    client = request.headers.get("cf-connecting-ip") or (request.client and request.client.host)
    rate_limit(client or "unknown")
    try:
        result = pipeline.invoke(
            {"session_id": str(body.session_id), "question": body.message.strip()}
        )
    except llm.LLMUnavailable:
        raise HTTPException(503, "Sza can't answer right now.")
    return ChatResponse(answer=result["answer"], sources=result["chunks"], model=result["model"])


@app.get("/health")
def health() -> dict:
    with pool.connection() as conn:
        chunks = conn.execute("SELECT count(*) AS n FROM chunks").fetchone()["n"]
    names = [name for name, _ in llm.providers()]
    return {"status": "ok" if chunks and names else "degraded", "chunks": chunks, "models": names}
