#!/bin/bash
# Puts the new code on both Sprites, saves a clean copy of the lab, and checks that the desk can put the lab back to it. Uses no AI credit.
set -eo pipefail; trap 'echo "STOPPED at line $LINENO. Paste this to Claude."' ERR
cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; export COPYFILE_DISABLE=1
f() { "$FLY" sprites "$@"; }
on() { f exec -o "$ORG" -s "$1" --no-stdin --no-port-forward --timeout "${3:-5m}" -- bash -lc "$2"; }
healthy='for i in $(seq 60); do curl -fsS http://localhost:8080/health >/dev/null 2>&1 && ok=1 && break; sleep 1; done; [ "$ok" = 1 ] || { echo "STOPPED: the lab did not come back"; exit 1; }'

echo "== Sending the new code"
f start -o "$ORG" red-pen-desk >/dev/null 2>&1 || true; f start -o "$ORG" red-pen-lab >/dev/null 2>&1 || true
tar czf /tmp/redpen-new.tgz --exclude node_modules lab/worker.ts lab/package.json lab/package-lock.json desk; chmod 644 /tmp/redpen-new.tgz
for s in red-pen-desk red-pen-lab; do f file push -o "$ORG" -s $s /tmp/redpen-new.tgz /tmp/redpen-new.tgz; done
on red-pen-desk 'cd ~/redpen && tar xzf /tmp/redpen-new.tgz desk 2>/dev/null; ls desk/server.ts; cd desk && npm ci --no-audit --no-fund'

echo "== Lab: new code and clip maker"
on red-pen-lab 'cd ~/redpen && tar xzf /tmp/redpen-new.tgz lab 2>/dev/null; cd lab && npm install --no-audit --no-fund && cd ..; rm -rf ~/lab-work; pkill -f "[w]orker.ts"; true'
f services start -o "$ORG" -s red-pen-lab lab --yes >/dev/null 2>&1 || true
on red-pen-lab "$healthy; grep -q libx264 ~/redpen/lab/w*.ts && echo 'OK    lab is running the new code'; cd ~/redpen/lab && \$(node -p 'require(\"@ffmpeg-installer/ffmpeg\").path') -loglevel error -y -f lavfi -i color=red:s=320x240:d=1 -c:v libx264 /tmp/try.mp4 && rm /tmp/try.mp4 && echo 'OK    lab can make mp4 clips'"

echo "== Saving a clean copy of the lab"
v=$(f checkpoint create -o "$ORG" -s red-pen-lab --comment "clean lab" --json | tee /tmp/redpen-checkpoint.txt | grep -oE '"v[0-9]+"' | tail -1 | tr -d '"' || true)
[ -n "$v" ] || { echo "STOPPED: could not read the name of the saved copy"; tail -c 1500 /tmp/redpen-checkpoint.txt; exit 1; }
echo "OK    saved as $v"
on red-pen-desk "echo 'sprite-env sprite restore red-pen-lab $v' > ~/redpen/clean-lab.txt"

# A third Sprite, the caretaker, wipes and copies the lab, so the desk needs no power over it. If Fly has no room for it, the desk does it itself.
with=0; ./caretaker.sh "$v" || with=$?
if [ "$with" != 0 ]; then
[ "$with" = 3 ] || exit "$with"
f grants create -o "$ORG" redpen-desk-cleans-lab --service sprite.restore --source-label redpen-desk --target-label redpen-lab --description 'The desk may put the lab back to its clean copy' || echo "(permission already there)"

# For "before and after": the desk may copy the lab, and delete the copy. The code only ever deletes red-pen-twin.
f grants create -o "$ORG" redpen-desk-copies-lab --service sprite.fork --source-label redpen-desk --target-label redpen-lab --description 'The desk may copy the clean lab' || echo "(permission already there)"
f grants create -o "$ORG" redpen-desk-deletes-copy --service sprite.destroy --source-label redpen-desk --target-label redpen-lab --description 'The desk may delete the copy' || echo "(permission already there)"

f grants create -o "$ORG" redpen-desk-stops-lab --service sprite.stop --source-label redpen-desk --target-label redpen-lab --description 'The desk may stop the lab cold, so nothing stays in its memory' || echo "(permission already there)"

echo "== Can the desk clean the lab?"
on red-pen-lab 'echo "left behind by a student" > ~/dirty.txt; ls ~/dirty.txt'
on red-pen-desk "sprite-env sprite restore red-pen-lab $v >/dev/null && echo 'sprite-env sprite restore red-pen-lab $v' > ~/redpen/clean-lab.txt && echo 'OK    the desk cleaned the lab'"
sleep 5
on red-pen-lab "$healthy; if [ -e ~/dirty.txt ]; then echo 'FAIL  the old file is still in the lab'; else echo 'OK    the old file is gone'; fi"
echo "== Can the desk stop the lab cold, and does it come back when it is called?"
on red-pen-lab 'echo mark > /dev/shm/left-in-memory.txt; echo "a mark is in the memory of the lab"'
on red-pen-desk 'rm -f ~/redpen/lab-cold.txt; sprite-env sprite stop red-pen-lab --cold >/dev/null && for i in $(seq 40); do curl -fsS -m 10 http://lab--red-pen-lab.sprite.internal/health >/dev/null 2>&1 && ok=1 && break; sleep 1; done; [ "$ok" = 1 ] && echo "sprite-env sprite stop red-pen-lab --cold" > ~/redpen/lab-cold.txt && echo "OK    stopped cold, and it answered the desk again" || echo "FAIL  the lab did not come back after a cold stop, so the desk will not use it"'
on red-pen-lab '[ -e /dev/shm/left-in-memory.txt ] && echo "FAIL  the mark is still in memory" || echo "OK    the mark in memory is gone"'
fi
f stop -o "$ORG" red-pen-desk >/dev/null 2>&1 || true; f stop -o "$ORG" red-pen-lab >/dev/null 2>&1 || true
echo; echo "Finished. Copy everything above and send it to Claude."
