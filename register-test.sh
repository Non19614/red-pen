#!/bin/bash
# The register test behind results/PASS-BOX.md, with your real Box. It takes up to 15 minutes and uses no AI credit. Don't close the Terminal.
set -eo pipefail; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 25m -- bash -lc 'cd ~/redpen/desk && npx tsx register-test.ts'
