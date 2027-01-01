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
# The spending stop is set once, from what was spent before, so putting the page live again never adds to it. BUDGET_USD=1.80 ./deploy.sh sets a new one.
STOP_AT="$(on red-pen-desk "cd ~/redpen/desk && npx tsx budget.ts ${BUDGET_USD:-}" | tr -d '\r' | grep '^STOP ')"
LIMIT_USD="$(echo "$STOP_AT" | cut -d' ' -f2)"; SPENT="$(echo "$STOP_AT" | cut -d' ' -f3)"
[[ "$LIMIT_USD" =~ ^[0-9]+\.[0-9]+$ ]] || { echo "STOPPED: could not read the spending stop"; exit 1; }
echo "OK    spent so far: \$$SPENT. AI work stops at \$$LIMIT_USD in all"
PAGE_URL="$(f url -o "$ORG" -s red-pen-desk | grep -oE 'https://[a-z0-9.-]+' | head -1)"
[ -n "$PAGE_URL" ] || { echo "STOPPED: could not read the address of your page"; exit 1; }
for who in teacher judge; do # each code is made once and kept in this folder
  [ -s $who-code.txt ] || (umask 077; LC_ALL=C tr -dc 'a-hjkmnp-z2-9' </dev/urandom 2>/dev/null | head -c 12 > $who-code.txt; echo >> $who-code.txt) || true
  [ "$(tr -d '\n' < $who-code.txt | wc -c)" -ge 12 ] || { echo "STOPPED: could not make the $who code"; exit 1; }
done
[ -s hook-secret.txt ] || (umask 077; LC_ALL=C tr -dc 'a-zA-Z0-9' </dev/urandom 2>/dev/null | head -c 40 > hook-secret.txt) || true
[ "$(wc -c < hook-secret.txt)" -ge 40 ] || { echo "STOPPED: could not make the secret for GitHub"; exit 1; }
tar czf /tmp/redpen-page.tgz page; chmod 644 /tmp/redpen-page.tgz
f file push -o "$ORG" -s red-pen-desk /tmp/redpen-page.tgz /tmp/redpen-page.tgz
on red-pen-desk 'cd ~/redpen && tar xzf /tmp/redpen-page.tgz 2>/dev/null; test -s clean-lab.txt && test -f page/app.js && echo "OK    page copied"; cd desk && npx tsx correct-labels.ts && npx tsx board-setup.ts'
f services register -o "$ORG" -s red-pen-desk http --port 8080 --protocol http --restart always \
  --env "TEACHER_CODE=$(tr -d '\n' < teacher-code.txt)" --env "JUDGE_CODE=$(tr -d '\n' < judge-code.txt)" --env "TEACHER_NAME=${TEACHER_NAME:-Odun}" --env "PAGE_URL=$PAGE_URL" --env JUDGE_PROJECTS=8 --env JUDGE_EACH=2 --env "LIMIT_USD=$LIMIT_USD" \
  --env "HOOK_SECRET=$(tr -d '\n' < hook-secret.txt)" --env "KEEP_AWAKE=sprite-env keep-awake --for 5m" --env "KEEP_AWAKE_RELEASE=sprite-env keep-awake --release" \
  -- /bin/bash -lc 'cd /home/sprite/redpen/desk && export LAB_RESET="$(cat ../clean-lab.txt)" LAB_COLD="$(cat ../lab-cold.txt 2>/dev/null)" && exec npx tsx server.ts >> ../desk.log 2>&1' >/dev/null
f services restart -o "$ORG" -s red-pen-desk http --yes >/dev/null 2>&1 || true
on red-pen-desk 'for i in $(seq 40); do curl -fsS http://localhost:8080/health >/dev/null 2>&1 && ok=1 && break; sleep 1; done; [ "$ok" = 1 ] || { echo "STOPPED: the page did not start"; tail -20 ~/redpen/desk.log; exit 1; }
curl -fsS http://localhost:8080/ | grep -q "<title>Red Pen" && echo "OK    the page answers"
[ "$(curl -s -o /dev/null -w "%{http_code}" -X POST -H "content-type: application/json" -d "{\"student\":\"x\",\"link\":\"a/b\"}" http://localhost:8080/api/submissions)" = 403 ] && echo "OK    strangers cannot spend your credit"
curl -fsS -m 60 http://lab--red-pen-lab.sprite.internal/health >/dev/null && echo "OK    the desk can reach the lab"'
echo "== Sleeping between jobs"
# The desk sleeps when nobody needs it. A page visit, a push on GitHub, or its own 5-minute schedule wakes it.
f file push -o "$ORG" -s red-pen-desk hook-secret.txt /home/sprite/redpen/round-secret.txt
on red-pen-desk 'chmod 600 ~/redpen/round-secret.txt; cat > ~/redpen/round.sh <<"R"
#!/bin/bash
# Run by the schedule of this Sprite. The secret is read from a file, so it is never in the list of programs.
for i in $(seq 30); do curl -fsS -m 3 http://localhost:8080/health >/dev/null 2>&1 && break; sleep 1; done
curl -fsS -m 240 -X POST -H @<(printf "x-round: %s" "$(cat /home/sprite/redpen/round-secret.txt)") http://localhost:8080/hook/round
R
chmod +x ~/redpen/round.sh; sprite-env automation delete look-for-work >/dev/null 2>&1; sprite-env automation create look-for-work --cron "*/5 * * * *" --exec --timeout 300 --after sleep_if_woken -- /bin/bash /home/sprite/redpen/round.sh >/dev/null && echo "OK    it looks for work every 5 minutes, also when it is asleep"; ~/redpen/round.sh >/dev/null && echo "OK    a round works"'
for i in 1 2 3 4; do f config update -o "$ORG" red-pen-desk --auto-idle --idle-timeout 60s >/dev/null && idle=1 && break; sleep 5; done; [ "$idle" = 1 ] && echo "OK    the desk may sleep now"
echo; echo "Your page:"; f url -o "$ORG" -s red-pen-desk
echo; echo "Your teacher code is in teacher-code.txt. Do not share it. The judge code is in judge-code.txt: it marks 8 new projects, 2 for each judge, then stops. Do not paste either to Claude."
