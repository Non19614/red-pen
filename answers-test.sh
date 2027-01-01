#!/bin/bash
# The test behind results/PASS-ANSWERS.md: 60 answers, each judged twice by the real AI. About 10 minutes and 36 cents. It stops by itself at 45 cents.
set -eo pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; export COPYFILE_DISABLE=1; trap 'echo "STOPPED at line $LINENO. Paste this to Claude."' ERR
tar czf /tmp/redpen-answers.tgz desk/answers.json desk/answers-test.ts desk/ai.ts desk/spoken.ts; chmod 644 /tmp/redpen-answers.tgz
"$FLY" sprites file push -o "$ORG" -s red-pen-desk /tmp/redpen-answers.tgz /tmp/redpen-answers.tgz >/dev/null
"$FLY" sprites exec -o "$ORG" -s red-pen-desk --no-stdin --no-port-forward --timeout 20m -- bash -lc 'cd ~/redpen && tar xzf /tmp/redpen-answers.tgz 2>/dev/null; cd desk && LIMIT_USD=$(cat ../stop-at.txt) npx tsx answers-test.ts'
