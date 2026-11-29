#!/usr/bin/env sh
# Rebuilds the app and restarts the production server on port 4310 for the review scripts.
PID=$(netstat -ano 2>/dev/null | grep ":4310" | grep LISTENING | awk '{print $5}' | head -1)
[ -n "$PID" ] && taskkill //PID "$PID" //F >/dev/null 2>&1
cd "$(dirname "$0")/../../apps/mourad" || exit 1
npx next build 2>&1 | grep -E "rror|✓ Compiled|Failed" | head -20
(npx next start -p 4310 >/dev/null 2>&1 &)
for i in $(seq 1 60); do
  [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:4310/)" = "200" ] && echo "serving on 4310" && exit 0
  node -e "setTimeout(()=>{},500)"
done
echo "server did not start" && exit 1
