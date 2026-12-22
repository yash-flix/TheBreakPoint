"""Hybrid search: BM25 and vector search, fused by rank, then reranked."""

import re
import threading

import snowballstemmer
from rank_bm25 import BM25Okapi

from .config import settings
from .db import pool
from .models import embedder, reranker

RRF_K = 60
STOPWORDS = set(
    "a an and are as at be by can could do does for from how i if in is it me my of on or our"
    " so that the their there this to us was we what when where which who will with would you your".split()
)
_stem = snowballstemmer.stemmer("english").stemWords


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return _stem([w for w in words if w not in STOPWORDS])


def chunk_text(chunk: dict) -> str:
    return f"{chunk['title']}: {chunk['heading']}\n{chunk['body']}"


class BM25Index:
    """BM25 over the chunks in Postgres, rebuilt when the stored document changes.

    Postgres' built-in full-text ranking is not BM25, and extensions that add it are
    not available on most managed hosts. The corpus is small enough to hold in memory.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._version: tuple | None = None
        self._ids: list[int] = []
        self._bm25: BM25Okapi | None = None

    def search(self, conn, query: str, limit: int) -> list[int]:
        rows = conn.execute("SELECT source, fingerprint, ingested_at FROM documents").fetchall()
        version = tuple(sorted(tuple(r.values()) for r in rows))
        with self._lock:
            if version != self._version:
                chunks = conn.execute("SELECT id, title, heading, body FROM chunks").fetchall()
                self._ids = [c["id"] for c in chunks]
                self._bm25 = BM25Okapi([tokenize(chunk_text(c)) for c in chunks]) if chunks else None
                self._version = version
            ids, bm25 = self._ids, self._bm25
        if bm25 is None:
            return []
        scores = bm25.get_scores(tokenize(query))
        ranked = sorted(zip(scores, ids), reverse=True)[:limit]
        return [chunk_id for score, chunk_id in ranked if score > 0]


bm25_index = BM25Index()


def vector_search(conn, query: str, limit: int) -> list[int]:
    # An exact scan: faster and more accurate than an ANN index at this size.
    vector = next(iter(embedder().query_embed(query)))
    rows = conn.execute(
        "SELECT id FROM chunks ORDER BY embedding <=> %s LIMIT %s", (vector, limit)
    ).fetchall()
    return [r["id"] for r in rows]


def fuse(*rankings: list[int]) -> list[int]:
    """Reciprocal rank fusion: combines rankings whose raw scores aren't comparable."""
    scores: dict[int, float] = {}
    for ranking in rankings:
        for rank, chunk_id in enumerate(ranking, 1):
            scores[chunk_id] = scores.get(chunk_id, 0) + 1 / (RRF_K + rank)
    return sorted(scores, key=scores.__getitem__, reverse=True)


def retrieve(queries: list[str]) -> list[dict]:
    """The candidate chunks, best first, with their rank in each search."""
    n = settings.candidates
    with pool.connection() as conn:
        rankings = [
            search(conn, query, n)
            for query in queries
            for search in (bm25_index.search, vector_search)
        ]
        ids = fuse(*rankings)[:n]
        rows = conn.execute(
            "SELECT id, page, title, heading, body FROM chunks WHERE id = ANY(%s)", (ids,)
        ).fetchall()
    by_id = {r["id"]: r for r in rows}
    return [
        {
            **by_id[i],
            "ranks": [r.index(i) + 1 for r in rankings if i in r],
        }
        for i in ids
        if i in by_id
    ]


def rerank(query: str, chunks: list[dict]) -> list[dict]:
    """Keep the best chunks, using a cross-encoder's ranking alongside the searches'.

    On evaluate.py, letting the cross-encoder decide alone did worse than fusing them.
    """
    if not chunks:
        return []
    scores = reranker().rerank(query, [f"{c['heading']}\n{c['body']}" for c in chunks])
    ordered = sorted(zip(scores, range(len(chunks))), reverse=True)
    scored = [
        {**chunks[i], "score": sum(1 / (RRF_K + r) for r in [rank, *chunks[i]["ranks"]])}
        for rank, (_, i) in enumerate(ordered, 1)
    ]
    return sorted(scored, key=lambda c: c["score"], reverse=True)[: settings.top_k]
