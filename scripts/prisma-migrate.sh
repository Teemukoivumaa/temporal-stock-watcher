#!/usr/bin/env sh
set -eu

# A small migration helper that waits for DB then runs Prisma migrations & generate
# Usage: DATABASE_URL="postgresql://..." ./scripts/prisma-migrate.sh

# Default to local docker-compose service
DEFAULT_DATABASE_URL="postgresql://temporal:temporal@postgresql:5432/temporal"
: "${DATABASE_URL:=$DEFAULT_DATABASE_URL}"
export DATABASE_URL

SCHEMAS=("packages/temporal-worker/prisma/schema.prisma" "packages/temporal-stock-watcher-website/prisma/schema.prisma")

echo "Using DATABASE_URL=${DATABASE_URL}"

# Try to wait for DB to be ready by attempting a Prisma status check
RETRIES=30
SLEEP=2
COUNT=0
until [ $COUNT -ge $RETRIES ]; do
  if npx prisma migrate status --schema="${SCHEMAS[0]}" >/dev/null 2>&1; then
    echo "Database reachable and Prisma understands it. Proceeding with migrations..."
    break
  fi
  COUNT=$((COUNT + 1))
  echo "Waiting for database... (attempt ${COUNT}/${RETRIES})"
  sleep $SLEEP
done

if [ $COUNT -ge $RETRIES ]; then
  echo "Timed out waiting for database. Exiting." >&2
  exit 1
fi

# Run migrations and generate for each schema (idempotent)
for SCHEMA in "${SCHEMAS[@]}"; do
  echo "Running prisma migrate deploy for schema: $SCHEMA"
  npx prisma migrate deploy --schema="$SCHEMA"
  echo "Generating Prisma client for schema: $SCHEMA"
  npx prisma generate --schema="$SCHEMA"
done

echo "Migrations and client generation complete."