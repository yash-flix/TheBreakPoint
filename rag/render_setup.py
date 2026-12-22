"""Finish Sza's Render setup: load the PDF, set the API keys, deploy.

Reads GEMINI_API_KEY, GROQ_API_KEY (or GROK_API_KEY) and RENDER_API_KEY from the env file
given as the first argument. Never prints them.
Run with: uv run python render_setup.py path/to/.env
"""

import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

from dotenv import dotenv_values

DATABASE = "dpg-dclceak9v7es73cqfgp0-a"
SERVICE = "srv-dclcebbncjis73fmq35g"
URL = "https://sza-rag.onrender.com"

env = dotenv_values(sys.argv[1])
gemini = env.get("GEMINI_API_KEY") or ""
groq = env.get("GROQ_API_KEY") or env.get("GROK_API_KEY") or ""
if not gemini or not groq.startswith("gsk_") or not env.get("RENDER_API_KEY"):
    sys.exit("The env file needs GEMINI_API_KEY, a Groq key (starts gsk_) and RENDER_API_KEY.")


def api(method: str, path: str, body: dict | None = None) -> dict:
    request = urllib.request.Request(
        "https://api.render.com/v1" + path,
        method=method,
        data=None if body is None else json.dumps(body).encode(),
        headers={
            "Authorization": "Bearer " + env["RENDER_API_KEY"],
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as reply:
            return json.loads(reply.read() or "{}")
    except urllib.error.HTTPError as error:
        sys.exit(f"Render refused {method} {path}: {error.code} {error.read().decode()[:300]}")


print("1/4 Waiting for the database...", flush=True)
while api("GET", f"/postgres/{DATABASE}")["status"] != "available":
    time.sleep(5)
connection = api("GET", f"/postgres/{DATABASE}/connection-info")

print("2/4 Loading the knowledge base...", flush=True)
subprocess.run(
    [sys.executable, "-m", "app.ingest"],
    env={**os.environ, "DATABASE_URL": connection["externalConnectionString"]},
    check=True,
)

print("3/4 Setting the keys and deploying...", flush=True)
for name, value in {
    "DATABASE_URL": connection["internalConnectionString"],
    "GEMINI_API_KEY": gemini,
    "GROQ_API_KEY": groq,
}.items():
    api("PUT", f"/services/{SERVICE}/env-vars/{name}", {"value": value})
api("POST", f"/services/{SERVICE}/deploys", {})

print("4/4 Waiting for the service to start (a few minutes)...", flush=True)
for _ in range(90):
    time.sleep(10)
    try:
        with urllib.request.urlopen(URL + "/health", timeout=20) as reply:
            print("Done:", reply.read().decode())
            break
    except OSError:
        continue
else:
    sys.exit("Not up after 15 minutes. Check the sza-rag logs on Render.")
