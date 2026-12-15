#!/usr/bin/env bash
# Restore an JACKAL database backup made by scripts/backup.sh.
#   ./scripts/restore.sh backups/jackal-db-YYYYMMDD-HHMMSS.dump
# WARNING: this REPLACES the current database contents. It asks first.
# Test mode (restores into a scratch database, touches nothing real):
#   TEST_RESTORE=1 ./scripts/restore.sh backups/jackal-db-....dump
set -euo pipefail
cd "$(dirname "$0")/.."
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.yml}"
ENV_FILE="${ENV_FILE:-.env}"
dump="${1:?usage: restore.sh <backup.dump>}"
test -s "$dump"
compose() { docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" "$@"; }

if [ "${TEST_RESTORE:-0}" = "1" ]; then
  echo "Test restore into scratch database jackal_restore_test ..."
  compose exec -T db sh -c 'dropdb -U "$POSTGRES_USER" --if-exists jackal_restore_test && createdb -U "$POSTGRES_USER" jackal_restore_test'
  compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d jackal_restore_test --no-owner' < "$dump"
  compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d jackal_restore_test -tAc "SELECT count(*) FROM shop_product"' \
    | xargs echo "Perfumes in restored backup:"
  compose exec -T db sh -c 'dropdb -U "$POSTGRES_USER" jackal_restore_test'
  echo "Test restore OK. Real database was not touched."
  exit 0
fi

read -r -p "This REPLACES the current JACKAL database with $dump. Type RESTORE to continue: " answer
[ "$answer" = "RESTORE" ] || { echo "Cancelled."; exit 1; }
compose stop backend frontend || true
compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < "$dump"
compose up -d
echo "Restore done. Check the shop and Admin before telling customers."
