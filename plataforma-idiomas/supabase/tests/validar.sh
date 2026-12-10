#!/usr/bin/env bash
# Aplica las migraciones en una base de datos PostgreSQL desechable y ejecuta la prueba de humo.
# Uso: DATABASE_URL=postgres://… ./validar.sh   (por defecto: base local "idiomas_test")
set -euo pipefail
cd "$(dirname "$0")"
DB="${DATABASE_URL:-idiomas_test}"
if [[ -z "${DATABASE_URL:-}" ]]; then dropdb --if-exists idiomas_test && createdb idiomas_test; fi
psql -v ON_ERROR_STOP=1 -q -d "$DB" -f 00_stub_supabase.sql
for f in ../migrations/*.sql; do
  echo "→ $(basename "$f")"
  psql -v ON_ERROR_STOP=1 -q -d "$DB" -f "$f"
done
psql -v ON_ERROR_STOP=1 -d "$DB" -f 99_prueba_humo.sql
echo "✔ Esquema válido y prueba de humo superada"
