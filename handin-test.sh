#!/bin/bash
# The test behind results/PASS-HANDIN.md, on the real Box and the real lab. No AI credit. If everything passes, handing in through Box is switched on.
set -eo pipefail; FLY="${FLY:-fly}"
"$FLY" sprites exec -o "${ORG:-personal}" -s red-pen-desk --no-stdin --no-port-forward --timeout 10m -- bash -lc 'cd ~/redpen/desk && rm -f ../box-on && D=$(mktemp -d) && DATA_DIR=$D LAB_RESET="$(cat ../clean-lab.txt)" npx tsx handin-test.ts; rm -rf "$D"'
