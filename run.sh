#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
umask 077
python=python3
if [[ -x backend/venv/bin/python ]]; then python=backend/venv/bin/python; fi
"$python" setup_init.py
echo "Open http://127.0.0.1:3000 to sign in or create an account."
"$python" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 \
  --reload --reload-dir backend --reload-exclude "$PWD/backend/venv" &
backend=$!
(cd frontend && exec ./node_modules/.bin/vite --host 127.0.0.1 --port 3000 --strictPort) &
frontend=$!
trap 'kill "$backend" "$frontend" 2>/dev/null || true' EXIT
wait -n "$backend" "$frontend"
