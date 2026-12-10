#!/usr/bin/env bash
# Migraciones + prueba de humo (validar.sh) y después las funciones del entrenador (0011).
# Uso: DATABASE_URL=postgres://… ./probar_entrenador.sh   (por defecto: base local "idiomas_test")
set -euo pipefail
cd "$(dirname "$0")"
./validar.sh
psql -v ON_ERROR_STOP=1 -q -d "${DATABASE_URL:-idiomas_test}" -f probar_entrenador.sql
