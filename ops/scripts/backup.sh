#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

COMPOSE="docker compose -f compose.yaml -f compose.prod.yaml"
BACKUP_ROOT="${BACKUP_ROOT:-$ROOT_DIR/backups}"
DAILY_DIR="$BACKUP_ROOT/daily"
WEEKLY_DIR="$BACKUP_ROOT/weekly"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DAY_OF_WEEK="$(date -u +%u)"

mkdir -p "$DAILY_DIR" "$WEEKLY_DIR"

DB_BACKUP="$DAILY_DIR/db-${TIMESTAMP}.sql.gz"
UPLOADS_BACKUP="$DAILY_DIR/uploads-${TIMESTAMP}.tar.gz"

echo "==> Backing up PostgreSQL to $DB_BACKUP..."
$COMPOSE exec -T db pg_dump -U "${POSTGRES_USER:-incepto}" -d "${POSTGRES_DB:-incepto}" --clean --if-exists | gzip -9 > "$DB_BACKUP"

echo "==> Backing up uploads_data volume to $UPLOADS_BACKUP..."
$COMPOSE exec -T api tar -czf - -C /app/uploads . > "$UPLOADS_BACKUP"

if [[ "$DAY_OF_WEEK" -eq 7 ]]; then
  cp "$DB_BACKUP" "$WEEKLY_DIR/"
  cp "$UPLOADS_BACKUP" "$WEEKLY_DIR/"
fi

# Retention: 7 days daily, 28 days (4 weeks) weekly
find "$DAILY_DIR" -type f -mtime +7 -delete
find "$WEEKLY_DIR" -type f -mtime +28 -delete

echo "==> Backup completed successfully."
