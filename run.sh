#!/bin/bash
# ./run.sh practice   three old projects, to see that the repairs work. Stops itself after about $1.20.
# ./run.sh test       the locked test (needs test.json).
# If your laptop sleeps, run the same command again: it carries on.
set -eo pipefail; trap 'echo "STOPPED at line $LINENO. Paste this to Claude."' ERR; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; f() { "$FLY" sprites "$@"; }; export COPYFILE_DISABLE=1
W="$1"; case "$W" in practice) LIMIT=4.50;; test) LIMIT="${LIMIT_USD:?Claude will give you the limit for the test}";; *) echo "Say ./run.sh practice or ./run.sh test"; exit 1;; esac
[ -f "$W.json" ] || { echo "$W.json is not here yet"; exit 1; }
on() { f exec -o "$ORG" -s "$1" --no-stdin --no-port-forward --timeout "${3:-3m}" -- bash -lc "$2"; }
f start -o "$ORG" red-pen-desk >/dev/null 2>&1 || true; f start -o "$ORG" red-pen-lab >/dev/null 2>&1 || true
state=$(on red-pen-desk "cd ~/redpen; if [ -f out-$W/all.json ]; then echo done; elif pgrep -f '[a]gent.ts' >/dev/null; then echo running; else echo new; fi" | tail -1)
if [ "$state" = new ] || [ "$2" = more ]; then
  echo "== Sending the code"; tar czf /tmp/redpen-code2.tgz --exclude node_modules lab/worker.ts desk/ai.ts desk/agent.ts desk/check.ts "$W.json"; chmod 644 /tmp/redpen-code2.tgz
  for s in red-pen-desk red-pen-lab; do f file push -o "$ORG" -s $s /tmp/redpen-code2.tgz /tmp/redpen-code2.tgz; done
  # The kill must not match its own command line, so the file's full name appears nowhere else in it.
  on red-pen-lab 'cd ~/redpen && tar xzf /tmp/redpen-code2.tgz lab 2>/dev/null; pkill -f "[w]orker.ts"; true'
  f services start -o "$ORG" -s red-pen-lab lab --yes >/dev/null 2>&1 || true
  on red-pen-lab 'for i in $(seq 60); do curl -fsS http://localhost:8080/health 2>/dev/null && ok=1 && break; sleep 1; done; echo; [ "$ok" = 1 ] || { echo "STOPPED: the lab did not come back"; exit 1; }; grep -q MAX_POPUPS lab/w*.ts 2>/dev/null || grep -q MAX_POPUPS ~/redpen/lab/w*.ts || { echo "STOPPED: the lab still has the old code"; exit 1; }; echo "lab updated"'
  on red-pen-desk "cd ~/redpen && tar xzf /tmp/redpen-code2.tgz desk $W.json 2>/dev/null; rm -f out-$W/all.json; cd desk && LIMIT_USD=$LIMIT npx tsx check.ts"
  f services register -o "$ORG" -s red-pen-desk "mark-$W" --restart never --env LIMIT_USD=$LIMIT --env OUT=/home/sprite/redpen/out-$W -- /bin/bash -lc "cd /home/sprite/redpen/desk && npx tsx agent.ts ../$W.json >> /home/sprite/redpen/log-$W.txt 2>&1"
  f services start -o "$ORG" -s red-pen-desk "mark-$W" --yes >/dev/null 2>&1 || true
fi
seen=0; while true; do
  log=$(on red-pen-desk "cat ~/redpen/log-$W.txt 2>/dev/null; [ -f ~/redpen/out-$W/all.json ] && echo @@DONE; true") || { echo "(connection dropped, trying again)"; sleep 10; continue; }
  n=$(printf '%s\n' "$log" | grep -vc '^@@DONE$' || true); if [ "$n" -gt "$seen" ]; then printf '%s\n' "$log" | grep -v '^@@DONE$' | tail -n +$((seen + 1)); seen=$n; fi
  case "$log" in *@@DONE*) break;; esac; sleep 20
done
on red-pen-desk "cd ~/redpen && tar czf /tmp/redpen-$W.tgz out-$W log-$W.txt"; f file pull -o "$ORG" -s red-pen-desk "/tmp/redpen-$W.tgz" "./redpen-$W.tgz"
f stop -o "$ORG" red-pen-desk || true; f stop -o "$ORG" red-pen-lab || true
echo; echo "Finished. Tell Claude: done"
