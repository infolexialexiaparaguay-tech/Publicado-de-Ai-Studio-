# LexIAParaguay — Plataforma LegalTech Multi-Tenant Autogestionable

Plataforma jurídica integral diseñada para abogados, estudios jurídicos, departamentos legales e instituciones de la República del Paraguay. Opera con infraestructura propia y gratuita prioritaria (**PostgreSQL + Row Level Security**, **Ollama IA local**, **OCR local con `pdf-parse` v2 y Tesseract**, almacenamiento privado en disco, autenticación por cookies `HttpOnly` + `scrypt` + CSRF) y soporte opcional para **Gemini API** sin bloquear el arranque local.

---

## Características Principales

- **Asistencia Jurídica Paraguaya (14 fueros)** con streaming SSE en tiempo real, perfiles normativos `PY-1..PY-10` y verificación post-respuesta antialucinación (`verifyLegalResponse`) con remisión obligatoria a `bacn.gov.py`, `gacetaoficial.gov.py`, `pj.gov.py` y `csj.gov.py`.
- **Aislamiento Multi-Tenant Real**: autenticación propia en servidor (`scrypt`, cookies `HttpOnly` `lexia_sid`, protección CSRF `x-lexia-csrf`, bloqueo contra fuerza bruta, RBAC `owner`/`admin`/`abogado`/`asistente`/`lectura` y políticas PostgreSQL RLS por `app.current_tenant_id`).
- **Ingesta Documental y OCR Local Privado**: extracción nativa de texto en PDF (`pdf-parse` v2), OCR en castellano con Tesseract (`tesseract-ocr-spa` + `pdftoppm` en Linux/Docker o `tesseract.js` en imágenes), huella criptográfica **SHA-256** y almacenamiento binario privado fuera de `/public`.
- **RAG Normativo Híbrido + Corpus Privado**: índice curado de códigos paraguayos, registro verificable de fuentes oficiales (`POST /api/normative/import`) y recuperación léxica + coseno vectorial por organización.
- **Calculadoras y Gestión Forense**: cómputo de plazos CPC 2026 con exclusión de feria y feriados judiciales (`FERIADOS_PARAGUAY_2026`), liquidación laboral en Guaraníes (`Gs.`), redactor con marcadores `[COMPLETAR: ...]`, compuerta de aprobación humana (`#157`) y bitácora auditable (`#158`).
- **Transparencia Técnica (`/audit`)**: ficha pública de arquitectura, inventario honesto de los 54 agentes y consola de verificación.

---

## Inicio Rápido en Servidor Propio

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno y completar DATABASE_URL y SESSION_SECRET
cp .env.example .env

# 3. Aplicar migraciones PostgreSQL (y crear primer estudio administrador)
npm run migrate
npm run create-admin admin@estudio.py ClaveSegura2026! "Dra. Nombre" "Estudio Jurídico"

# 4. Instalar modelo local gratuito en Ollama (opcionalmente en segundo plano: ollama serve)
ollama pull qwen2.5:7b-instruct
ollama pull nomic-embed-text

# 5. Ejecutar pruebas automáticas y compilar producción
npm test
npm run build
npm start
```

Para detalles completos de diagnóstico técnico, configuración en Windows PowerShell / Linux Bash, Ollama, OCR, copias de seguridad y verificaciones pendientes externas, consulta **[`ESTADO_REAL_Y_GUIA_DE_DESPLIEGUE.md`](./ESTADO_REAL_Y_GUIA_DE_DESPLIEGUE.md)**.
