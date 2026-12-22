from pgvector.psycopg import register_vector
from psycopg.rows import dict_row
from psycopg_pool import ConnectionPool

from .config import settings

SCHEMA = f"""
CREATE TABLE IF NOT EXISTS documents (
    source       text PRIMARY KEY,
    fingerprint  text NOT NULL,
    ingested_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS chunks (
    id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source     text NOT NULL REFERENCES documents(source) ON DELETE CASCADE,
    page       int,
    title      text NOT NULL,
    heading    text NOT NULL,
    body       text NOT NULL,
    embedding  vector({settings.embed_dim}) NOT NULL
);
CREATE TABLE IF NOT EXISTS messages (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id  uuid NOT NULL,
    question    text NOT NULL,
    search_query text NOT NULL,
    answer      text NOT NULL,
    chunk_refs  jsonb NOT NULL,
    model       text NOT NULL,
    latency_ms  int NOT NULL,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_session ON messages (session_id, id);
CREATE INDEX IF NOT EXISTS messages_created ON messages (created_at);
"""

pool = ConnectionPool(
    settings.database_url,
    min_size=1,
    max_size=8,
    open=False,
    kwargs={"row_factory": dict_row},
    configure=register_vector,
    check=ConnectionPool.check_connection,  # replace connections lost to a restart
)


def open_db() -> None:
    """Create the schema, then open the pool (whose connections need the vector type)."""
    import psycopg

    with psycopg.connect(settings.database_url) as conn:
        conn.execute("CREATE EXTENSION IF NOT EXISTS vector")
        conn.execute(SCHEMA)
    pool.open(wait=True, timeout=15)


def purge_old_messages() -> int:
    with pool.connection() as conn:
        return conn.execute(
            "DELETE FROM messages WHERE created_at < now() - make_interval(days => %s)",
            (settings.history_days,),
        ).rowcount
