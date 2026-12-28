#!/bin/bash
# Puts Red Pen's page live on red-pen-desk. The page stays private to your Fly.io login until you choose to open it.
# Marking a project uses AI credit. Putting the page live, opening clips and "Do these clicks again now" do not.
set -eo pipefail; trap 'echo "STOPPED at line $LINENO. Paste this to Claude."' ERR
cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; export COPYFILE_DISABLE=1
f() { "$FLY" sprites "$@"; }
on() { f exec -o "$ORG" -s "$1" --no-stdin --no-port-forward --timeout "${3:-5m}" -- bash -lc "$2"; }
[ -f page/app.js ] || { echo "STOPPED: the page folder is missing"; exit 1; }

./prepare.sh | grep -v "^Finished"

echo "== Putting the page live"
f start -o "$ORG" red-pen-desk >/dev/null 2>&1 || true; f start -o "$ORG" red-pen-lab >/dev/null 2>&1 || true
for who in teacher judge; do # each code is made once and kept in this folder
  [ -s $who-code.txt ] || (umask 077; LC_ALL=C tr -dc 'a-hjkmnp-z2-9' </dev/urandom 2>/dev/null | head -c 12 > $who-code.txt; echo >> $who-code.txt) || true
  [ "$(tr -d '\n' < $who-code.txt | wc -c)" -ge 12 ] || { echo "STOPPED: could not make the $who code"; exit 1; }
done
tar czf /tmp/redpen-page.tgz page; chmod 644 /tmp/redpen-page.tgz
f file push -o "$ORG" -s red-pen-desk /tmp/redpen-page.tgz /tmp/redpen-page.tgz
on red-pen-desk 'cd ~/redpen && tar xzf /tmp/redpen-page.tgz 2>/dev/null; test -s clean-lab.txt && test -f page/app.js && echo "OK    page copied"; cd desk && npx tsx correct-labels.ts'
f services register -o "$ORG" -s red-pen-desk http --port 8080 --protocol http --restart always \
  --env "TEACHER_CODE=$(tr -d '\n' < teacher-code.txt)" --env "JUDGE_CODE=$(tr -d '\n' < judge-code.txt)" --env JUDGE_PROJECTS=3 --env "LIMIT_USD=${LIMIT_USD:-7.50}" \
  -- /bin/bash -lc 'cd /home/sprite/redpen/desk && export LAB_RESET="$(cat ../clean-lab.txt)" && exec npx tsx server.ts >> ../desk.log 2>&1' >/dev/null
f services restart -o "$ORG" -s red-pen-desk http --yes >/dev/null 2>&1 || true
on red-pen-desk 'for i in $(seq 40); do curl -fsS http://localhost:8080/health >/dev/null 2>&1 && ok=1 && break; sleep 1; done; [ "$ok" = 1 ] || { echo "STOPPED: the page did not start"; tail -20 ~/redpen/desk.log; exit 1; }
curl -fsS http://localhost:8080/ | grep -q "<title>Red Pen" && echo "OK    the page answers"
[ "$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "content-type: application/json" -d "{\"student\":\"x\",\"link\":\"a/b\"}" http://localhost:8080/api/submissions)" = 403 ] && echo "OK    strangers cannot spend your credit"
curl -fsS -m 60 http://lab--red-pen-lab.sprite.internal/health >/dev/null && echo "OK    the desk can reach the lab"'
echo; echo "Your page:"; f url -o "$ORG" -s red-pen-desk
echo; echo "Your teacher code is in teacher-code.txt. Do not share it. The judge code is in judge-code.txt: it marks 3 new projects, then stops. Do not paste either to Claude."
