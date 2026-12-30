#!/bin/bash
# build, then run two sets of shootrv checks side by side: dev/bt.sh "set a" "set b" [seconds]
cd /c/Users/NathL/riverview-city || exit 1
if [ -z "$NOBUILD" ]; then node dev/parts/p36.mjs 2>&1 | grep -E "Error|expected"; node --check city.js || exit 1; grep -q "self.riverview = { .*WAY" city.js || { echo BUILD FAILED; exit 1; }; echo BUILT; fi
S=${3:-115}; (timeout $S node dev/shootrv.mjs $1 > /tmp/a.txt 2>&1 & if [ -n "$2" ]; then sleep 5; timeout $S node dev/shootrv.mjs $2 > /tmp/b.txt 2>&1; fi; wait)
head -c ${4:-3800} /tmp/a.txt; [ -n "$2" ] && head -c ${4:-3800} /tmp/b.txt
