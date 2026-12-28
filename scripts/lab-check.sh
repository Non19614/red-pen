if curl -sS -m 15 -o /dev/null https://example.org/ 2>/dev/null; then echo "FAIL  lab can open an ordinary website"; else echo "OK    lab cannot open an ordinary website"; fi
if curl -sS -m 25 -o /dev/null https://registry.npmjs.org/react/latest; then echo "OK    lab can still install packages"; else echo "FAIL  lab cannot install packages"; fi
n=$(curl -s -m 15 http://sprite.internal/v1/gateway/list | node -e 'let b="";process.stdin.on("data",d=>b+=d).on("end",()=>{try{console.log((JSON.parse(b).connections||[]).length)}catch{console.log("unreadable: "+b.slice(0,150))}})')
if [ "$n" = 0 ]; then echo "OK    lab cannot use any connector"; else echo "FAIL  lab connectors: $n"; fi
