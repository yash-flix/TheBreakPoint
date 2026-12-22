"""Retrieval benchmark: is the right section in the top 5? Run with: uv run python evaluate.py

Questions are worded unlike the document, so matching on shared words isn't enough.
"""

from app.config import settings
from app.db import open_db, pool
from app.retrieval import bm25_index, rerank, retrieve, vector_search

# question -> pages that hold a correct answer
CASES = {
    "what's the price for a chatbot?": {11, 17},
    "how many weeks until we go live?": {11, 17},
    "can your bot ring up cold leads for us?": {4, 16},
    "we get tons of invoices, can you read them automatically?": {8, 16},
    "do you work with hospitals or banks?": {2, 20},
    "are you SOC 2 certified?": {14, 19},
    "our ERP is ancient and has no integration options": {12, 18},
    "will it hallucinate?": {19},
    "can a human jump in halfway through a chat?": {12, 18},
    "who sees what I type here?": {None, 14},
    "am I talking to a robot?": {None},
    "what is your email address?": {13, 20},
    "do you have a phone number?": {13},
    "can I get a refund if it fails?": {15},
    "please erase my information": {None, 14},
    "are you hiring?": {13},
    "show me past client results": {2, 15, 17},
    "our current bot gives bad answers, can you check it?": {2, 10, 16, 20},
    "staff keep asking HR the same policy questions": {2, 9, 16},
    "helpdesk tickets end up with the wrong team": {7, 16},
    "summarise support calls for agents": {5, 16},
    "can the AI write to Salesforce?": {12, 18},
    "do you offer maintenance afterwards?": {11, 20},
    "what is DocMind?": {2},
    "how do we know if the trial was a success?": {11, 17},
    "what would I pay for this?": {11, 17},
    "is there a free trial or consultation?": {11, 17},
    "how fast can you deliver?": {11, 17},
    "can it answer our customers on WhatsApp at night?": {3, 16},
    "phone bot for people who request a call back": {4, 16},
    "pull totals out of scanned purchase orders": {8, 16},
    "which industries do you serve?": {2, 20},
    "is my chat private?": {None, 14},
    "are you a real human?": {None},
    "I want to speak to somebody": {13, 20, 12},
    "GDPR compliance?": {14, 19, 12},
    "who owns the code after the project?": {15},
    "can we test with fake data first?": {12, 19},
    "what happens when the bot doesn't know?": {18, 12, 9},
    "I don't want it changing records without sign-off": {12, 18},
    "does it show where answers come from?": {9, 19, 12},
    "what do you guys actually do?": {1, 2, 20},
    "any vacancies at the studio?": {13},
    "check quality of an existing assistant": {10, 16, 2},
    "route IT requests to the right queue": {7, 16},
    "what info should I send you?": {13, 17},
    "which process should we automate first?": {17, 2, 11},
    "can we expand to other regions later?": {17, 11},
    "cookies on your site?": {14},
    "start with our own tools like Zendesk": {18, 12},
}


def main() -> None:
    open_db()
    pages = {}
    with pool.connection() as conn:
        for row in conn.execute("SELECT id, page FROM chunks"):
            pages[row["id"]] = row["page"]

    k = settings.top_k
    totals = {"BM25": 0, "Vector": 0, "Hybrid": 0, "Hybrid + rerank": 0}
    for question, expected in CASES.items():
        with pool.connection() as conn:
            found = {
                "BM25": bm25_index.search(conn, question, k),
                "Vector": vector_search(conn, question, k),
            }
        candidates = retrieve([question])
        found["Hybrid"] = [c["id"] for c in candidates[:k]]
        top = rerank(question, candidates)
        found["Hybrid + rerank"] = [c["id"] for c in top]
        for name, ids in found.items():
            totals[name] += bool(expected & {pages[i] for i in ids})
        if not expected & {c["page"] for c in top}:
            print(f"MISS  {question}\n      got: {[(c['page'], c['heading']) for c in top]}")
    print(f"\nCorrect section in the top {k}, out of {len(CASES)} questions:")
    for name, hits in totals.items():
        print(f"  {name:16} {hits}")
    pool.close()


if __name__ == "__main__":
    main()
