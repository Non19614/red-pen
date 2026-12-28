#!/bin/bash
# Checks what Pinecone and Box let Red Pen do from red-pen-desk. Makes one Pinecone index (red-pen-breaks) and one Box folder (Red Pen). Uses no OpenRouter credit.
set -eo pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; export COPYFILE_DISABLE=1; trap 'echo "STOPPED at line $LINENO. Paste this to Claude."' ERR
tar czf /tmp/redpen-tools.tgz tools desk/tools-check.ts; chmod 644 /tmp/redpen-tools.tgz
"$FLY" sprites file push -o "$ORG" -s red-pen-desk /tmp/redpen-tools.tgz /tmp/redpen-tools.tgz
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 10m -- bash -lc 'cd ~/redpen && tar xzf /tmp/redpen-tools.tgz 2>/dev/null; cd desk && npx tsx tools-check.ts'
"$FLY" sprites stop -o "$ORG" red-pen-desk >/dev/null 2>&1 || true
