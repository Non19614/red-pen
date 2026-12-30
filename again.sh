#!/bin/bash
# Marks one project again from the start. This uses AI credit, about 10 to 27 cents.
# ./again.sh student-8-97098f
set -eo pipefail; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"
[[ "$1" =~ ^[a-z0-9-]+$ ]] || { echo "Give it the name of a project, such as: ./again.sh student-8-97098f"; exit 1; }
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 2m -- bash -lc "cd ~/redpen/desk && npx tsx from-the-start.ts $1"
"$FLY" sprites services restart -o "$ORG" -s red-pen-desk http --yes >/dev/null
echo "OK    it has started. Watch it on the page"
