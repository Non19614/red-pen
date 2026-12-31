#!/bin/bash
# The test behind results/PASS-LESSON.md. About 2 cents of AI credit. If every check passes, the planner is switched on.
set -eo pipefail; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 10m -- bash -lc 'cd ~/redpen/desk && LIMIT_USD=$(cat ../stop-at.txt) npx tsx lesson-test.ts'
