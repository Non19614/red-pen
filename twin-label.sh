#!/bin/bash
# Gives the copy of the lab a label of its own, so the desk may delete the copy and never the lab. Then it tries to break that rule.
# deploy.sh runs this by itself. Alone: ./twin-label.sh v12 (the name of the clean copy of the lab). No AI credit. The pass marks are in results/PASS-LABEL.md.
# If anything fails, the old permission comes back and Red Pen goes on as before.
set -o pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; PAUSE="${PAUSE:-10}"; v="$1"; T=red-pen-twin; bad=0
f() { "$FLY" sprites "$@"; }
on() { f exec -o "$ORG" -s "$1" --no-stdin --no-port-forward --timeout 6m -- bash -lc "$2" 2>&1 | tr -d '\r'; }
have() { f list -o "$ORG" -q | tr -d '\r' | grep -qx "$1"; }
gone() { for i in 1 2 3 4 5 6 7 8; do have $T || return 0; sleep "${STEP:-3}"; done; return 1; }
ok() { echo "OK    $1"; }; fail() { echo "FAIL  $1"; bad=1; }
grant() { f grants create -o "$ORG" "$1" --service "$2" --source-label redpen-desk --target-label "$3" --description "$4" >/dev/null 2>&1 || true; }
back() { # everything as it was
  echo "NOTE  $1. The desk keeps the old permission, as before"
  have $T && f destroy -o "$ORG" $T --yes >/dev/null
  on red-pen-desk 'rm -f ~/redpen/twin-label.txt' >/dev/null
  grant redpen-desk-deletes-copy sprite.destroy redpen-lab 'The desk may delete the copy'
  f grants delete -o "$ORG" redpen-desk-deletes-twin --yes >/dev/null 2>&1; f grants delete -o "$ORG" redpen-desk-to-twin --yes >/dev/null 2>&1; exit 0; }
[[ "$v" =~ ^v[0-9]+$ ]] || { echo "Give the name of the clean copy, such as v12"; exit 1; }
# The desk asks its own control door, as the real code does, and prints the answer and the status.
door() { on red-pen-desk "curl -sS -m 120 --unix-socket /.sprite/api.sock -X POST -H 'content-type: application/json' -d '$2' -w ' [%{http_code}]' http://localhost/v1/sprites/$1" | tail -2 | tr '\n' ' ' | cut -c1-300; }
copy() { for i in 1 2 3 4; do r="$(door red-pen-lab/control/fork "$1")"; have $T && return 0; sleep "$PAUSE"; done; echo "Fly says: $r"; return 1; }

echo "== The copy gets a label of its own"
if have $T; then f destroy -o "$ORG" $T --yes >/dev/null; gone; fi
grant redpen-desk-to-twin lab redpen-twin 'The desk may ask the copy of the lab to use a project'
grant redpen-desk-deletes-twin sprite.destroy redpen-twin 'The desk may delete the copy, and only the copy'
on red-pen-lab 'echo "the lab is awake"' | tail -1
copy "{\"id\":\"$v\",\"new_sprite_name\":\"$T\",\"labels\":[\"redpen-twin\"]}" || { fail "T1 no copy was made"; back "The copy could not be made with its own label"; }
info="$({ f info -o "$ORG" -s $T || f info -o "$ORG" $T; } 2>&1 | tr -d '\r' | grep -i label)"; echo "Fly shows: $info"
[[ "$info" == *redpen-twin* ]] && ok "T1 the copy carries redpen-twin" || { fail "T1 the label was not taken over"; back "Fly did not give the copy its own label"; }
up="$(on red-pen-desk "for i in \$(seq 60); do curl -fsS -m 5 http://lab--$T.sprite.internal/health >/dev/null 2>&1 && echo up && break; sleep 1; done" | tail -1)"
[ "$up" = up ] && ok "T2 it answers the desk" || { fail "T2 it does not answer the desk"; back "The desk could not reach the copy"; }
lock="$(on $T "$(cat scripts/lab-check.sh)")"; echo "$lock" | grep -E "^(OK|FAIL)" | sed 's/  lab/  T2 the copy/;s/   lab/   T2 the copy/'
echo "$lock" | grep -q "^FAIL" && { fail "T2 the copy is not locked"; back "The copy was not locked"; }

echo "== The old permission goes away"
for g in deletes-copy test-destroy; do f grants delete -o "$ORG" "redpen-desk-$g" --yes >/dev/null 2>&1 && echo "removed: redpen-desk-$g"; done; sleep "$PAUSE"
r="$(door $T/control/destroy '{}')"; gone && ok "T3 the desk deleted the copy" || { echo "Fly says: $r"; fail "T3 the desk could not delete it"; back "The desk could not delete the copy"; }

echo "== Now the desk tries to delete something that looks like the lab"
# This copy is made without a label of its own, so it carries the lab's. The lab itself is never the target.
copy "{\"id\":\"$v\",\"new_sprite_name\":\"$T\"}" || { fail "T4 no second copy was made"; back "The last test could not be done"; }
info="$({ f info -o "$ORG" -s $T || f info -o "$ORG" $T; } 2>&1 | tr -d '\r' | grep -i label)"; echo "Fly shows: $info"
[[ "$info" == *redpen-lab* ]] || { fail "T4 this copy does not carry the label of the lab, so it proves nothing"; back "The last test proved nothing"; }
r="$(door $T/control/destroy '{}')"; echo "Fly says: $r"; sleep "$PAUSE"
if have $T && [[ "$r" == *"[401]"* || "$r" == *"[403]"* || "$r" == *"[404]"* ]]; then ok "T4 refused: the desk cannot delete what carries the label of the lab"; else fail "T4 it was not clearly refused"; fi
have $T && f destroy -o "$ORG" $T --yes >/dev/null; gone
have red-pen-lab && [ "$(on red-pen-desk "for i in \$(seq 60); do curl -fsS -m 5 http://lab--red-pen-lab.sprite.internal/health >/dev/null 2>&1 && echo up && break; sleep 1; done" | tail -1)" = up ] && ok "T5 the lab is still there, and answers" || fail "T5 the lab does not answer"
[ $bad = 0 ] || back "Something failed"
on red-pen-desk 'echo redpen-twin > ~/redpen/twin-label.txt'
echo "ALL of T1 to T5 PASSED"
