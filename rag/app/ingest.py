"""Parse, embed and store the knowledge base. Run with: uv run python -m app.ingest"""

import hashlib
import sys

from .chunking import PDF_NAME, load_chunks
from .config import ROOT, settings
from .db import open_db, pool
from .models import embedder

SOURCE = "knowledge-base"


def ingest(force: bool = False) -> str:
    if not (ROOT / "data" / PDF_NAME).exists():
        return f"No {PDF_NAME} here, so using the chunks already in the database."

    chunks = load_chunks(ROOT / "data")
    fingerprint = hashlib.sha256(
        "\0".join([settings.embed_model, *(f"{c.page}|{c.text}" for c in chunks)]).encode()
    ).hexdigest()

    with pool.connection() as conn:
        row = conn.execute(
            "SELECT fingerprint FROM documents WHERE source = %s", (SOURCE,)
        ).fetchone()
        if row and row["fingerprint"] == fingerprint and not force:
            return f"Unchanged: {len(chunks)} chunks already stored."

    vectors = list(embedder().embed([c.text for c in chunks]))

    # One transaction, so readers see the old version or the new one, never a mix.
    with pool.connection() as conn, conn.cursor() as cur:
        cur.execute("DELETE FROM documents WHERE source = %s", (SOURCE,))
        cur.execute(
            "INSERT INTO documents (source, fingerprint) VALUES (%s, %s)", (SOURCE, fingerprint)
        )
        cur.executemany(
            "INSERT INTO chunks (source, page, title, heading, body, embedding)"
            " VALUES (%s, %s, %s, %s, %s, %s)",
            [(SOURCE, c.page, c.title, c.heading, c.body, v) for c, v in zip(chunks, vectors)],
        )
    return f"Stored {len(chunks)} chunks."


if __name__ == "__main__":
    open_db()
    print(ingest(force="--force" in sys.argv))
    pool.close()
