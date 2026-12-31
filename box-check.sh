#!/bin/bash
# The check behind results/PASS-BOX.md. What does Box allow through the connector? None of your AI credit.
set -eo pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; export COPYFILE_DISABLE=1
cp "briefs/Maze game photo.jpg" /tmp/redpen-photo.jpg; cp desk/box-check.ts /tmp/redpen-box-check.ts; chmod 644 /tmp/redpen-photo.jpg /tmp/redpen-box-check.ts
"$FLY" sprites file push -o "$ORG" -s red-pen-desk /tmp/redpen-photo.jpg /tmp/redpen-photo.jpg >/dev/null
"$FLY" sprites file push -o "$ORG" -s red-pen-desk /tmp/redpen-box-check.ts /tmp/redpen-box-check.ts >/dev/null
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 5m -- bash -lc 'cd ~/redpen/desk && cp /tmp/redpen-box-check.ts box-check.ts && npx tsx box-check.ts /tmp/redpen-photo.jpg'
