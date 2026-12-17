#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

if [[ ! -f .env ]]; then
  echo "ERROR: .env not found in $ROOT_DIR" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

COMPOSE="docker compose -f compose.yaml -f compose.prod.yaml"
BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups/pre-migrate}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DUMP_FILE="$BACKUP_DIR/pre-migrate-${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "==> [1/5] Ensuring PostgreSQL is running and healthy..."
$COMPOSE up -d db
until $COMPOSE exec -T db pg_isready -U "${POSTGRES_USER:-incepto}" -d "${POSTGRES_DB:-incepto}" >/dev/null 2>&1; do
  sleep 2
done

echo "==> [2/5] Creating mandatory pre-migration pg_dump at $DUMP_FILE..."
$COMPOSE exec -T db pg_dump -U "${POSTGRES_USER:-incepto}" -d "${POSTGRES_DB:-incepto}" --clean --if-exists | gzip -9 > "$DUMP_FILE"
if [[ ! -s "$DUMP_FILE" ]]; then
  echo "ERROR: Pre-migration dump is empty: $DUMP_FILE" >&2
  exit 1
fi

rollback_notice() {
  echo ""
  echo "!!! DEPLOY FAILED — ROLLBACK INSTRUCTIONS !!!" >&2
  echo "1. Inspect logs: $COMPOSE logs --tail=100 api web caddy" >&2
  echo "2. Restore pre-migration DB if needed:" >&2
  echo "   gunzip -c $DUMP_FILE | $COMPOSE exec -T db psql -U ${POSTGRES_USER:-incepto} -d ${POSTGRES_DB:-incepto}" >&2
  echo "3. Checkout previous git commit and re-run: $COMPOSE up -d --build" >&2
}
trap rollback_notice ERR

echo "==> [3/5] Applying Drizzle migrations..."
bun run db:migrate

echo "==> [4/5] Building and starting production stack..."
$COMPOSE up -d --build --remove-orphans

echo "==> [5/5] Verifying service health..."
for attempt in $(seq 1 15); do
  if $COMPOSE exec -T api bun -e "fetch('http://127.0.0.1:3001/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" >/dev/null 2>&1; then
    echo "API health check passed."
    break
  fi
  if [[ "$attempt" -eq 15 ]]; then
    echo "ERROR: API health check failed after 15 attempts." >&2
    exit 1
  fi
  sleep 2
done

SITE_DOMAIN="${SITE_DOMAIN:-isdemo.ashukla.dev}"
if curl -fsS -o /dev/null --max-time 10 "https://${SITE_DOMAIN}/" 2>/dev/null; then
  echo "Public HTTPS check passed for https://${SITE_DOMAIN}/"
else
  echo "Note: Public HTTPS check for https://${SITE_DOMAIN}/ did not succeed yet (DNS propagation or TLS issuance may still be in progress)."
fi

trap - ERR
echo "==> Deploy complete."
