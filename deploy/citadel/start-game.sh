#!/bin/bash
set -eu

cd /app
export TS_NODE_TRANSPILE_ONLY=1
export NOG_PORT="${NOG_PORT:-5010}"
export NOG_UI_ORIGIN="${NOG_UI_ORIGIN:-https://nog.casa.devly.sh}"
export NOG_CORE_URL="http://127.0.0.1:${NOG_PORT}"

node -r ts-node/register packages/core/src/index.ts &
core=$!
node -r ts-node/register packages/encounter/src/index.ts &
encounter=$!
node -r ts-node/register packages/npc/src/index.ts &
npc=$!

wait -n
status=$?
kill "$core" "$encounter" "$npc" 2>/dev/null || true
wait || true
exit "$status"
