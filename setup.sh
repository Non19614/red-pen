#!/bin/bash
# Makes the two Sprites: red-pen-desk (thinks, holds the connectors) and red-pen-lab (runs student code, locked).
# Safe to run again. ORG can be changed: ORG=my-org ./setup.sh
set -eo pipefail; cd "$(dirname "$0")"; ORG="${ORG:-personal}"; FLY="${FLY:-fly}"; f() { "$FLY" sprites "$@"; }
say() { printf '\n== %s\n' "$1"; }; run() { s="$1"; shift; f exec -o "$ORG" -s "$s" --no-stdin --no-port-forward --timeout 15m -- bash -lc "$1"; }
have() { f list -o "$ORG" -q | grep -qx "$1"; }
f --help >/dev/null 2>&1 || { echo "Your fly tool is too old. Run: fly version upgrade"; exit 1; }
say "Making the two computers"
have red-pen-desk || f create -o "$ORG" red-pen-desk --skip-console --label redpen-desk --max-cpus 1 --max-ram-gb 1 --no-auto-idle
have red-pen-lab || f create -o "$ORG" red-pen-lab --skip-console --label redpen-lab --max-cpus 4 --max-ram-gb 4 --idle-timeout 20m
f labels add -o "$ORG" redpen-desk red-pen-desk; f labels add -o "$ORG" redpen-lab red-pen-lab
say "Copying the code"
export COPYFILE_DISABLE=1; tar czf /tmp/redpen-code.tgz --exclude node_modules lab desk jobs.json
for s in red-pen-desk red-pen-lab; do f file push -o "$ORG" -s $s /tmp/redpen-code.tgz /tmp/redpen-code.tgz; done
say "Desk: installing"
run red-pen-desk 'node --version && mkdir -p ~/redpen && cd ~/redpen && tar xzf /tmp/redpen-code.tgz && rm -rf lab && cd desk && npm install --no-audit --no-fund'
say "Lab: installing the browser (a few minutes)"
f network-policy reset -o "$ORG" -s red-pen-lab --yes
run red-pen-lab 'node --version && mkdir -p ~/redpen && cd ~/redpen && tar xzf /tmp/redpen-code.tgz && rm -rf desk jobs.json && cd lab && npm install --no-audit --no-fund && npx playwright install --with-deps chromium'
say "Lab: starting it and locking its internet"
f services register -o "$ORG" -s red-pen-lab lab --port 8080 --protocol http --env LAB_WORK=/home/sprite/lab-work -- /bin/bash -lc 'cd /home/sprite/redpen/lab && exec npx tsx worker.ts'
f network-policy set -o "$ORG" -s red-pen-lab --file scripts/lab-policy.json --yes
say "Letting only the desk talk to the lab"
f grants create -o "$ORG" redpen-desk-to-lab --service lab --source-label redpen-desk --target-label redpen-lab --description 'The desk may ask the lab to use a project' || echo "(already there)"
say "Checking everything"
run red-pen-desk 'cd ~/redpen/desk && npx tsx check.ts'
run red-pen-lab 'curl -sS -m 15 -o /dev/null https://example.org/ 2>/dev/null && echo "FAIL  lab can open an ordinary website" || echo "OK    lab cannot open an ordinary website"; if curl -s -m 15 http://sprite.internal/v1/gateway/list | node -e "let b=\"\";process.stdin.on(\"data\",d=>b+=d).on(\"end\",()=>{const c=(JSON.parse(b).connections||[]).length;console.log(c+\" connectors usable\");process.exit(c?1:0)})"; then echo "OK    lab cannot use any connector"; else echo "FAIL  lab connector check"; fi'
echo; echo "Setup finished. If every line above says OK, run: ./tools-check.sh and then ./deploy.sh"
