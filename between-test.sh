#!/bin/bash
# The test behind results/PASS-BETWEEN.md: two agents working from one folder in the real Box. About 1 minute, and about 2 cents of AI credit.
set -eo pipefail; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"
LIMIT="$("$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward -- bash -lc 'cd ~/redpen/desk && npx tsx budget.ts' | tr -d '\r' | grep '^STOP ' | cut -d' ' -f2)"
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 10m -- bash -lc "cd ~/redpen/desk && LIMIT_USD=$LIMIT npx tsx between-test.ts"
