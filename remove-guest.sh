#!/bin/bash
# Takes a visitor's finished project off your page. No AI credit.
# ./remove-guest.sh guest-test-f2e99d
set -eo pipefail; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"
[[ "$1" =~ ^guest-[a-z0-9-]+$ ]] || { echo "Give it the name of a visitor's project, such as: ./remove-guest.sh guest-test-f2e99d"; exit 1; }
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 2m -- bash -lc "cd ~/redpen/desk && npx tsx remove-guest.ts $1"
