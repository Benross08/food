#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/home/ubuntu/food"
DB_PATH="${APP_DIR}/data/food.db"
BACKUP_DIR="/home/ubuntu/backups/food"
RETENTION_DAYS=14

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

if [ ! -f "$DB_PATH" ]; then
  echo "[$(date -Iseconds)] Base introuvable : $DB_PATH"
  exit 1
fi

STAMP=$(date +%Y-%m-%d_%H-%M)
OUT_FILE="${BACKUP_DIR}/food_${STAMP}.db"

# Sauvegarde SQLite en ligne cohérente (gère le mode WAL proprement)
node -e "
const Database = require('${APP_DIR}/node_modules/better-sqlite3');
const db = new Database('${DB_PATH}', { readonly: true });
db.backup('${OUT_FILE}')
  .then(() => { db.close(); process.exit(0); })
  .catch((err) => { console.error(err); process.exit(1); });
"

gzip -f "$OUT_FILE"
chmod 600 "${OUT_FILE}.gz"

# Rétention 14 jours
find "$BACKUP_DIR" -maxdepth 1 -type f -name 'food_*.db.gz' -mtime +${RETENTION_DAYS} -delete

echo "[$(date -Iseconds)] Backup OK : ${OUT_FILE}.gz"
