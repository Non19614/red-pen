#!/bin/bash
# Puts one of your assignments in Box, and shows what Red Pen reads there. No AI credit, except for a photo: about 1 cent, once for each photo.
# ./brief.sh "briefs/Maze game.pdf"
set -eo pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"
[ -f "$1" ] || { echo 'Give it a file, such as: ./brief.sh "briefs/Maze game.txt"'; exit 1; }
name="$(basename "$1")"; cp "$1" /tmp/redpen-brief; chmod 644 /tmp/redpen-brief
"$FLY" sprites file push -o "$ORG" -s red-pen-desk /tmp/redpen-brief /tmp/redpen-brief >/dev/null
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 3m -- bash -lc "cd ~/redpen/desk && mkdir -p /tmp/brief && echo $(printf %s "$name" | base64 | tr -d '\n') | base64 -d > /tmp/brief-name && cp /tmp/redpen-brief \"/tmp/brief/\$(cat /tmp/brief-name)\" && LIMIT_USD=\$(cat ../stop-at.txt) npx tsx brief-check.ts \"/tmp/brief/\$(cat /tmp/brief-name)\"; rm -rf /tmp/brief /tmp/brief-name"
