#!/bin/bash
# Adds "Ask them this" to problems found earlier. Uses AI credit: about 10 cents at most. Safe to run again.
# To write one question again: ./questions.sh "the start of the problem's title"
set -eo pipefail; FLY="${FLY:-fly}"; R="$(printf %q "${1:-}")"
"$FLY" sprites exec -o "${ORG:-personal}" -s red-pen-desk --no-stdin --no-port-forward --timeout 20m -- bash -lc 'cd ~/redpen/desk && LAB_RESET="$(cat ../clean-lab.txt)" LIMIT_USD=7.50 MAX_USD=0.10 REWRITE='"$R"' npx tsx add-questions.ts'
