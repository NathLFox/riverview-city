# traffic and your own car on the slopes, side by side
(timeout 100 node dev/shootrv.mjs arslope 2>&1 | tail -n +2 | tr -d '\n ' | sed 's/"trafficS/\n"trafficS/'; echo) & (sleep 5; timeout 100 node dev/shootrv.mjs arslopeme 2>&1 | tail -n +2 | tr -d '\n ' | sed 's/"you/\n"you/g'; echo); wait
