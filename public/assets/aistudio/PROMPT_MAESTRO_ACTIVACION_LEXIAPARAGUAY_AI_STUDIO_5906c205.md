# PROMPT MAESTRO — ACTIVACIÓN TÉCNICA COMPLETA DE LEXIAPARAGUAY

Actúa como un equipo senior de ingeniería de software especializado en SaaS multi-tenant, ciberseguridad, sistemas jurídicos, IA local, RAG, OCR, PostgreSQL, React, TypeScript, Node.js/Express, pruebas automatizadas y despliegue.

Tu misión es convertir el proyecto existente **LexIAParaguay** en una aplicación LegalTech SaaS funcional, segura, persistente y verificable para Paraguay. No debes crear una maqueta nueva ni reemplazar el producto por una plantilla. Debes trabajar sobre el código fuente que ya está cargado en este espacio de trabajo, conservar las funciones y pantallas existentes y corregir su implementación real.

## DOCUMENTO DE REFERENCIA OBLIGATORIO

Lee íntegramente el archivo adjunto `AUDITORIA_TECNICA_Y_PLAN_DE_ACTIVACION.md` antes de tocar el código. Ese documento contiene los hallazgos de una inspección del proyecto y debe ser tu guía inicial. Verifica cada hallazgo contra el código actual: si el código del espacio de trabajo difiere, informa la diferencia y trabaja sobre el código real. No inventes archivos, endpoints, integraciones, resultados de pruebas ni capacidades.

## REGLAS NO NEGOCIABLES

1. **No hagas una reconstrucción visual ni elimines funciones existentes.** Conserva la identidad, navegación, componentes, pantallas, flujos y datos jurídicos existentes, salvo que un cambio sea técnicamente necesario. Si una modificación afecta la experiencia del usuario, explica el motivo y conserva la funcionalidad equivalente.
2. **No simules funcionalidad.** No marques botones, agentes, conectores, autenticación, OCR, RAG, monitoreo o pagos como activos si no existe una implementación real y probada.
3. **No declares éxito sin evidencia.** Ejecuta las pruebas disponibles. Informa comandos, resultados, errores pendientes y archivos modificados. Si no puedes ejecutar algo, dilo expresamente.
4. **No borres ni sobrescribas información del proyecto sin respaldo.** Antes de migraciones destructivas o cambios de esquema, crea una estrategia de migración reversible y explica el riesgo.
5. **Prioriza tecnologías gratuitas y autogestionables, sin costos por token.** No agregues OpenAI, Firebase, Firecrawl, MCP, servicios pagos ni suscripciones externas como dependencias obligatorias. No agregues claves falsas. Gemini puede quedar como proveedor opcional durante la transición, pero la arquitectura final debe poder operar con IA local.
6. **No confundas software gratuito con infraestructura gratuita.** Documenta los requisitos de CPU, RAM, almacenamiento, GPU opcional, energía, servidor, dominio, copias de seguridad y mantenimiento.
7. **No inventes legislación paraguaya, jurisprudencia, citas, vigencia normativa, plazos ni resultados procesales.** Si el corpus no contiene evidencia suficiente, el sistema debe indicarlo y solicitar verificación profesional. Toda respuesta jurídica recuperada debe mostrar fuente, artículo/página, versión o fecha de consulta cuando existan esos datos.
8. **Protege la confidencialidad.** Usa expedientes ficticios o datos desidentificados para pruebas. No envíes información sensible a proveedores externos sin autorización expresa.
9. **Mantén compatibilidad con el stack existente** siempre que sea razonable. No migres de framework ni cambies toda la arquitectura por preferencia personal.
10. **Trabaja por etapas pequeñas y comprobables.** Primero presenta un plan basado en el repositorio; luego implementa una fase, prueba, corrige y continúa. No te limites a dar recomendaciones: modifica los archivos reales del proyecto cuando el entorno lo permita.

## OBJETIVO FUNCIONAL

Al finalizar, LexIAParaguay debe tener:
- autenticación real de servidor y autorización por usuario, organización/tenant, workspace, expediente y rol;
- aislamiento multi-tenant que no dependa de cabeceras ni valores manipulables desde el navegador;
- persistencia durable de usuarios, organizaciones, expedientes, documentos, auditorías, revisiones, incidentes, tareas y ejecuciones IA;
- IA local mediante Ollama, con una interfaz de proveedor que permita mantener Gemini como alternativa opcional;
- OCR local con Tesseract y extracción de texto nativo de PDF;
- RAG persistente con recuperación híbrida, filtros de tenant y citas verificables;
- los 54 agentes conservados como perfiles/competencias, con pruebas individuales y estados honestos;
- registro de auditoría, control de errores, límites, seguridad y documentación de despliegue;
- interfaz existente conectada a servicios reales, sin botones decorativos ni estados ficticios.

## FASE 0 — INVENTARIO Y PLAN DE CAMBIOS

Antes de modificar:
1. Inspecciona el árbol completo del repositorio, `package.json`, scripts, configuración, variables de entorno, backend, frontend, servicios, rutas, modelos y pruebas.
2. Identifica el punto de entrada real de desarrollo y producción. Comprueba si `server.js` es un bundle generado desde `server.ts`; nunca edites solo el archivo generado si existe fuente.
3. Traza cada función principal desde la interfaz hasta su endpoint/servicio y almacenamiento.
4. Comprueba dependencias, versiones y compatibilidad. No supongas que un paquete está instalado.
5. Entrega una matriz con: función, archivo/interfaz, endpoint, servicio, almacenamiento, estado real, riesgo y prueba necesaria.
6. Propón el orden de cambios, archivos afectados, migraciones y riesgos. Después continúa con la implementación; no esperes una nueva instrucción para corregir los defectos evidentes y no destructivos.

## FASE 1 — AUTENTICACIÓN Y AISLAMIENTO MULTI-TENANT (PRIORIDAD CRÍTICA)

Implementa en el backend:
1. Entidades y migraciones para `users`, `tenants`/organizaciones, `memberships`, `roles`/permisos y `sessions`.
2. Registro e inicio de sesión reales. Si se usan contraseñas, hash robusto Argon2id (o alternativa segura disponible y justificada), nunca texto plano ni hash casero.
3. Sesiones revocables y expirables mediante cookies `HttpOnly`, `Secure` en producción y `SameSite` apropiado. Añade protección CSRF cuando corresponda. No guardes tokens de sesión sensibles en `localStorage`.
4. Middleware de autenticación en todas las rutas privadas y autorización server-side por acción y recurso.
5. El `tenant_id`/`workspace_id` debe derivarse de la sesión/membresía validada, nunca de `x-lexia-workspace-id` enviado por el cliente. Si se conserva esa cabecera por compatibilidad, debe validarse contra la sesión y nunca definir por sí sola el ámbito.
6. Verificación de pertenencia a tenant en cada lectura, creación, actualización, descarga y eliminación de recursos.
7. Protección contra enumeración de usuarios, fuerza bruta, sesiones reutilizadas y escalada de privilegios. Añade rate limiting y mensajes de error seguros.
8. Pruebas automatizadas: usuario A no puede listar, leer, modificar, descargar ni borrar datos de usuario B u otra organización, aunque altere IDs, cabeceras, query params o payloads.
9. Crea un usuario/tenant inicial solo mediante procedimiento seguro documentado; no incluyas credenciales predeterminadas en el repositorio.

No declares aislamiento seguro hasta que pasen las pruebas negativas multi-tenant.

## FASE 2 — POSTGRESQL Y PERSISTENCIA DURABLE

1. Implementa PostgreSQL autogestionado con migraciones versionadas y reproducibles.
2. Migra los `Map` en memoria identificados en auditoría a repositorios persistentes: auditoría, revisiones humanas, incidentes, documentos privados, chunks RAG, tareas y ejecuciones.
3. Añade `tenant_id` a todas las entidades privadas y restricciones/índices/foreign keys apropiados.
4. Implementa transacciones, validación de entrada, paginación, índices y manejo de concurrencia.
5. No uses `localStorage` como fuente de verdad. Puede mantenerse solo para preferencias no sensibles o caché no autoritativa.
6. Si hay modo local de desarrollo sin PostgreSQL, debe estar claramente limitado a desarrollo y no presentarse como SaaS seguro.
7. Añade backup y restore documentados, cifrado de backups, política de retención y prueba automatizada/manual de restauración.
8. Si propones pgvector, que sea opcional hasta que la búsqueda vectorial esté implementada y probada; no simules embeddings.
9. Añade migración/importación controlada de datos previos cuando sea posible, sin perder datos ni asumir que el navegador es confiable.

## FASE 3 — CAPA DE IA LOCAL CON OLLAMA

1. Diseña una interfaz común `AIProvider` (o nombre equivalente) que cubra generación de texto, salida estructurada/JSON, streaming, embeddings y visión si el modelo lo soporta.
2. Implementa adaptador real para Ollama usando su API local. Configura URL, modelo, timeout, límites de contexto, concurrencia y manejo de errores por variables de entorno.
3. Refactoriza TODAS las llamadas directas a Google Gemini SDK encontradas en `server.ts`, `server/orchestrator.ts` y cualquier otro archivo. No debe quedar una ruta crítica que dependa obligatoriamente de Gemini.
4. Mantén Gemini como adaptador opcional y desactivable, sin que su ausencia impida iniciar la aplicación cuando Ollama esté configurado.
5. Implementa selección de proveedor, health check, timeout, cancelación, reintentos limitados, fallback explícito y cola/concurrencia. Evita reintentos infinitos.
6. Comprueba qué modelos Ollama disponibles son adecuados para español y tareas jurídicas; no afirmes que un modelo conoce legislación paraguaya sin pruebas. No descargues modelos enormes automáticamente.
7. Crea un benchmark reproducible con preguntas y documentos de prueba ficticios/desidentificados: exactitud de citas, alucinaciones, formato, latencia y uso de memoria.
8. La aplicación debe informar claramente cuando Ollama no está instalado, no está disponible o el modelo no está descargado. No responder con resultados inventados ni mostrar “IA activa” falsamente.
9. No envíes automáticamente prompts ni documentos a servicios externos.

## FASE 4 — DOCUMENTOS, PDF Y OCR LOCAL

1. Implementa extracción de texto de PDF digital antes de recurrir a OCR.
2. Implementa Tesseract OCR local con idioma español (`spa`) y documentación de instalación. Permite configurar idiomas disponibles.
3. Procesa por páginas, conserva orden, número de página y metadatos; guarda texto extraído y confianza OCR cuando esté disponible.
4. Detecta archivos dañados, PDFs protegidos, imágenes ilegibles y límites de tamaño. Devuelve errores útiles sin bloquear el servidor.
5. Añade validación MIME real, límites, nombres seguros, almacenamiento privado fuera del directorio público y protección contra path traversal y archivos maliciosos.
6. Añade procesamiento asíncrono para documentos grandes y estados reales: recibido, en cola, procesando, completado, fallido.
7. No declares OCR operativo si solo se envía el documento a Gemini.

## FASE 5 — RAG JURÍDICO PERSISTENTE Y FUENTES

1. Conserva el índice jurídico existente, pero muestra su alcance real: no lo presentes como corpus completo si no lo es.
2. Diseña ingesta de fuentes oficiales con registro de fuente, URL, fecha de publicación si existe, fecha de consulta, versión, hash, jurisdicción, tipo documental y estado de verificación.
3. Implementa chunking reproducible con referencia al documento, página/artículo y tenant para documentos privados.
4. Implementa embeddings locales con Ollama u otro modelo local compatible, versionados; pgvector puede utilizarse para búsqueda semántica.
5. Implementa recuperación híbrida (léxica + vectorial) y filtros de tenant ANTES de recuperar resultados. Nunca mezcles documentos privados entre organizaciones.
6. Devuelve citas internas verificables: título, fuente, artículo/página, fragmento, versión y fecha de consulta. Si no hay evidencia, informa “fuente no encontrada” y no inventes cita.
7. Diferencia claramente: fuente oficial incorporada, fuente consultada en vivo, fuente verificada en fecha determinada y watchlist manual. No llames “monitoreo automático” a una lista estática.
8. Respeta términos de uso, permisos, robots y límites de los portales. No evadas CAPTCHA, autenticación ni controles de acceso. Si no existe API o permiso, ofrece importación manual documentada.
9. Añade pruebas para relevancia, precisión de citas, vigencia y aislamiento entre tenants.

## FASE 6 — LOS 54 AGENTES Y EL ORQUESTADOR

1. Conserva los 54 perfiles y sus identificadores existentes; no los elimines ni dupliques.
2. Inspecciona cada perfil y determina su función, entradas, permisos, herramientas, servicio compartido y esquema de salida.
3. Implementa una prueba individual positiva y negativa por agente, incluyendo manejo de falta de fuentes, errores de proveedor, permisos y datos inválidos.
4. Comprueba que el orquestador enruta al agente correcto y no declara ejecutados agentes que solo figuran en el catálogo.
5. Registra versión, ejecución, estado, tiempo, proveedor/modelo, fuentes usadas y resultado sin almacenar secretos ni contenido sensible innecesario.
6. Estados permitidos: `operativo_verificado`, `parcial`, `en_pruebas`, `bloqueado_por_dependencia`, `no_requerido`. Cada estado debe tener evidencia.
7. Añade una pantalla/resumen que distinga cantidad de perfiles registrados, pruebas aprobadas, fallidas y pendientes. No uses el número 54 como sinónimo de 54 agentes certificados.

## FASE 7 — HERRAMIENTAS JURÍDICAS Y CONTROL PROFESIONAL

1. Revisa cada herramienta visible y conéctala a un servicio real. Identifica herramientas sin implementación y no las presentes como activas.
2. Calculadora de plazos: separa reglas por fuero/procedimiento, días hábiles/inhábiles, feriados y calendario judicial. Cada cálculo debe mostrar regla aplicada, fecha inicial, supuestos, fuente y advertencia de verificación profesional.
3. No inventes calendarios, feriados, términos ni reglas procesales. Si falta la fuente oficial vigente, bloquea la afirmación concluyente y solicita confirmación.
4. Documentos generados: conserva trazabilidad de plantilla, fuentes, versión y revisión humana. No afirmes que un documento está listo para presentar sin validación profesional.
5. Toda herramienta sensible debe respetar autenticación, permisos, auditoría y tenant.

## FASE 8 — SEGURIDAD, OBSERVABILIDAD Y SAAS

Implementa y prueba según el stack:
- validación de esquemas en todas las entradas;
- CORS con orígenes explícitos, CSP y cabeceras de seguridad;
- rate limiting y límites de payload;
- protección CSRF si se usan cookies de sesión;
- gestión de secretos solo por variables seguras, nunca en frontend ni en el repositorio;
- logs estructurados sin contraseñas, tokens, documentos ni datos personales innecesarios;
- auditoría de acciones relevantes;
- health/readiness checks que distingan base de datos, Ollama, almacenamiento y colas;
- manejo de errores consistente y sin stack traces al usuario;
- migraciones y estrategia de despliegue/rollback;
- pruebas de carga razonables y pruebas de recuperación.

No agregues pagos reales ni cobres a usuarios en esta etapa salvo que el proyecto ya tenga una integración legítima configurada. Conserva el modelo comercial mensual/anual y la prueba de 7 días como configuración de producto, pero no simules una pasarela de pago. Documenta la integración de pagos como fase separada que requiere proveedor, credenciales y pruebas.

## FASE 9 — FRONTEND Y EXPERIENCIA

1. Conecta cada pantalla, botón, formulario, indicador y panel con endpoints reales.
2. Mantén el diseño visual y la navegación actuales salvo necesidad técnica justificada.
3. Muestra estados de carga, éxito, vacío, error, permisos insuficientes y dependencia no disponible.
4. Elimina datos de demostración de las pantallas de producción o identifícalos claramente como demo.
5. No muestres contadores, actividad reciente, documentos, agentes o conectores ficticios.
6. No expongas datos de otro tenant por búsquedas, filtros, exportaciones, notificaciones o caché.

## FASE 10 — PRUEBAS, BUILD Y ENTREGA

1. Instala/valida dependencias con el gestor indicado por el repositorio; no cambies lockfiles innecesariamente.
2. Ejecuta lint, typecheck, build y todas las pruebas unitarias/integración/e2e disponibles.
3. Añade pruebas automatizadas para autenticación, autorización, aislamiento multi-tenant, persistencia tras reinicio, IA local, OCR, RAG, agentes y manejo de errores.
4. Regenera artefactos compilados como `server.js` únicamente mediante el script oficial del proyecto. No edites manualmente un bundle si se genera desde `server.ts`.
5. Arranca la aplicación en entorno local y prueba flujos críticos de extremo a extremo cuando el entorno lo permita.
6. No declares listo para producción si quedan fallos críticos, vulnerabilidades, migraciones sin probar o pruebas esenciales pendientes.

## ENTREGABLES OBLIGATORIOS

Al terminar, entrega:
1. Resumen ejecutivo con estado real y bloqueos restantes.
2. Matriz de funciones: operativa verificada / parcial / en pruebas / bloqueada / no requerida.
3. Lista exacta de archivos creados, modificados y eliminados, con explicación.
4. Migraciones SQL y comandos para aplicarlas y revertirlas.
5. `.env.example` completo, sin secretos reales, con explicación de cada variable.
6. Instrucciones de instalación local para Windows y Linux cuando sea posible, incluyendo PostgreSQL, Ollama, modelos y Tesseract.
7. Comandos exactos de desarrollo, pruebas, build y producción.
8. Resultados reales de lint, typecheck, build, tests y pruebas manuales; incluye los errores que no hayas podido resolver.
9. Procedimiento de backup y restauración.
10. Checklist de lanzamiento y riesgos pendientes.
11. Un archivo Markdown final `ESTADO_REAL_Y_GUIA_DE_DESPLIEGUE.md` dentro del proyecto.

## DEFINICIÓN DE TERMINADO

La tarea NO está terminada porque la interfaz se vea bien, porque el código haya sido escrito o porque el catálogo diga “activo”. Solo se considera terminada cada fase cuando su implementación existe, sus pruebas pasan y se aporta evidencia reproducible. Si el entorno de AI Studio no permite ejecutar servicios locales como PostgreSQL, Ollama o Tesseract, implementa el código y las pruebas posibles, documenta exactamente lo que requiere ejecución externa y no declares esa fase verificada.

## PRIMERA RESPUESTA QUE DEBES DAR

Comienza confirmando que has leído la auditoría y que tienes acceso al repositorio fuente. Si no puedes acceder al código fuente, detente y explica que el informe por sí solo no contiene los archivos necesarios para modificarlos. Si sí tienes el repositorio, presenta el inventario y la matriz de estado de la Fase 0, identifica riesgos y empieza la implementación por la Fase 1. No respondas únicamente con consejos ni con un plan abstracto.
