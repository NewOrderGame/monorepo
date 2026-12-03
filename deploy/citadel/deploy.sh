#!/bin/sh
set -eu

root=$(CDPATH= cd -- "$(dirname "$0")/../.." && pwd)
host=devlysh@citadel.stronghold
dest=/home/devlysh/Docker/nog
envfile=$(mktemp)
trap 'rm -f "$envfile"' EXIT

python3 "$root/deploy/citadel/assemble-env.py" > "$envfile"

rsync -az --delete \
  --exclude node_modules \
  --exclude .git \
  --exclude dist \
  --exclude build \
  --exclude coverage \
  --exclude .env \
  --exclude '.env.*' \
  --exclude '!.env.example' \
  "$root/" "$host:$dest/"

ssh "$host" "mkdir -p $dest/deploy/citadel"
scp "$envfile" "$host:$dest/deploy/citadel/.env"
ssh "$host" "cd $dest && docker compose -f deploy/citadel/compose.yml up -d --build"
