# ESTADO REAL Y GUÍA DE DESPLIEGUE — LexIAParaguay

Documento técnico de entrega verificable que describe con transparencia el estado real del sistema tras la implementación integral de seguridad, persistencia multi-tenant, IA local prioritaria, OCR documental, RAG híbrido y auditoría automatizada.

---

## 1. Diagnóstico Inicial vs. Estado Final

| Área | Estado inicial detectado | Estado final implementado en código |
|---|---|---|
| **Persistencia y sesiones** | Dependencia de `localStorage`, cabecera manipulable `x-lexia-workspace-id` y adaptadores pasivos sin esquema SQL versionado. | Esquema PostgreSQL multi-tenant con Row Level Security (`migrations/001..003`), sesiones `HttpOnly` (`lexia_sid`), hashing `scrypt`, protección CSRF (`x-lexia-csrf`), RBAC y rechazo `403 TENANT_ISOLATION_VIOLATION` ante cualquier header ajeno. En producción sin `DATABASE_URL` el servidor rechaza persistir en memoria volátil. |
| **Proveedor de IA** | Acoplamiento exclusivo a `@google/genai` y fallo si faltaba `GEMINI_API_KEY`. | Interfaz única `AIProvider` (`server/aiProvider.ts`) con prioridad para **Ollama local** (`http://127.0.0.1:11434`), control de concurrencia (`BoundedSemaphore`), timeouts, bloqueo explícito de salidas externas (`AI_DISABLE_EXTERNAL=true`) y soporte opcional para Gemini. |
| **OCR e ingesta documental** | Extracción dependiente de envío de archivos a API externa sin disco privado ni OCR local. | `server/ocrService.ts` ejecuta extracción nativa real de PDF (`pdf-parse` v2), OCR Tesseract en imágenes/PDFs escaneados (`tesseract` CLI / `tesseract.js` + `pdftoppm`), validación de *magic bytes*, rechazo `422 CORRUPT_PDF`, huella **SHA-256** y almacenamiento en `PRIVATE_STORAGE_DIR` fuera de `/public`. |
| **RAG y normativa PY** | Índice estático sin importación verificable ni embeddings locales. | `server/knowledgeService.ts` combina `normativeIndex.ts`, tablas `normative_sources`/`normative_articles` en PostgreSQL (solo dominios oficiales `.gov.py`), `document_chunks` aislados por `tenant_id` y ranking híbrido léxico + coseno vectorial (`nomic-embed-text` / `pgvector`). |
| **Catálogo multiagente** | 54 agentes declarados de forma homogénea sin contrato ni desglose de dependencias. | `server/agentsRegistry.ts` expone `expectedInput`, `expectedOutput`, `sharedService`, `verificationState` y `certificationNotice` sin declarar certificaciones ficticias. |
| **Calidad automatizada** | Sin suite de pruebas ejecutables. | 4 suites (`tests/*.test.ts`, 11 casos) ejecutadas con `npm test`, más scripts de migración, creación de administrador, benchmark de Ollama y respaldo/restauración. |

---

## 2. Inventario Real de 54 Agentes y Módulos Verificados

El catálogo canónico (`AGENT_CATALOG_54` en `server/agentsRegistry.ts`, expuesto en `GET /api/agents/governance`) clasifica los **54 roles especializados** en 4 estados verificables en tiempo de ejecución:

- **`operativo_verificado`**: Lógica determinística o servicio backend activo y verificado sin bloqueos externos pendientes (incluye orquestador `#151`, verificadores `#9`, `#152`, `#153`, `#154`, aislamiento `#155`, compuerta humana `#157`, bitácora `#158`, integridad SHA-256 `#156`, plazos CPC `#33`, liquidación `#118`, gobernanza `#148`, privacidad `#141-#146`, y los agentes `real-ai` cuando `AIProvider` responde `ok`).
- **`parcial`**: Requiere curación/importación periódica oficial o persistencia PostgreSQL activa (por ejemplo `#3 Jurisprudencia CSJ`, `#8 Actualizaciones Normativas PY-10`, `#119 Sincronización Portal Cliente`, `#120 Automatizaciones`, `PY-10-DPD Ley 7593/2025`).
- **`bloqueado_por_dependencia`**: Depende de un daemon externo no activo en el entorno actual (por ejemplo modelos Ollama/Gemini si no están levantados) o credenciales institucionales externas aún no disponibles (`PY-7-DGRP`, `PY-9-SGT apps.csj.gov.py`).

> **Nota explícita de honestidad técnica**: LexIAParaguay no declara *"54 agentes certificados en producción"*. Cada agente informa en vivo si su servicio compartido está operativo o a la espera de infraestructura externa.

---

## 3. Requisitos e Instalación Paso a Paso

### Requisitos previos (gratuitos y autogestionables)
- **Node.js 22 LTS** y `npm`
- **PostgreSQL 15+** (recomendado con extensión `pgvector` para búsqueda vectorial nativa)
- **Ollama** (para IA local gratuita y confidencial)
- **Tesseract OCR (`spa`) y Poppler (`pdftoppm`)** (opcional en local / incluido en `Dockerfile`, necesario únicamente para PDFs escaneados sin texto digital)

### A. Instalación en Linux / Ubuntu / Debian (Bash)

```bash
# 1. Dependencias de sistema para OCR local en español y PostgreSQL
sudo apt-get update
sudo apt-get install -y postgresql postgresql-contrib tesseract-ocr tesseract-ocr-spa poppler-utils curl

# 2. Instalar Ollama y descargar modelos locales gratuitos
curl -fsSL https://ollama.com/install.sh | sh
ollama pull qwen2.5:7b-instruct
ollama pull nomic-embed-text

# 3. Crear base de datos y usuario en PostgreSQL
sudo -u postgres psql -c "CREATE USER lexia WITH PASSWORD 'CAMBIAR_PASSWORD_SEGURA';"
sudo -u postgres psql -c "CREATE DATABASE lexiaparaguay OWNER lexia;"

# 4. Instalar dependencias Node.js, configurar .env y migrar
npm install
cp .env.example .env
# Edita .env con DATABASE_URL y SESSION_SECRET (openssl rand -hex 32)
npm run migrate
npm run create-admin admin@tu-estudio.py ClaveSegura2026! "Dr. Nombre Apellido" "Estudio Jurídico PY"

# 5. Probar, compilar y ejecutar
npm test
npm run benchmark:ai
npm run build
npm start
```

### B. Instalación en Windows 11 / Server (PowerShell)

```powershell
# 1. Instalar Node.js 22 LTS, PostgreSQL 16 y Ollama desde instaladores oficiales o winget
winget install OpenJS.NodeJS.LTS
winget install PostgreSQL.PostgreSQL.16
winget install Ollama.Ollama

# 2. Descargar modelos locales en Ollama
ollama pull qwen2.5:7b-instruct
ollama pull nomic-embed-text

# 3. (Opcional para PDFs escaneados) Instalar Tesseract OCR (con idioma spa) y Poppler en PATH

# 4. Configurar proyecto
npm install
Copy-Item .env.example .env
# Genera SESSION_SECRET seguro en PowerShell:
[Convert]::ToHexString((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
# Edita .env agregando DATABASE_URL="postgresql://postgres:TU_CLAVE@127.0.0.1:5432/lexiaparaguay" y SESSION_SECRET

# 5. Migrar esquema, crear usuario administrador y compilar
npm run migrate
npm run create-admin admin@tu-estudio.py ClaveSegura2026! "Dr. Nombre Apellido" "Estudio Jurídico PY"
npm test
npm run benchmark:ai
npm run build
npm start
```

---

## 4. Configuración de `.env`

Archivo base sin secretos en `/.env.example`:

- `PORT=3000`, `NODE_ENV=production`, `APP_URL`, `ALLOWED_ORIGIN`: origen permitido para políticas CORS y cookies.
- `DATABASE_URL`: cadena de conexión PostgreSQL. Obligatoria en `NODE_ENV=production`.
- `ALLOW_INSECURE_DEV_STORE=false`: mantener siempre en `false` en servidor real; solo `true` en pruebas automáticas aisladas.
- `SESSION_SECRET`: cadena aleatoria de al menos 32 bytes hexadecimales para firma HMAC de tokens de sesión (`lexia_sid`).
- `AI_PROVIDER=ollama` y `AI_DISABLE_EXTERNAL=true`: prioriza Ollama local y bloquea envíos a APIs externas de IA.
- `OLLAMA_BASE_URL=http://127.0.0.1:11434`, `OLLAMA_MODEL=qwen2.5:7b-instruct`, `OLLAMA_RESEARCH_MODEL=qwen2.5:14b-instruct`, `OLLAMA_EMBED_MODEL=nomic-embed-text`.
- `AI_MAX_CONCURRENCY=3`, `AI_TIMEOUT_MS=45000`: protección de cola y memoria ante cargas simultáneas.
- `GEMINI_API_KEY`: opcional; se mantiene únicamente en servidor y solo opera si `AI_DISABLE_EXTERNAL=false` y `AI_PROVIDER=gemini` o `auto` sin Ollama.
- `PRIVATE_STORAGE_DIR=./storage/private_docs`, `MAX_UPLOAD_BYTES=10485760`, `OCR_LANGS=spa`, `TESSDATA_PREFIX`.

---

## 5. Base de Datos, Migraciones `up`/`down` y Políticas RLS

Las migraciones SQL idempotentes están en `/migrations` y se ejecutan mediante `server/migrate.ts`:

1. `001_initial_auth_and_tenants.up.sql` / `.down.sql`: tablas `schema_migrations`, `tenants`, `users`, `memberships`, `sessions` y `auth_rate_limits`.
2. `002_domain_persistence.up.sql` / `.down.sql`: tablas `workspace_records`, `cases`, `clients`, `tasks`, `private_documents`, `document_pages`, `document_chunks`, `ingestion_jobs`, `audit_trail`, `human_reviews`, `breach_incidents`, `ai_executions`, `normative_sources`, `normative_articles`, con **Row Level Security (`ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`)** filtrando por `current_setting('app.current_tenant_id', true)`.
3. `003_pgvector_optional.up.sql` / `.down.sql`: intenta habilitar la extensión `vector` y columnas/índices opcionales; si `pgvector` no está instalado en el servidor PostgreSQL, la migración registra el aviso sin romper el sistema y el RAG opera en modo léxico + coseno JSON.

Comandos disponibles:
```bash
npm run migrate        # Aplica migraciones pendientes en orden
npm run migrate:down   # Revierte la última migración aplicada
```

---

## 6. IA Local Gratuita (Ollama) + Configuración + Benchmark

El proveedor local `OllamaProvider` consume directamente:
- `GET /api/tags` para verificar disponibilidad real y existencia del modelo configurado.
- `POST /api/chat` (`stream: false` y `stream: true` NDJSON) para consultas, streaming SSE y salidas JSON estructuradas (`format: schema | 'json'`).
- `POST /api/embeddings` con `nomic-embed-text` para generar vectores de fragmentos normativos y documentos privados.

Para verificar latencia y disponibilidad en tu servidor o PC:
```bash
npm run benchmark:ai
```

---

## 7. OCR e Ingesta Documental

Pipeline ejecutado íntegramente en servidor (`server/ocrService.ts` + `POST /api/documents/ocr-extract`):
1. Valida firma binaria (*magic bytes* `%PDF`, PNG, JPEG, WEBP o UTF-8) y límite `MAX_UPLOAD_BYTES` (10 MB por defecto).
2. Calcula huella criptográfica **SHA-256** del buffer original y guarda el binario en `${PRIVATE_STORAGE_DIR}/${tenantId}/<uuid>.<ext>` (protegido contra *path traversal*).
3. Para PDFs digitales ejecuta `pdf-parse` v2 (`PDFParse.getText()`). Si el promedio de caracteres por página es inferior a `35`, intenta rasterizar con `pdftoppm` y aplicar OCR Tesseract (`spa`).
4. Si el PDF está dañado responde **HTTP 422 `CORRUPT_PDF`**; si el PDF es escaneado y el host carece de `pdftoppm`/`tesseract-ocr-spa`, responde **HTTP 422 `SCANNED_PDF_OCR_DEPS_MISSING`** de forma explícita.
5. Indexa páginas y *chunks* en `document_pages` / `document_chunks` y permite descarga autenticada verificada exclusivamente para el tenant propietario (`GET /api/documents/indexed/:docId/download`).

---

## 8. Pruebas Automáticas Ejecutadas vs. Verificaciones Pendientes Externas

### Pruebas automáticas ejecutadas y aprobadas en este entorno (`npm test`: 4 suites, 11/11 pruebas)
- `tests/auth-isolation.test.ts` (3/3 OK): acceso anónimo rechazado (`401`), registro y cookie `HttpOnly`, rechazo CSRF sin `x-lexia-csrf` (`403`), bloqueo de suplantación por `x-lexia-workspace-id` (`403 TENANT_ISOLATION_VIOLATION`), aislamiento de `workspace_records`, `human-review` y `audit-trail` entre Tenant A y Tenant B, RBAC para rol `lectura` (`403 FORBIDDEN_ROLE`) y revocación tras `logout`.
- `tests/persistence-and-ocr.test.ts` (3/3 OK): generación programática de un PDF 1.4 válido y extracción real con `pdf-parse` v2 (`ocrMethod === 'pdf_native'`), SHA-256 exacto, descarga binaria privada verificada para el tenant propietario y `404` para otro tenant, rechazo `422` ante PDF corrupto, bloqueo de *path traversal* y verificación del calendario judicial 2026 (`FERIADOS_SET`).
- `tests/ollama-and-rag.test.ts` (3/3 OK): mock HTTP local de Ollama (`/api/tags`, `/api/chat` en JSON y streaming NDJSON, `/api/embeddings`), consumo completo de `/api/chat` y `/api/chat/stream` (eventos SSE `status`, `chunk`, `done`), importación de fuente oficial `.gov.py` y rechazo de dominio externo no oficial (`400`), Q&A RAG híbrido sobre documento indexado (`hybrid-vector+lexical`) y degradación controlada `503 AI_PROVIDER_UNAVAILABLE` con Ollama caído.
- `tests/agents-54.test.ts` (2/2 OK): validación de los 54 agentes con `expectedInput`, `expectedOutput`, `sharedService`, `verificationState` y `certificationNotice`, planificación multiagente, detección de citas no verificadas en `verifyLegalResponse` y detección determinística de `[COMPLETAR: ...]` en `POST /api/documents/validate`.

### Verificaciones externas pendientes en el host destino del usuario (no corren dentro del sandbox de AI Studio)
1. Ejecución real de `npm run migrate` y `npm run migrate:down` contra una instancia activa de **PostgreSQL 15+** (y comprobación de extensión `pgvector` si se desea activar).
2. Ejecución de `npm run benchmark:ai` y chat en vivo contra un daemon real de **Ollama** (`ollama serve` con `qwen2.5:7b-instruct` y `nomic-embed-text`).
3. Prueba de PDF escaneado sin capa de texto con binarios del sistema **`tesseract-ocr-spa`** y **`poppler-utils` (`pdftoppm`)** instalados (en Docker ya están incluidos en `Dockerfile`).
4. Prueba en caliente de `scripts/backup.sh` y `scripts/restore.sh` contra PostgreSQL real usando `pg_dump` y `pg_restore`.

---

## 9. Despliegue Docker y Producción

El `Dockerfile` incluido instala `tesseract-ocr`, `tesseract-ocr-spa` y `poppler-utils`, compila frontend (`vite build`) y backend (`server.js` con `esbuild`) y expone el puerto `8080` (configurable con `PORT`).

```bash
# Construir imagen autónoma
docker build -t lexiaparaguay:latest .

# Ejecutar con volumen persistente para archivos privados y PostgreSQL externo / red Docker
docker run -d --name lexiapy \
  -p 3000:8080 \
  --env-file .env \
  -v lexia_private_docs:/app/storage/private_docs \
  lexiaparaguay:latest
```

Verifica arranque en producción mediante:
- `GET /api/health` -> estado general del proceso (`200 OK`).
- `GET /api/ready` -> verifica conexión PostgreSQL (`persistent: true` obligatorio en producción) y configuración `SESSION_SECRET`.

---

## 10. Copias de Seguridad y Restauración

Scripts listos en `/scripts` (permisos de ejecución aplicados):

- **Respaldo completo (`scripts/backup.sh`)**: ejecuta `pg_dump --format=custom`, comprime `PRIVATE_STORAGE_DIR` en `private_storage.tar.gz` y genera el manifiesto criptográfico `SHA256SUMS`.
  ```bash
  DATABASE_URL="postgresql://lexia:CLAVE@127.0.0.1:5432/lexiaparaguay" \
  PRIVATE_STORAGE_DIR="./storage/private_docs" \
  ./scripts/backup.sh ./backups
  ```
- **Restauración verificada (`scripts/restore.sh`)**: valida `sha256sum -c SHA256SUMS` antes de restaurar la base de datos con `pg_restore --clean` y descomprimir archivos privados.
  ```bash
  DATABASE_URL="postgresql://lexia:CLAVE@127.0.0.1:5432/lexiaparaguay" \
  PRIVATE_STORAGE_DIR="./storage/private_docs" \
  ./scripts/restore.sh ./backups/lexia_backup_YYYYMMDDTHHMMSSZ
  ```

---

## 11. Roadmap SaaS Prioritario (Post-Lanzamiento)

1. **Sincronización programada oficial (opt-in)**: trabajo programado de ingesta de boletines de `bacn.gov.py` y `gacetaoficial.gov.py` con control de hash para detectar reformas de vigencia automáticamente.
2. **Cola asíncrona persistente de OCR**: trabajador dedicado (`worker`) que consuma `ingestion_jobs` en estado `en_cola` para expedientes PDF mayores a 50 páginas sin bloquear hilos HTTP.
3. **Autenticación MFA y recuperación de contraseña**: tokens de un solo uso con vencimiento corto y TOTP para perfiles `owner`/`admin`.
4. **Exportación DOCX/PDF forense firmado**: generación de escritos A4 aprobados desde Compuerta `#157` con soporte para firma electrónica cualificada conforme a la Ley 6822/21.
5. **Métricas operativas y facturación por estudio**: cuotas configurables por plan organizacional sobre espacio documental, miembros activos y ejecuciones IA auditadas en `ai_executions`.
