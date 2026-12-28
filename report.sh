#!/bin/bash
# Shows what Red Pen did for every student. Uses no AI credit.
set -eo pipefail; FLY="${FLY:-fly}"
"$FLY" sprites exec -o "${ORG:-personal}" -s red-pen-desk --no-stdin --no-port-forward --timeout 2m -- bash -lc 'cd ~/redpen/desk && npx tsx report.ts'
