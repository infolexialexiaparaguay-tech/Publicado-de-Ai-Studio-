#!/usr/bin/env bash
set -euo pipefail

# Restauración verificada de copia de seguridad de LexIAParaguay
# Uso: DATABASE_URL="postgres://..." PRIVATE_STORAGE_DIR="./storage/private_docs" ./scripts/restore.sh ./backups/lexia_backup_YYYYMMDDTHHMMSSZ

BACKUP_DIR="${1:-}"
STORAGE_DIR="${PRIVATE_STORAGE_DIR:-./storage/private_docs}"

if [[ -z "${BACKUP_DIR}" || ! -d "${BACKUP_DIR}" ]]; then
  echo "Uso: DATABASE_URL=... ./scripts/restore.sh <directorio_backup>" >&2
  exit 1
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "ERROR: Debes exportar DATABASE_URL antes de restaurar." >&2
  exit 1
fi

if ! command -v pg_restore >/dev/null 2>&1; then
  echo "ERROR: No se encontró el binario pg_restore en PATH." >&2
  exit 1
fi

echo "[1/3] Verificando integridad criptográfica SHA-256..."
(
  cd "${BACKUP_DIR}"
  sha256sum -c SHA256SUMS
)

echo "[2/3] Restaurando base de datos PostgreSQL..."
pg_restore --clean --if-exists --no-owner --no-privileges --dbname="${DATABASE_URL}" "${BACKUP_DIR}/database.dump"

echo "[3/3] Restaurando archivos privados en ${STORAGE_DIR}..."
mkdir -p "$(dirname "${STORAGE_DIR}")"
tar -xzf "${BACKUP_DIR}/private_storage.tar.gz" -C "$(dirname "${STORAGE_DIR}")"

echo "Restauración completada y verificada correctamente."
