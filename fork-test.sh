#!/bin/bash
# The small test behind results/PASS-FORK.md: may the desk copy the lab? No AI credit. The live page is not changed.
set -o pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; f() { "$FLY" sprites "$@"; }
on() { s="$1"; shift; f exec -o "$ORG" -s "$s" --no-stdin --no-port-forward --timeout 10m -- bash -lc "$1"; }
if f list -o "$ORG" -q | tr -d '\r' | grep -qx red-pen-twin; then echo "STOPPED: red-pen-twin is the second lab now, and this old test would delete it. See second-lab.sh."; exit 1; fi
f file push -o "$ORG" -s red-pen-desk desk/fork-test.ts /home/sprite/redpen/desk/fork-test.ts || exit 1
for a in fork destroy; do f grants create -o "$ORG" "redpen-desk-test-$a" --service "sprite.$a" --source-label redpen-desk --target-label redpen-lab --description "Test: the desk may $a a copy of the lab" >/dev/null || echo "(permission $a: already there or refused, see above)"; done
echo "== The desk makes a copy and uses both at once"
on red-pen-desk 'cd ~/redpen/desk && npx tsx fork-test.ts copy'
if f list -o "$ORG" -q | grep -qx red-pen-twin; then echo "== Is the copy locked? (F3)"; on red-pen-twin "$(cat scripts/lab-check.sh)"; fi
echo "== The desk deletes the copy"
on red-pen-desk 'cd ~/redpen/desk && npx tsx fork-test.ts delete'
sleep 5; if f list -o "$ORG" -q | grep -qx red-pen-twin; then echo "NOTE  the copy is still there, so your Mac deletes it now"; f destroy -o "$ORG" red-pen-twin --yes; fi
echo "== Putting everything back"
for a in fork destroy; do f grants delete -o "$ORG" "redpen-desk-test-$a" --yes >/dev/null 2>&1 && echo "OK    permission to $a removed" || echo "NOTE  please send this to Claude: permission redpen-desk-test-$a is still there"; done
on red-pen-desk 'cd ~/redpen && $(cat clean-lab.txt) >/dev/null && echo "OK    the lab is wiped clean"; rm -f desk/fork-test.ts'
f list -o "$ORG" -q
echo; echo "Finished. Copy everything above and send it to Claude."
