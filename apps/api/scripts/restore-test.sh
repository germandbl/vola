#!/usr/bin/env bash
# Prueba que un respaldo se puede restaurar: lo carga en un PostgreSQL nuevo y vacío dentro de Docker
# y compara cuántas filas tiene cada tabla con la base original. Al terminar borra el contenedor.
# Uso: DATABASE_URL=postgres://... pnpm --filter ./apps/api db:restore-test backups/vola-AAAAMMDD-HHMMSS.dump
set -euo pipefail

: "${DATABASE_URL:?Definí DATABASE_URL con la base de la que salió el respaldo, para comparar}"
backup_file="${1:?Pasá la ruta del respaldo, por ejemplo backups/vola-20261210-190000.dump}"

readonly POSTGRES_IMAGE="postgres:18"
readonly CONTAINER="vola-restore-test"
readonly RESTORED_URL="postgres://postgres:postgres@localhost:5432/vola_restore"
readonly COUNT_ROWS_SQL="
  select table_name || ' ' || (xpath('/row/count/text()',
    query_to_xml(format('select count(*) from public.%I', table_name), false, true, '')))[1]::text
  from information_schema.tables
  where table_schema = 'public' and table_type = 'BASE TABLE'
  order by table_name;"

docker rm --force "$CONTAINER" > /dev/null 2>&1 || true
trap 'docker rm --force "$CONTAINER" > /dev/null' EXIT

docker run --detach --name "$CONTAINER" \
  --env POSTGRES_PASSWORD=postgres --env POSTGRES_DB=vola_restore \
  "$POSTGRES_IMAGE" > /dev/null
until docker exec "$CONTAINER" pg_isready --username postgres --dbname vola_restore > /dev/null 2>&1; do
  sleep 1
done

started_at=$(date +%s)
docker exec --interactive "$CONTAINER" \
  pg_restore --no-owner --no-privileges --exit-on-error --dbname "$RESTORED_URL" < "$backup_file"
restore_seconds=$(( $(date +%s) - started_at ))

original_counts=$(docker run --rm "$POSTGRES_IMAGE" psql "$DATABASE_URL" --tuples-only --no-align --command "$COUNT_ROWS_SQL")
restored_counts=$(docker exec "$CONTAINER" psql "$RESTORED_URL" --tuples-only --no-align --command "$COUNT_ROWS_SQL")

echo "Restauración terminada en ${restore_seconds}s. Filas por tabla (original | restaurada):"
paste -d '|' <(echo "$original_counts") <(echo "$restored_counts")

if [ "$original_counts" != "$restored_counts" ]; then
  echo "Resultado: FALLÓ, las filas no coinciden."
  exit 1
fi
echo "Resultado: OK, todas las tablas tienen las mismas filas."
