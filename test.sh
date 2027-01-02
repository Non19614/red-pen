#!/bin/bash
# Runs the whole journey on your own computer: a real browser in the lab, and stand-ins for GitHub, the AI, Pinecone and Box. No keys, no cost.
# The last tests run a harmless "cheating" project. Here the lab is not locked, so the page must say that it got in.
set -eo pipefail; cd "$(dirname "$0")"; PORT="${LAB_PORT:-8080}"
have="$(node -p process.versions.node 2>/dev/null || true)"; IFS=. read -r major minor _ <<< "${have:-0.0}"
if [ "$major" -lt 20 ] || { [ "$major" = 20 ] && [ "$minor" -lt 15 ]; }; then echo "Red Pen needs Node 20.15 or newer, and this computer has ${have:-none}. Get it at https://nodejs.org, then run ./test.sh again."; exit 1; fi
if curl -fsS "http://127.0.0.1:$PORT/health" >/dev/null 2>&1; then echo "Port $PORT is in use. Try: LAB_PORT=8085 ./test.sh"; exit 1; fi
for d in lab desk; do [ $d/node_modules/.package-lock.json -nt $d/package-lock.json ] || (cd $d && npm ci --no-audit --no-fund); done
[ -n "$PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD" ] || (cd lab && npx playwright install chromium)
work="$(mktemp -d)"; note="$HOME/left-by-a-cheat.txt"
PORT="$PORT" LAB_WORK="$work" node --import ./lab/node_modules/tsx/dist/loader.mjs lab/worker.ts > "$work/lab.log" 2>&1 & lab=$!
# The first stop only closes the lab's browser, so a second one follows.
trap 'kill $lab 2>/dev/null && sleep 2; kill -9 $lab 2>/dev/null || true; rm -rf "$work" "$note"' EXIT
for i in $(seq 40); do curl -fsS "http://127.0.0.1:$PORT/health" >/dev/null 2>&1 && ok=1 && break; sleep 0.5; done
[ "$ok" = 1 ] || { echo "The lab did not start:"; cat "$work/lab.log"; exit 1; }
node --import ./desk/node_modules/tsx/dist/loader.mjs --test test/rules.test.ts
LAB_URL="http://127.0.0.1:$PORT" node --import ./desk/node_modules/tsx/dist/loader.mjs --test test/end-to-end.test.ts
