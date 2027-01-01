#!/bin/bash
# What does a Sprite really do when it sleeps, when a lease holds it, and when it is stopped cold? Measured on a Sprite made for this
# and deleted afterwards (red-pen-nap). Red Pen's own Sprites are not touched. No AI is asked. About 12 minutes.
# ./sleep-test.sh L does only the part about the lease, in about 7 minutes.
set -eo pipefail; trap 'echo "STOPPED at line $LINENO. Paste this to Claude. To delete the test Sprite: fly sprites destroy -o $ORG red-pen-nap --yes"' ERR
ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; S=red-pen-nap; f() { "$FLY" sprites "$@"; }
on() { f exec -o "$ORG" -s $S --no-stdin --no-port-forward --timeout 3m -- bash -lc "$1" | tr -d '\r'; }
ms() { perl -MTime::HiRes=time -e 'printf "%d", time*1000'; }
took() { local a b; a=$(ms); on true >/dev/null; b=$(ms); echo $((b - a)); }
if f list -o "$ORG" -q | grep -qx $S; then echo "There is already a Sprite called $S. Delete it first: fly sprites destroy -o $ORG $S --yes"; exit 1; fi
echo "== Making a small Sprite that falls asleep after 10 seconds"
f create -o "$ORG" $S --skip-console --max-cpus 1 --max-ram-gb 1 --idle-timeout 10s >/dev/null
# The job: one line a second for 90 seconds, started in the background, with nobody connected. Each job has a file of its own.
job() { echo "setsid nohup bash -c 'for i in \$(seq 90); do date +%s >> ~/$1.txt; sleep 1; done; echo done >> ~/$1-done.txt' >/dev/null 2>&1 < /dev/null & sleep 1; echo started"; }
lines() { echo "wc -l < ~/$1.txt"; }
echo "== L1: a 90-second job with nobody there, and no lease"
on "$(job alone)"; sleep 110; a=$(on "$(lines alone)" | tr -d ' ')
echo "RESULT without a lease, 110 seconds later: $a of 90 lines"
echo "== L3: was that job ended by the sleep, or only held still?"
on "sprite-env keep-awake --for 3m >/dev/null; sleep 100; echo \"RESULT after the wake: \$(wc -l < ~/alone.txt) of 90 lines, finished: \$([ -e ~/alone-done.txt ] && echo yes || echo no)\"; awk 'NR > 1 && \$1 - was > most { most = \$1 - was } { was = \$1 } END { print \"RESULT the longest gap between two lines: \" most \" seconds\" }' ~/alone.txt; sprite-env keep-awake --release >/dev/null"
echo "== L2: the same job, with a lease"
on "sprite-env keep-awake --for 3m >/dev/null; $(job held)"; sleep 110; b=$(on "$(lines held); sprite-env keep-awake --release >/dev/null" | head -1 | tr -d ' ')
echo "RESULT with a lease, 110 seconds later: $b of 90 lines"
if [ "${1:-}" = L ]; then echo "== Deleting the test Sprite"; f destroy -o "$ORG" $S --yes >/dev/null; echo "Finished. Copy everything above and send it to Claude."; exit 0; fi
echo "== C1: what is left after each kind of stop"
mark='echo mark > ~/on-disk.txt; echo mark > /dev/shm/in-memory.txt; setsid nohup sleep 3000 >/dev/null 2>&1 < /dev/null & sleep 1; echo marked'
look='[ -e ~/on-disk.txt ] && echo "file on disk: there" || echo "file on disk: gone"; [ -e /dev/shm/in-memory.txt ] && echo "file in memory: there" || echo "file in memory: gone"; pgrep -f "[s]leep 3000" >/dev/null && echo "program: there" || echo "program: gone"'
v=$(f checkpoint create -o "$ORG" -s $S --comment clean --json | grep -oE '"v[0-9]+"' | tail -1 | tr -d '"'); [ -n "$v" ] || { echo "STOPPED: no clean copy"; exit 1; }; echo "clean copy: $v"
on "$mark"; f stop -o "$ORG" $S >/dev/null; echo "RESULT after a warm stop:"; on "$look"
on "$mark"; f stop -o "$ORG" $S --cold >/dev/null; echo "RESULT after a cold stop:"; on "$look"
on "$mark"; f restore -o "$ORG" -s $S "$v" --yes >/dev/null 2>&1 || f checkpoint restore -o "$ORG" -s $S "$v" --yes >/dev/null; f stop -o "$ORG" $S --cold >/dev/null; echo "RESULT after the clean copy and a cold stop:"; on "$look"
echo "== W1: how long until a command has run, in milliseconds, five times each"
w=; for i in 1 2 3 4 5; do on true >/dev/null; w="$w $(took)"; done; echo "RESULT awake:$w"
w=; for i in 1 2 3 4 5; do f stop -o "$ORG" $S >/dev/null; w="$w $(took)"; done; echo "RESULT after a warm stop:$w"
w=; for i in 1 2 3 4 5; do f stop -o "$ORG" $S --cold >/dev/null; w="$w $(took)"; done; echo "RESULT after a cold stop:$w"
echo "== Deleting the test Sprite"; f destroy -o "$ORG" $S --yes >/dev/null; echo "Finished. Copy everything above and send it to Claude."
