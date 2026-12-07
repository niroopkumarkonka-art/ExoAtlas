#!/usr/bin/env bash
# macOS / Linux: runs backend (5000) and frontend (5173)
cd "$(dirname "$0")"
(cd backend && python3 -m venv venv 2>/dev/null; . venv/bin/activate && pip install -q -r requirements.txt && python app.py) &
(cd frontend && [ -d node_modules ] || npm install; npm run dev)
