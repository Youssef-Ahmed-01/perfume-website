#!/usr/bin/env bash
# Back up the JACKAL database. Works for local and production compose.
#   ./scripts/backup.sh                 # local docker-compose.yml
#   COMPOSE_FILE=docker-compose.prod.yml ENV_FILE=.env.production ./scripts/backup.sh
# Backups land in ./backups/ (git-ignored). Copy them OFF the server.
set -euo pipefail
cd "$(dirname "$0")/.."
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.yml}"
ENV_FILE="${ENV_FILE:-.env}"
mkdir -p backups
stamp="$(date +%Y%m%d-%H%M%S)"
out="backups/jackal-db-${stamp}.dump"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T db \
  sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$out"
# Fail loudly if the dump is empty or unreadable.
test -s "$out"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" exec -T db \
  pg_restore --list < "$out" > /dev/null
echo "Backup OK: $out ($(du -h "$out" | cut -f1))"
echo "Keep a copy off this machine/server. Test restores with scripts/restore.sh."
