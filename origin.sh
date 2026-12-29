#!/bin/bash
# Works out why an old break was tried, for projects marked before Red Pen kept the reasons. No AI credit. Safe to run again.
set -eo pipefail; FLY="${FLY:-fly}"
"$FLY" sprites exec -o "${ORG:-personal}" -s red-pen-desk --no-stdin --no-port-forward --timeout 10m -- bash -lc 'cd ~/redpen/desk && LAB_RESET="$(cat ../clean-lab.txt)" npx tsx add-origin.ts'
