# Sza RAG service

Answers questions in the website chat from `data/knowledge-base.pdf`.

## Architecture

```
INGEST (at startup, skipped if nothing changed)
  knowledge-base.pdf + supplement.md
    -> one chunk per section or FAQ pair, minus excluded sections   chunking.py
    -> embeddings (bge-small, local)                                models.py
    -> Postgres + pgvector                                          ingest.py

CHAT  POST /chat {session_id, message}                              main.py
  LangGraph                                                         graph.py
    load_history   last 4 turns from Postgres
    rewrite        only for follow-ups: "how much is it?" -> full question
    retrieve       BM25 top 20 + vector top 20 -> fused top 20      retrieval.py
                   (follow-ups search both wordings)
    rerank         cross-encoder (local), fused with the search ranks -> top 5
    generate       Gemini, then Grok (xAI) or Groq if it fails      llm.py
    save           question, answer, chunks, model, latency
```

Postgres tables: `documents`, `chunks` (text and vectors) and `messages` (conversations,
deleted after `HISTORY_DAYS`). Data lives in the `sza_pgdata` Docker volume and survives
restarts; `docker compose down -v` deletes it.

## Run

```
cp env.example .env            # then add the API keys
docker compose up -d --wait
uv run uvicorn app.main:app --port 8000
```

If the keys are already in another file, skip the first step and pass that file instead:
`SZA_ENV_FILE=path/to/.env uv run uvicorn app.main:app --port 8000`. The fallback provider is
chosen by the key's prefix (`gsk_` Groq, `xai-` xAI), whichever variable it is in.

The website uses the service when `VITE_SZA_CHAT_ENDPOINT` is set, for example
`http://localhost:8000/chat` in `.env.local`. Production builds default to the service on
Render; set the variable to an empty value to go back to the prepared FAQ.

## The PDF is not in git

This repository is public, so `data/knowledge-base.pdf` is git-ignored: keep your own copy
there. A deployed service has no PDF and answers from the chunks in its database. Load them
from a machine that has the PDF, and whose IP address the database allows, with
`uv run python render_setup.py path/to/.env`. It also sets the API keys and redeploys.

## Change what Sza knows

Replace the PDF or edit `data/supplement.md`, then load it again with
`uv run python -m app.ingest`. `chunking.EXCLUDED` lists sections kept out of search: bot
instructions, and statements about the old Sza that are no longer true, such as chats not
being saved. Ingestion stops if one of those sections can't be found, so that a new PDF
gets reviewed first.

## Check it

```
uv run pytest             # needs the database, not the API keys
uv run python evaluate.py # retrieval benchmark, 44/50 on 22 December 2026
```
