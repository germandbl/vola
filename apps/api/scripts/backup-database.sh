#!/usr/bin/env bash
# Saca un respaldo completo de la base a la que apunta DATABASE_URL, en apps/api/backups/.
# Usa pg_dump dentro de Docker para no instalar PostgreSQL en la computadora.
# Uso: DATABASE_URL=postgres://... pnpm --filter ./apps/api db:backup
set -euo pipefail

: "${DATABASE_URL:?Definí DATABASE_URL con la base que querés respaldar}"

# pg_dump tiene que ser de la misma versión mayor que el servidor o más nueva.
readonly POSTGRES_IMAGE="postgres:18"
readonly BACKUP_DIR="backups"

mkdir -p "$BACKUP_DIR"
backup_file="$BACKUP_DIR/vola-$(date +%Y%m%d-%H%M%S).dump"

docker run --rm "$POSTGRES_IMAGE" \
  pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL" > "$backup_file"

echo "Respaldo guardado en apps/api/$backup_file ($(du -h "$backup_file" | cut -f1))"
