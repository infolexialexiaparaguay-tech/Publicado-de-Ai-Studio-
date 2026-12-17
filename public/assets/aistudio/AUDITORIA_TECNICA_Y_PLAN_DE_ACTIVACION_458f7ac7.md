# AUDITORÍA TÉCNICA DEL PROYECTO LEXIAPARAGUAY
## Diagnóstico del ZIP recibido y plan de activación verificable
**Fecha:** 17/12/2026

## 1. Alcance y resultado

Se inspeccionó el árbol completo del ZIP, incluyendo `server.ts`, `server.js`, `server/agentsRegistry.ts`, `server/auditAndStore.ts`, `server/knowledgeService.ts`, `server/orchestrator.ts`, `src/services/persistence.ts`, el formulario de acceso, la configuración de integración, los componentes del espacio de trabajo y el plan de AI Studio.

**Conclusión:** el proyecto tiene una interfaz amplia y varios flujos reales en backend, pero no está listo para producción SaaS multiusuario ni para prometer que los 54 agentes están plenamente operativos. El ZIP no contiene un sistema de autenticación de servidor, una base de datos duradera local, ni un adaptador Ollama. Tampoco incluye credenciales institucionales. Se corrigieron indicadores que podían dar a entender que variables de entorno activaban integraciones que no están implementadas.

No se cambió el comportamiento jurídico principal ni se eliminaron pantallas. Se añadió una evaluación de preparación para producción en `/api/panel`, se corrigieron indicadores de integraciones no implementadas y se documentó el estado real.

## 2. Hallazgos comprobados en el código

### 2.1 Autenticación y aislamiento — CRÍTICO
- `src/components/AccesoUsuarioModal.tsx`: el acceso solicita nombre, correo y rol; crea un objeto de sesión en `localStorage`. No valida contraseña, identidad, correo ni membresía con el servidor.
- `src/services/persistence.ts`: `getWorkspaceScope()` lee el identificador desde `localStorage`; `getWorkspaceRequestHeaders()` lo envía como `x-lexia-workspace-id`.
- `server/auditAndStore.ts`: `sanitizeWorkspaceId()` acepta esa cabecera como ámbito de datos.
- Las rutas `/api/*` no verifican una sesión autenticada ni permisos por rol.
- Un usuario puede cambiar la cabecera y consultar otro workspace. Por ello, el aislamiento actual es separación por convención, no seguridad multi-tenant.

**Acción necesaria:** implementar autenticación real (contraseña segura o proveedor OIDC), cookies `HttpOnly`, `Secure`, `SameSite`, CSRF cuando corresponda, expiración/rotación de sesiones y autorización server-side. Derivar `tenant_id`/`workspace_id` desde la sesión verificada. No confiar en correo ni cabeceras del cliente.

### 2.2 Persistencia — CRÍTICO
- `server/auditAndStore.ts` mantiene auditoría, revisiones humanas e incidentes en `Map`.
- `server/knowledgeService.ts` mantiene documentos indexados y chunks RAG privados en `Map`.
- `src/services/persistence.ts` usa `localStorage` como fallback; si Supabase no está configurado, `/api/state/*` devuelve `local-fallback` sin guardar en servidor.
- Un reinicio o despliegue con varias instancias pierde o fragmenta datos de servidor.

**Acción necesaria:** PostgreSQL autogestionado + migraciones; pgvector opcional; almacenar documentos en volumen privado durable o almacenamiento compatible S3; backups cifrados y prueba de restauración. Software sin licencia de pago no significa infraestructura sin costo.

### 2.3 IA y gratuidad — CRÍTICO
- `server.ts` crea un cliente Gemini únicamente si existe `GEMINI_API_KEY`.
- Los endpoints de chat, streaming, análisis documental y redacción devuelven error si `ai` es null.
- `server/orchestrator.ts` recibe `GoogleGenAI` y llama a `ai.interactions.create`; `server.ts` también llama directamente a `ai.models.generateContent`, `generateContentStream` y `embedContent`.
- No existe adaptador Ollama, OpenAI-compatible genérico ni proveedor local.
- Por tanto, quitar Gemini sin refactorizar no activa una alternativa gratuita: rompe los flujos IA.

**Acción necesaria:** extraer interfaz `AIProvider` (generación JSON, texto, streaming, embeddings y visión/OCR), implementar adaptador Ollama y sustituir las llamadas directas a Google SDK en rutas y orquestador. Evaluar un modelo concreto con corpus de pruebas paraguayo. Mantener Gemini opcional. La inferencia local no factura tokens, pero consume hardware, energía y mantenimiento.

### 2.4 Integraciones externas — indicadores corregidos
- Firebase y OpenAI no aparecen integrados como SDKs funcionales.
- Firecrawl y MCP se detectan por presencia de variables, pero no se encontró una llamada funcional a sus servicios en este flujo.
- `getNormativeUpdatesFeed()` mostraba un estado configurado por presencia de clave/URL, sin realizar por sí mismo crawling o llamadas MCP.
- Supabase tiene un adaptador opcional PostgREST y un conector pgvector condicionado a RPC y Gemini embeddings; no es requisito para ejecutar el corpus local.

**Acción:** no contratar ni cargar claves para Firebase, OpenAI, Firecrawl o MCP en esta versión. Desarrollar conectores solo cuando exista un caso de uso, API permitida, pruebas y manejo de errores.

### 2.5 RAG y fuentes jurídicas — ALTO
- `src/data/normativeIndex.ts` contiene un índice curado local de códigos y artículos clave; no es una descarga completa, exhaustiva ni automáticamente actualizada de toda la legislación.
- La búsqueda local es léxica por coincidencia de tokens; el RAG privado de documentos es también un ranking léxico en memoria, no un vector store persistente.
- La presencia de URLs oficiales en los registros no demuestra que el texto de cada norma se haya vuelto a verificar en la fecha de la consulta.
- El feed normativo es una watchlist curada; sin adaptador no equivale a monitoreo automático.

**Acción:** crear catálogo de fuentes oficiales, ingesta con permiso y frecuencia limitada, versiones normativas, fechas de publicación/consulta, hash de documento, estado de vigencia y enlaces a pasajes verificables. Mantener importación manual como alternativa gratuita. No evadir login, CAPTCHA ni controles de los portales.

### 2.6 Agentes — ALTO
- `server/agentsRegistry.ts` declara perfiles y estados.
- `getOrchestratorSummary()` cuenta esos estados del catálogo; no ejecuta 54 pruebas independientes.
- La orquestación selecciona subconjuntos de agentes y reutiliza funciones compartidas.
- El número “operativo” del catálogo no debe presentarse como certificación de producción.

**Acción:** conservar los 54 perfiles, pero tratarlos como flujos sobre servicios compartidos. Cada perfil necesita test funcional positivo/negativo, esquema de salida, fuente, permisos, auditoría, persistencia y versión.

### 2.7 Herramientas documentales y plazos — ALTO
- El procesamiento OCR asistido por IA depende de Gemini; no se encontró pipeline local Tesseract.
- La calculadora de plazos y los datos normativos deben validarse con calendario judicial oficial, reglas procesales por fuero, feriados y supuestos. No basta que el componente renderice.
- Cualquier fecha procesal debe mostrar supuestos y requerir confirmación profesional.

## 3. Cambios aplicados a esta copia del proyecto

1. `server.ts`: `/api/panel` ahora incluye `productionReadiness`, con bloqueo explícito para SaaS público y lista de requisitos. También aclara que los conteos del orquestador son metadatos de catálogo y que no hay agentes verificados independientemente.
2. `server.ts`: Firebase, OpenAI, Firecrawl y MCP sin integración funcional ya no se presentan como credenciales pendientes obligatorias. Supabase se informa como opcional.
3. `server/knowledgeService.ts`: el feed ya no declara que Firecrawl/MCP quedan activados por cargar variables. Explica que el monitoreo automático no está implementado.
4. `src/config/integration.ts`: `FIREBASE_COMPATIBLE` pasa a `false`, porque el proyecto no contiene integración funcional Firebase.
5. `.env.example`: documenta que Gemini sigue siendo requerido para la IA actual y que añadir claves de servicios no integrados no habilita funciones.
6. `README.md`: reemplazado por instrucciones y advertencias reales.
7. Añadido este informe.

No se modificaron los datos jurídicos, las reglas de plazos, el diseño, las decisiones de análisis ni el sistema de acceso para evitar introducir cambios funcionales no probados.

## 4. Arquitectura objetivo gratuita en licencias

- Backend: Express existente.
- IA local: Ollama con un modelo abierto seleccionado tras benchmark.
- OCR: Tesseract OCR con idioma español y extracción de PDF nativo.
- Datos: PostgreSQL autogestionado; pgvector para embeddings.
- Documentos: volumen privado durable o almacenamiento S3-compatible autogestionado.
- Colas/tareas: cola PostgreSQL o scheduler durable.
- Fuentes: importación oficial manual y conectores HTTP permitidos.
- IA remota: Gemini opcional, no requisito una vez implementado y probado Ollama.

**Coste cero por token** solo si inferencia y embeddings corren localmente. No implica costo total cero: equipo, servidor, energía, dominio, backups y mantenimiento pueden generar costos.

## 5. Orden exacto de implementación

### Fase 1 — Seguridad e identidad
1. Crear modelo `users`, `tenants`, `memberships`, `roles`, `sessions`.
2. Implementar login real, hash de contraseñas Argon2id o integración OIDC.
3. Emitir cookie `HttpOnly; Secure; SameSite=Lax/Strict`.
4. Middleware de autenticación en todas las rutas privadas.
5. Obtener tenant desde sesión validada y comprobar permisos en cada recurso.
6. Retirar el correo como mecanismo de identidad/aislamiento.
7. Tests de usuario A intentando leer, editar y borrar recursos de usuario B.

### Fase 2 — Persistencia
1. PostgreSQL y migraciones.
2. Tablas de expedientes, clientes, documentos, páginas, chunks, auditoría, revisiones, incidentes, tareas y ejecuciones IA.
3. Tenant ID en cada entidad privada y claves foráneas.
4. RLS y autorización server-side.
5. Migrar datos en memoria y localStorage de forma controlada.
6. Backups cifrados, retención y prueba de restauración.

### Fase 3 — IA local
1. Definir `AIProvider`.
2. Adaptador Ollama para texto, JSON, streaming y embeddings.
3. Adaptador Gemini existente como opción.
4. Sustituir cada llamada directa a SDK Gemini.
5. Añadir timeout, cola, límites de contexto, concurrencia y fallback.
6. Benchmark de calidad y latencia con expedientes ficticios/desidentificados.
7. No enviar datos confidenciales a proveedores externos sin autorización.

### Fase 4 — OCR y RAG
1. Parser de PDF nativo.
2. Tesseract `spa` para escaneos.
3. Guardar texto por página y confianza OCR.
4. Chunking con `tenant_id`, documento y página.
5. Embeddings locales versionados y pgvector.
6. Búsqueda híbrida con filtros de tenant antes de recuperar.
7. Citas internas con archivo, página, fragmento, URL y fecha de consulta.

### Fase 5 — Fuentes oficiales y agentes
1. Importación autorizada BACN, CSJ, Gaceta y fuentes oficiales.
2. Versionado de normas y reformas.
3. Diferenciar watchlist, fuente consultada y norma verificada.
4. Completar pruebas de los 54 perfiles.
5. Estados: operativo verificado, parcial, bloqueado por tercero, no requerido y en pruebas.

### Fase 6 — Despliegue
1. Rate limiting distribuido, CORS exacto, CSP y cabeceras.
2. Escaneo de archivos y límites de tamaño.
3. Logs sin contenido sensible.
4. Pruebas de carga, seguridad, recuperación y multiinstancia.
5. Revisión profesional paraguaya de corpus y reglas.
6. Despliegue gradual y monitoreo.

## 6. Criterios para declarar activado

Una función solo puede marcarse “operativa verificada” cuando:
- hay implementación real y endpoint conectado;
- pasa pruebas positivas y negativas;
- persiste tras reinicio;
- respeta tenant, workspace, expediente y rol;
- tiene logs de auditoría sin filtrar datos sensibles;
- maneja timeout y fallos de proveedores;
- devuelve fuentes/citas verificables cuando corresponde;
- tiene versión y evidencia de última prueba.

## 7. Verificación de esta entrega

- Inspección estática del ZIP: realizada.
- Cambios documentales y de indicadores: realizados.
- `npm install`: intentado, pero excedió el tiempo límite del entorno.
- `npm run lint`: no ejecutable por dependencias ausentes (`vite/client`, `vite-plugin-pwa/client`).
- `npm run build`: no ejecutado por el mismo bloqueo de dependencias.
- Pruebas de integración/producción: no ejecutadas.

Por honestidad, esta entrega no debe confundirse con un despliegue funcional ni con una certificación de seguridad. Se corrigieron afirmaciones engañosas y se dejó un plan técnico priorizado, pero la activación completa requiere las fases anteriores y un entorno con dependencias instalables.

## 8. Bloqueos que no se resuelven con una clave gratuita
- Autenticación y membresías: requieren implementar backend y elegir política de cuentas.
- Persistencia: requiere servidor/disco/base de datos durable.
- Ollama: requiere equipo con recursos suficientes e integración en el código.
- Seguimiento SGT/Registros: requiere API, convenio, credenciales o autorización.
- Vigencia normativa y reglas procesales: requieren fuentes oficiales y validación profesional.
