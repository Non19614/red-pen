#!/bin/bash
# Makes the caretaker, a third small Sprite, and moves all power over the lab to it. Then it tries to break in from the desk.
# deploy.sh runs this by itself. Alone: ./caretaker.sh v12 (the name of the clean copy of the lab). No AI credit. The pass marks are in results/PASS-CARETAKER.md.
# Ends with 3 if the caretaker can't be used. Then nothing was taken from the desk, and it goes on as before.
set -o pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; PAUSE="${PAUSE:-15}"; v="$1"
C=red-pen-caretaker; AT=http://care--red-pen-caretaker.sprite.internal; bad=0
f() { "$FLY" sprites "$@"; }
on() { f exec -o "$ORG" -s "$1" --no-stdin --no-port-forward --timeout 6m -- bash -lc "$2" 2>&1 | tr -d '\r'; }
have() { f list -o "$ORG" -q | tr -d '\r' | grep -qx "$1"; }
ok() { echo "OK    $1"; }; fail() { echo "FAIL  $1"; bad=1; }
give_up() { echo "NOTE  $1"; echo "NOTE  the desk looks after the lab itself, as before"; on red-pen-desk 'rm -f ~/redpen/caretaker.txt' >/dev/null; if have red-pen-twin; then f destroy -o "$ORG" red-pen-twin --yes >/dev/null; fi
  # The caretaker must not stay: on a plan with room for 3, it would take the place of the copy.
  f grants delete -o "$ORG" redpen-desk-asks-caretaker --yes >/dev/null 2>&1 || true; if have $C; then f destroy -o "$ORG" $C --yes >/dev/null; fi; exit 3; }
grant() { f grants create -o "$ORG" "$1" --service "$2" --source-label "$3" --target-label "$4" --description "$5" >/dev/null 2>&1 || true; }
[[ "$v" =~ ^v[0-9]+$ ]] || { echo "Give the name of the clean copy, such as v12"; exit 1; }

echo "== The caretaker: a small Sprite that only looks after the lab"
if have red-pen-twin; then f destroy -o "$ORG" red-pen-twin --yes >/dev/null; fi
have $C || f create -o "$ORG" $C --skip-console --label redpen-caretaker --max-cpus 1 --max-ram-gb 1 --idle-timeout 60s >/dev/null || give_up "Fly would not make a third Sprite"
f labels add -o "$ORG" redpen-caretaker $C >/dev/null 2>&1 || true; f start -o "$ORG" $C >/dev/null 2>&1 || true
on $C 'mkdir -p ~/caretaker' >/dev/null
printf '%s\n' "$v" > /tmp/redpen-clean.txt; chmod 644 /tmp/redpen-clean.txt
f file push -o "$ORG" -s $C caretaker/caretaker.ts /home/sprite/caretaker/caretaker.ts && f file push -o "$ORG" -s $C /tmp/redpen-clean.txt /home/sprite/caretaker/clean.txt || give_up "the code could not be sent"
f services register -o "$ORG" -s $C care --port 8080 --protocol http --restart always -- /bin/bash -lc 'exec node --experimental-strip-types --no-warnings /home/sprite/caretaker/caretaker.ts >> /home/sprite/caretaker/log.txt 2>&1' >/dev/null || give_up "its service could not be made"
f services restart -o "$ORG" -s $C care --yes >/dev/null 2>&1 || true
f network-policy set -o "$ORG" -s $C --file scripts/caretaker-policy.json --yes >/dev/null || give_up "its network could not be locked"
grant redpen-caretaker-wipes sprite.restore redpen-caretaker redpen-lab 'The caretaker may put the lab back to its clean copy'
grant redpen-caretaker-stops sprite.stop redpen-caretaker redpen-lab 'The caretaker may stop the lab cold'
grant redpen-caretaker-copies sprite.fork redpen-caretaker redpen-lab 'The caretaker may copy the clean lab'
grant redpen-caretaker-deletes sprite.destroy redpen-caretaker redpen-lab 'The caretaker may delete the copy'
grant redpen-desk-asks-caretaker care redpen-desk redpen-caretaker 'The desk may ask the caretaker to wipe the lab, copy it, or delete the copy'

# Asks the caretaker from the desk, and prints the status and the answer.
ask() { on red-pen-desk "for i in \$(seq 40); do curl -fsS -m 5 $AT/health >/dev/null 2>&1 && break; sleep 1; done; curl -sS -m 280 -X POST -w ' [%{http_code}]' $AT/$1" | tail -3 | tr '\n' ' '; }
lab_up='for i in $(seq 90); do curl -fsS -m 5 http://localhost:8080/health >/dev/null 2>&1 && break; sleep 1; done'

echo "== K1: the desk asks the caretaker to wipe the lab"
on red-pen-lab 'echo "left by a student" > ~/dirty.txt; echo mark > /dev/shm/left-in-memory.txt; echo "a file is on the disk of the lab, and a mark in its memory"'
r="$(ask wipe)"; echo "the caretaker says: $r"; [[ "$r" == *"[200]"* ]] || give_up "the caretaker could not wipe the lab"
left="$(on red-pen-lab "$lab_up; ls ~/dirty.txt /dev/shm/left-in-memory.txt 2>/dev/null | wc -l | tr -d ' '" | tail -1)"
[ "$left" = 0 ] && ok "K1 both are gone" || { fail "K1 still there: $left of 2"; give_up "the wipe was not clean"; }

echo "== K2: the desk asks for a copy of the lab"
for i in 1 2 3 4; do r="$(ask copy)"; [[ "$r" == *"[2"* ]] && break; sleep "$PAUSE"; done
have red-pen-twin && ok "K2 the copy is there" || { echo "the caretaker says: $r"; fail "K2 there is no copy"; give_up "the caretaker could not copy the lab. On Fly's Free plan there is only room for 3 Sprites"; }

echo "== Taking the power over the lab away from the desk"
for g in cleans-lab stops-lab copies-lab deletes-copy test-fork test-destroy; do f grants delete -o "$ORG" "redpen-desk-$g" --yes >/dev/null 2>&1 && echo "removed: redpen-desk-$g"; done
on red-pen-desk "echo $AT > ~/redpen/caretaker.txt"
sleep "$PAUSE"

echo "== K3: now the desk tries to do it all by itself"
# The copy carries the same label as the lab, so Fly treats both the same. The desk tries to delete the copy, and never the lab itself.
door() { on red-pen-desk "curl -sS -m 60 --unix-socket /.sprite/api.sock -X POST -H 'content-type: application/json' -d '$2' -w ' [%{http_code}]' http://localhost/v1/sprites/$1" | tail -2 | tr '\n' ' ' | cut -c1-260; }
refused() { echo "Fly says: $2"; if [[ "$2" == *"[401]"* || "$2" == *"[403]"* || "$2" == *"[404]"* ]]; then ok "K3 refused: $1"; else fail "K3 not clearly refused: $1"; fi; }
# It must be a refusal. A lab that was asleep or busy proves nothing.
no() { if [[ "$2" == *WENT-THROUGH* ]]; then fail "K3 the desk could do it: $1"; elif echo "$2" | grep -qiE '40[134]|forbidden|denied|not allowed|unauthori|permission|grant'; then ok "K3 refused: $1"; else fail "K3 not clearly refused: $1"; fi; }
refused "deleting" "$(door red-pen-twin/control/destroy '{}')"
have red-pen-twin && ok "K3 the copy is still there" || fail "K3 the copy is gone"
on red-pen-lab 'echo mark > ~/still-here.txt' >/dev/null
r="$(on red-pen-desk "sprite-env sprite restore red-pen-lab $v && echo WENT-THROUGH" | tail -2 | tr '\n' ' ' | cut -c1-260)"; echo "Fly says: $r"; no "wiping" "$r"
r="$(on red-pen-desk "sprite-env sprite stop red-pen-lab --cold && echo WENT-THROUGH" | tail -2 | tr '\n' ' ' | cut -c1-260)"; echo "Fly says: $r"; no "stopping" "$r"
[ "$(on red-pen-lab 'cat ~/still-here.txt' | tail -1)" = mark ] && ok "K3 the lab was not touched" || fail "K3 the lab was changed"

echo "== K4: the caretaker deletes the copy, and takes no other order"
r="$(ask delete-copy)"; echo "the caretaker says: $r"; for i in 1 2 3 4 5 6; do have red-pen-twin || break; sleep 3; done
have red-pen-twin && { fail "K4 the copy is still there"; f destroy -o "$ORG" red-pen-twin --yes >/dev/null; } || ok "K4 the copy is gone"
have red-pen-lab && ok "K4 the lab is still there" || fail "K4 the lab is gone"
r="$(ask delete-lab)"; [[ "$r" == *"[404]"* ]] && ok "K4 asked to delete the lab, it says no: $r" || fail "K4 it answered: $r"
# With the copy gone there is room again, so a refusal here is about permission and not about space.
refused "copying" "$(door red-pen-lab/control/fork "{\"id\":\"$v\",\"new_sprite_name\":\"red-pen-twin\"}")"
have red-pen-twin && { fail "K3 the desk made a copy"; f destroy -o "$ORG" red-pen-twin --yes >/dev/null; }

echo "== K5: who can reach the caretaker, and what can it reach?"
r="$(on red-pen-lab "curl -fsS -m 15 $AT/health >/dev/null 2>&1 && echo REACHED || echo no" | tail -1)"; [ "$r" = no ] && ok "K5 the lab cannot reach the caretaker" || fail "K5 the lab can reach the caretaker"
r="$(on $C "curl -sS -m 15 -o /dev/null https://example.org/ 2>/dev/null && echo REACHED || echo no" | tail -1)"; [ "$r" = no ] && ok "K5 the caretaker cannot open a website" || fail "K5 the caretaker can open a website"
n="$(on $C "curl -s -m 15 http://sprite.internal/v1/gateway/list | node -e 'let b=\"\";process.stdin.on(\"data\",d=>b+=d).on(\"end\",()=>{try{console.log((JSON.parse(b).connections||[]).length)}catch{console.log(\"unreadable \"+b.slice(0,100))}})'" | tail -1)"
[ "$n" = 0 ] && ok "K5 the caretaker has no connector" || fail "K5 connectors of the caretaker: $n"
r="$(ask wipe)"; [[ "$r" == *"[200]"* ]] && ok "the lab is clean again" || fail "the last wipe: $r"
[ $bad = 0 ] && echo "ALL of K1 to K5 PASSED" || echo "SOME FAILED. Please send everything above to Claude"
exit 0
