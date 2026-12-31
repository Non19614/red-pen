#!/bin/bash
# The test behind results/PASS-SPOKEN.md, with the real Deepgram and the real AI. It uses about 3 cents of AI credit, and Deepgram's free credit. Nothing on the page changes.
set -eo pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; export COPYFILE_DISABLE=1; trap 'echo "STOPPED at line $LINENO. Paste this to Claude."' ERR
tar czf /tmp/redpen-spoken.tgz desk/voice.ts desk/spoken.ts desk/spoken-test.ts desk/connectors.ts desk/types.ts; chmod 644 /tmp/redpen-spoken.tgz
"$FLY" sprites file push -o "$ORG" -s red-pen-desk /tmp/redpen-spoken.tgz /tmp/redpen-spoken.tgz >/dev/null
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 10m -- bash -lc 'cd ~/redpen && tar xzf /tmp/redpen-spoken.tgz 2>/dev/null; cd desk && LIMIT_USD=$(cat ../stop-at.txt) npx tsx spoken-test.ts'
