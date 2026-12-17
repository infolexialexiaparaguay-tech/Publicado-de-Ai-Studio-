#!/usr/bin/env bash
set -euo pipefail

# Copia de seguridad integral de LexIAParaguay (PostgreSQL + almacenamiento privado)
# Uso: DATABASE_URL="postgres://..." PRIVATE_STORAGE_DIR="./storage/private_docs" ./scripts/backup.sh [directorio_destino]

DEST_ROOT="${1:-./backups}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BACKUP_DIR="${DEST_ROOT}/lexia_backup_${TIMESTAMP}"
STORAGE_DIR="${PRIVATE_STORAGE_DIR:-./storage/private_docs}"

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: Debes exportar DATABASE_URL antes de ejecutar el respaldo." >&2
  exit 1
fi

if ! command -v pg_dump >/dev/null 2>&1; then
  echo "ERROR: No se encontró el binario pg_dump en PATH." >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"

echo "[1/3] Generando volcado lógico de PostgreSQL..."
pg_dump --format=custom --no-owner --no-privileges --file="${BACKUP_DIR}/database.dump" "${DATABASE_URL}"

echo "[2/3] Empaquetando almacenamiento privado (${STORAGE_DIR})..."
if [[ -d "${STORAGE_DIR}" ]]; then
  tar -czf "${BACKUP_DIR}/private_storage.tar.gz" -C "$(dirname "${STORAGE_DIR}")" "$(basename "${STORAGE_DIR}")"
else
  echo "Aviso: ${STORAGE_DIR} no existe; creando archivo vacío de respaldo."
  tar -czf "${BACKUP_DIR}/private_storage.tar.gz" --files-from /dev/null
fi

echo "[3/3] Calculando sumas de verificación SHA-256..."
(
  cd "${BACKUP_DIR}"
  sha256sum database.dump private_storage.tar.gz > SHA256SUMS
)

echo "Respaldo completado con éxito en: ${BACKUP_DIR}"
cat "${BACKUP_DIR}/SHA256SUMS"
