#!/bin/bash
# Makes the second lab for "before and after", once, and takes the power to copy and to delete away from the desk. Then it tries to break that.
# deploy.sh runs this by itself. Alone: ./second-lab.sh v12 (the name of the clean copy of the lab). No AI credit. The pass marks are in results/PASS-SECOND-LAB.md.
# If anything fails, the desk gets its old permissions back and Red Pen goes on as before. Safe to run again.
set -o pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; PAUSE="${PAUSE:-10}"; v="$1"; T=red-pen-twin; L=red-pen-lab; bad=0
# A weak connection must not look like an answer: when Fly could not be reached, ask again.
f() {
  local i out s
  for i in 1 2 3 4 5; do
    out="$("$FLY" sprites "$@" 2>&1)"; s=$?
    if [ $s != 0 ] && echo "$out" | grep -qiE 'handshake timeout|i/o timeout|connection (reset|refused)|no such host|unexpected EOF|deadline exceeded|network is unreachable'; then sleep "${STEP:-4}"; continue; fi
    break
  done
  echo "$out"; return $s
}
on() { f exec -o "$ORG" -s "$1" --no-stdin --no-port-forward --timeout 6m -- bash -lc "$2" | tr -d '\r'; }
have() { # stops everything when the list cannot be read, so "not there" always means not there
  local i l; for i in 1 2 3 4 5; do l="$(f list -o "$ORG" -q | tr -d '\r')"; echo "$l" | grep -qx red-pen-desk && { echo "$l" | grep -qx "$1"; return; }; sleep "${STEP:-4}"; done
  echo "STOPPED: the list of your Sprites could not be read. Run ./deploy.sh again" >&2; kill -TERM $$; }
gone() { for i in 1 2 3 4 5 6 7 8; do have $T || return 0; sleep "${STEP:-3}"; done; return 1; }
ok() { echo "OK    $1"; }; fail() { echo "FAIL  $1"; bad=1; }
grant() { f grants create -o "$ORG" "$1" --service "$2" --source-label redpen-desk --target-label redpen-lab --description "$3" >/dev/null || true; }
drop() { f grants delete -o "$ORG" "$1" --yes >/dev/null && echo "removed: $1"; }
back() { # everything as it was
  echo "NOTE  $1. The desk gets its old permissions back"
  on red-pen-desk 'rm -f ~/redpen/second-lab.txt' >/dev/null
  grant redpen-desk-copies-lab sprite.fork 'The desk may copy the clean lab'; grant redpen-desk-deletes-copy sprite.destroy 'The desk may delete the copy'
  have $T && f destroy -o "$ORG" $T --yes >/dev/null; exit 0; }
[[ "$v" =~ ^v[0-9]+$ ]] || { echo "Give the name of the clean copy, such as v12"; exit 1; }
# The desk asks its own control door, as the real code did, and prints the answer and the status.
door() { on red-pen-desk "curl -sS -m 120 --unix-socket /.sprite/api.sock -X POST -H 'content-type: application/json' -d '$2' -w ' [%{http_code}]' http://localhost/v1/sprites/$1" | tail -2 | tr '\n' ' ' | cut -c1-260; }
answers() { [ "$(on red-pen-desk "for i in \$(seq 60); do curl -fsS -m 5 http://lab--$1.sprite.internal/health >/dev/null 2>&1 && echo up && break; sleep 1; done" | tail -1)" = up ]; }
refused() { [[ "$1" == *"[401]"* || "$1" == *"[403]"* || "$1" == *"[404]"* ]]; }
COPY="{\"id\":\"$v\",\"new_sprite_name\":\"$T\"}"

echo "== Starting clean"
on red-pen-desk 'rm -f ~/redpen/twin-label.txt ~/redpen/caretaker.txt' >/dev/null
if have $T; then f destroy -o "$ORG" $T --yes >/dev/null; gone; echo "the old copy is gone"; fi
for g in redpen-desk-copies-lab redpen-desk-deletes-copy redpen-desk-deletes-twin redpen-desk-to-twin redpen-desk-test-fork redpen-desk-test-destroy \
  redpen-caretaker-wipes redpen-caretaker-stops redpen-caretaker-copies redpen-caretaker-deletes redpen-desk-asks-caretaker; do drop $g; done; sleep "$PAUSE"
answers $L || back "The lab did not answer"

echo "== S1: the desk asks for a copy, without permission"
r="$(door $L/control/fork "$COPY")"; echo "Fly says: $r"
if have $T; then fail "S1 the desk could copy the lab"; back "The desk could still copy"; fi
refused "$r" && ok "S1 refused: the desk cannot copy the lab" || { fail "S1 not clearly refused"; back "S1 proved nothing"; }

echo "== S2: the second lab is made, with a permission that lasts a moment"
grant redpen-desk-copies-lab sprite.fork 'For a moment: the second lab is being made'
for i in 1 2 3 4; do r="$(door $L/control/fork "$COPY")"; have $T && break; sleep "$PAUSE"; done
drop redpen-desk-copies-lab
have $T || { echo "Fly says: $r"; fail "S2 no second lab"; back "The second lab could not be made"; }
answers $T && ok "S2 the second lab answers the desk" || { fail "S2 it does not answer"; back "The second lab did not answer"; }
lock="$(on $T "$(cat scripts/lab-check.sh)")"; echo "$lock" | grep -E "^(OK|FAIL)" | sed -E 's/^(OK|FAIL) +lab/\1    S2 the second lab/'
echo "$lock" | grep -q "^FAIL" && { fail "S2 it is not locked"; back "The second lab was not locked"; }
c="$(f checkpoint create -o "$ORG" -s $T --comment "clean second lab" --json | grep -oE '"v[0-9]+"' | tail -1 | tr -d '"')"
[ -n "$c" ] && ok "S2 its clean copy is $c" || { fail "S2 no clean copy"; back "No clean copy of the second lab"; }

echo "== S3: the desk wipes the second lab"
on $T 'echo "left by a student" > ~/dirty.txt; echo mark > /dev/shm/left-in-memory.txt; ls ~/dirty.txt /dev/shm/left-in-memory.txt'
r="$(on red-pen-desk "sprite-env sprite restore $T $c >/dev/null && sprite-env sprite stop $T --cold >/dev/null && echo wiped" | tail -1)"; echo "the desk says: $r"
answers $T || { fail "S3 it did not come back after the wipe"; back "The wipe failed"; }
n="$(on $T 'ls ~/dirty.txt /dev/shm/left-in-memory.txt 2>/dev/null | wc -l' | tail -1 | tr -d ' ')"
[ "$r" = wiped ] && [ "$n" = 0 ] && ok "S3 both are gone, and it answers again" || { fail "S3 still there: $n of 2"; back "The wipe was not clean"; }

echo "== S4: the desk tries to delete the second lab. It has the label of the lab, so it stands in for it"
r="$(door $T/control/destroy '{}')"; echo "Fly says: $r"; sleep "$PAUSE"
have $T && refused "$r" && ok "S4 refused: the desk cannot delete a lab" || fail "S4 not clearly refused"
have $T && answers $T && answers $L && ok "S5 both labs are there, and answer" || fail "S5 a lab is missing"
[ $bad = 0 ] || back "Something failed"
on red-pen-desk "sprite-env sprite restore $T $c >/dev/null; sprite-env sprite stop $T --cold >/dev/null; echo $c > ~/redpen/second-lab.txt" >/dev/null
[ "$(on red-pen-desk 'cat ~/redpen/second-lab.txt' | tail -1)" = "$c" ] || back "The desk could not be told about the second lab"
echo "What the desk may still do to a lab:"; f grants list -o "$ORG" | grep "labels redpen-desk" | awk '{print "      " $1}'
echo "ALL of S1 to S5 PASSED"
