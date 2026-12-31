#!/bin/bash
# The test behind results/PASS-AGENTS.md: three agents at the same time. It takes about 5 minutes, and no AI model is asked.
set -eo pipefail; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 20m -- bash -lc 'cd ~/redpen/desk && npx tsx agents-test.ts'
