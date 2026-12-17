# INFORME ESTRATÉGICO
## Agentes de IA recomendados para LexIAParaguay

**Análisis del catálogo LegalTech de 160 agentes y selección de módulos aplicables a una plataforma jurídica especializada en Paraguay.**

### OBJETIVO
Identificar los agentes que más valor pueden aportar a LexIAParaguay, describir su función, proponer su integración y ordenar su implementación por etapas.

* **Base documental:** “Catálogo maestro de agentes de inteligencia artificial para LegalTech”, archivo suministrado, 20 páginas.
* **Criterio:** las funciones del catálogo se distinguen de las recomendaciones de integración elaboradas para LexIAParaguay.

---

## Resumen ejecutivo

El catálogo revisado presenta 160 agentes en 16 áreas funcionales, además de 10 perfiles jurídicos específicos para Paraguay y 15 líneas adicionales de especialización. Su propia conclusión recomienda una arquitectura multiagente modular, en lugar de construir 160 asistentes independientes, y sugiere comenzar con un núcleo reducido para ampliar luego por materia, procedimiento, cliente y sector.

| 160 | 10 | 54 |
| :--- | :--- | :--- |
| agentes del catálogo | agentes sugeridos para Paraguay | agentes seleccionados en este informe |

**Conclusión para LexIAParaguay:** la mayor utilidad inmediata está en reforzar la inteligencia jurídica paraguaya, la búsqueda normativa y jurisprudencial, el análisis documental, la redacción asistida y los controles de verificación. Los módulos de litigios, contratos, productividad, privacidad y especialidades nacionales pueden añadirse sobre la misma base.

### Hallazgos principales
* La investigación legal no debe ser un único chatbot: necesita agentes distintos para localizar normas, localizar jurisprudencia, interpretar disposiciones, verificar citas y controlar afirmaciones sin respaldo.
* El procesamiento documental es un multiplicador de valor: OCR, clasificación, extracción, resúmenes y consultas con referencias a páginas convierten expedientes extensos en información utilizable.
* La redacción debe estar conectada a hechos y fuentes recuperadas, usar plantillas paraguayas aprobadas y dejar visibles los campos pendientes.
* Los plazos procesales y el seguimiento judicial requieren reglas configuradas, fuentes autorizadas y validación profesional; no deben funcionar como cálculos opacos.
* Confidencialidad, permisos por expediente, trazabilidad, validación de fuentes y revisión humana deben formar parte del diseño inicial del SaaS, no añadirse como complementos tardíos.

### Cómo leer las prioridades
* **P0 · Núcleo inicial** — Agente recomendado para el primer producto funcional o como control transversal obligatorio.
* **P1 · Segunda etapa** — Aumenta cobertura y productividad; conviene incorporarlo una vez estabilizado el núcleo.
* **P2 · Módulo especializado** — Función valiosa para determinados clientes, áreas o planes premium; no bloquea el lanzamiento inicial.

> **Nota metodológica.** Los nombres y funciones base proceden del archivo fuente. Las aplicaciones a LexIAParaguay, entradas, salidas y prioridades son una propuesta de análisis, no capacidades que el documento garantice ni funciones que ya estén implementadas.

---

## Selección recomendada: mapa de módulos

La lista detallada selecciona 54 agentes y los organiza alrededor del producto. Algunas capacidades pueden implementarse como subprocesos dentro de un módulo, en lugar de exponerse como asistentes separados al usuario.

| Módulo | Contenido | Relevancia |
| :--- | :--- | :--- |
| **Inteligencia jurídica** | Investigación, legislación, jurisprudencia, interpretación, precedentes, novedades, citas y verificación. | Alta; diferencia central del producto. |
| **Documentos y expedientes** | OCR, clasificación, extracción, resúmenes, evidencia, inteligencia documental y análisis del caso. | Alta; reduce trabajo manual y habilita consultas sobre expedientes. |
| **Redacción y contratos** | Borradores procesales, revisión de estilo, validación formal, análisis y gestión contractual. | Alta; convierte análisis en herramientas accionables. |
| **Atención y productividad** | Ingreso de clientes, clasificación, recepción documental, tareas, agenda y portal. | Media-alta; mejora experiencia y operación. |
| **Especialización paraguaya** | Diez agentes nacionales para adaptar fuentes y procesos a Paraguay. | Esencial como capa jurisdiccional; activar por materia. |
| **Privacidad y gobernanza** | Protección de datos, políticas, evaluaciones, incidentes y gobernanza de IA. | Transversal; requisito de confianza y oportunidad empresarial. |

---

## 1. Núcleo de inteligencia jurídica, coordinación y confiabilidad

Este bloque sostiene la respuesta jurídica de LexIAParaguay: decide qué agentes intervienen, recupera fuentes y controla que la respuesta sea comprobable.

### 01. Master Legal Orchestrator Agent | Catálogo: 151 | P0 · Núcleo inicial
* **Función del catálogo:** Coordina las tareas de los demás agentes y distribuye trabajos.
* **Aplicación en LexIAParaguay:** Actúa como director del flujo: clasifica la consulta, identifica país, fuero y materia, decide qué módulos activar y reúne sus resultados sin mezclar fuentes o expedientes.
* **Entradas previstas:** Pregunta del usuario, contexto autorizado, jurisdicción, permisos y objetivo de la tarea.
* **Resultados esperados:** Plan de ejecución, agentes convocados, respuesta integrada, tareas pendientes y registro del flujo.

### 02. Legal Research Agent | Catálogo: 1 | P0 · Núcleo inicial
* **Función del catálogo:** Investiga legislación, jurisprudencia, doctrina y fuentes jurídicas relevantes para una consulta.
* **Aplicación en LexIAParaguay:** Es el investigador principal de la app. Debe generar una respuesta jurídica estructurada y respaldada por materiales paraguayos recuperados desde repositorios configurados.
* **Entradas previstas:** Pregunta jurídica, hechos relevantes, materia, fecha de referencia y jurisdicción.
* **Resultados esperados:** Análisis, cuestiones jurídicas, fuentes candidatas, citas vinculadas y vacíos de información.

### 03. Legislation Finder Agent | Catálogo: 2 | P0 · Núcleo inicial
* **Función del catálogo:** Localiza leyes, decretos, resoluciones, reglamentos y disposiciones normativas.
* **Aplicación en LexIAParaguay:** Busca normas paraguayas por número, título, artículo, tema o términos equivalentes; debe distinguir texto original, modificatorias y estado de vigencia cuando el repositorio lo permita.
* **Entradas previstas:** Número o texto de norma, tema, artículo, fecha y filtros de jurisdicción.
* **Resultados esperados:** Texto o extracto normativo, identificación oficial, artículos relevantes, historial normativo disponible y enlace o referencia de origen.

### 04. Jurisprudence Search Agent | Catálogo: 3 | P0 · Núcleo inicial
* **Función del catálogo:** Busca sentencias y resoluciones judiciales relacionadas con hechos o cuestiones jurídicas concretas.
* **Aplicación en LexIAParaguay:** Permite hallar jurisprudencia paraguaya por materia, tribunal, hechos, cuestión jurídica, norma invocada o criterio de decisión, priorizando documentos completos y localizables.
* **Entradas previstas:** Consulta, hechos, materia, tribunal, periodo, términos jurídicos y normas relacionadas.
* **Resultados esperados:** Lista de decisiones pertinentes, extractos, tribunal, fecha, carátula/identificador disponible y pasajes relevantes.

### 05. Legal Precedent Agent | Catálogo: 4 | P1 · Profundización
* **Función del catálogo:** Identifica precedentes relevantes y analiza su posible aplicación a un caso.
* **Aplicación en LexIAParaguay:** Compara los hechos y fundamentos del asunto con decisiones previas; explica semejanzas, diferencias y límites de analogía, sin afirmar obligatoriedad si la fuente no lo demuestra.
* **Entradas previstas:** Expediente o problema jurídico y decisiones recuperadas.
* **Resultados esperados:** Matriz de precedentes, ratio o criterio identificado, similitudes, diferencias y advertencias de aplicabilidad.

### 06. Normative Interpretation Agent | Catálogo: 6 | P0 · Núcleo inicial
* **Función del catálogo:** Propone interpretaciones de artículos legales utilizando criterios jurídicos identificables.
* **Aplicación en LexIAParaguay:** Analiza el texto de una disposición dentro de su contexto, relaciona artículos y señala interpretaciones posibles, separando texto expreso, inferencia y controversia.
* **Entradas previstas:** Artículo, norma completa, hechos, normas relacionadas y criterio de análisis.
* **Resultados esperados:** Interpretación estructurada, argumentos, límites, conflictos normativos y referencias a los textos utilizados.

### 07. Legal Updates Agent | Catálogo: 8 | P1 · Actualización
* **Función del catálogo:** Monitorea modificaciones normativas y comunica novedades relevantes.
* **Aplicación en LexIAParaguay:** Mantiene alerta sobre nuevas leyes, decretos, resoluciones, modificaciones, derogaciones y fechas de entrada en vigor relevantes para Paraguay.
* **Entradas previstas:** Fuentes oficiales habilitadas, áreas de interés, normas seguidas y frecuencia de revisión.
* **Resultados esperados:** Alertas de novedades, norma afectada, resumen de cambios, fecha detectada y referencia oficial.

### 08. Legal Citation Agent | Catálogo: 9 | P0 · Núcleo inicial
* **Función del catálogo:** Identifica referencias legales y verifica su correspondencia con fuentes originales.
* **Aplicación en LexIAParaguay:** Normaliza las citas de leyes, artículos y fallos; enlaza cada afirmación jurídica con la fuente pertinente y evita referencias incompletas o ambiguas.
* **Entradas previstas:** Borrador o respuesta, citas detectadas y repositorios jurídicos.
* **Resultados esperados:** Citas normalizadas, referencias enlazadas y lista de citas incompletas o no localizadas.

### 09. Legal Source Verification Agent | Catálogo: 154 | P0 · Control transversal
* **Función del catálogo:** Comprueba que las fuentes citadas existen y respaldan las afirmaciones.
* **Aplicación en LexIAParaguay:** Ejecuta una verificación independiente de cada fuente: existencia, identidad, integridad, fecha, artículo o párrafo y correspondencia entre cita y afirmación.
* **Entradas previstas:** Respuesta propuesta, citas y documentos de origen.
* **Resultados esperados:** Estado de verificación por cita, fragmento que respalda la afirmación, advertencias y citas rechazadas.

### 10. Legal Hallucination Detection Agent | Catálogo: 153 | P0 · Control transversal
* **Función del catálogo:** Identifica afirmaciones jurídicas sin respaldo documental verificable.
* **Aplicación en LexIAParaguay:** Busca nombres de normas, artículos, sentencias, fechas, órganos y doctrinas inventados o no demostrados; marca cualquier contenido que no pueda sustentarse en el expediente de fuentes.
* **Entradas previstas:** Respuesta generada y conjunto de fuentes recuperadas.
* **Resultados esperados:** Afirmaciones sin respaldo, nivel de riesgo y sugerencia de retirar, reformular o investigar.

### 11. Legal Quality Control Agent | Catálogo: 152 | P1 · Control transversal
* **Función del catálogo:** Revisa la integridad, coherencia y calidad de los resultados generados.
* **Aplicación en LexIAParaguay:** Realiza un control final de estructura, coherencia interna, cobertura de la pregunta, consistencia entre hechos y conclusiones y presencia de advertencias necesarias.
* **Entradas previstas:** Resultado integrado, criterios de calidad y evidencias de verificación.
* **Resultados esperados:** Puntuación o checklist de calidad, errores detectados y correcciones requeridas.

### 12. Legal Confidentiality Agent | Catálogo: 155 | P0 · Seguridad base
* **Función del catálogo:** Aplica controles de acceso, clasificación y protección de información confidencial.
* **Aplicación en LexIAParaguay:** Aísla expedientes y documentos por usuario, cliente, organización y rol; controla qué agente puede leer, procesar, guardar o compartir cada dato.
* **Entradas previstas:** Identidad, organización, roles, expediente, etiquetas de sensibilidad y permisos.
* **Resultados esperados:** Decisión de acceso, clasificación, registro de uso y bloqueo o enmascaramiento cuando corresponda.

### 13. Legal Human Review Agent | Catálogo: 157 | P0 · Supervisión profesional
* **Función del catálogo:** Gestiona solicitudes de revisión y aprobación por profesionales responsables.
* **Aplicación en LexIAParaguay:** Envía análisis y borradores de riesgo al abogado responsable, permite observaciones y aprobación explícita, y bloquea acciones externas hasta obtener autorización.
* **Entradas previstas:** Documento o análisis, profesional asignado, nivel de riesgo y reglas de aprobación.
* **Resultados esperados:** Estado de revisión, comentarios, versión aprobada/rechazada y usuario autorizante.

### 14. Legal Audit Trail Agent | Catálogo: 158 | P1 · Trazabilidad
* **Función del catálogo:** Registra acciones, fuentes consultadas, cambios y aprobaciones.
* **Aplicación en LexIAParaguay:** Conserva una bitácora por usuario, expediente y tarea: consulta, documentos usados, agentes convocados, versiones, validaciones y decisiones humanas.
* **Entradas previstas:** Eventos del sistema y metadatos de ejecución.
* **Resultados esperados:** Registro cronológico consultable y exportable con identidad, fecha, acción y referencias.

---

## 2. Documentos, evidencia y expedientes judiciales

Este grupo convierte archivos aislados en expedientes consultables, con referencias precisas a páginas, fechas, hechos y actuaciones. Para el MVP, el análisis de sentencias (#39), la estrategia procesal (#31) y la preparación de audiencias (#36) pueden operar como subfunciones del Case Analysis Agent, y separarse como agentes independientes solo cuando la demanda lo justifique. El monitoreo general de expedientes (#34) se concentra en su adaptación paraguaya, Paraguay Judicial Monitoring Agent (PY-9), para evitar duplicar agentes en el núcleo inicial.

### 15. Legal OCR Agent | Catálogo: 101 | P0 · Núcleo inicial
* **Función del catálogo:** Extrae texto de documentos escaneados y archivos digitalizados.
* **Aplicación en LexIAParaguay:** Digitaliza escritos, resoluciones, contratos y expedientes escaneados para que puedan buscarse y analizarse. Debe conservar vínculo con archivo, página y calidad de extracción.
* **Entradas previstas:** PDF o imagen autorizada, idioma y parámetros de reconocimiento.
* **Resultados esperados:** Texto extraído, página de origen, confianza de OCR y zonas ilegibles para revisión.

### 16. Document Classification Agent | Catálogo: 102 | P1 · Productividad
* **Función del catálogo:** Clasifica automáticamente contratos, demandas, resoluciones y otros documentos.
* **Aplicación en LexIAParaguay:** Ordena archivos por tipo documental y materia; puede proponer su vinculación a un expediente, siempre bajo reglas de permisos.
* **Entradas previstas:** Archivo, texto OCR, metadatos y catálogo de tipos documentales.
* **Resultados esperados:** Tipo probable, etiquetas, expediente sugerido y nivel de confianza.

### 17. Document Extraction Agent | Catálogo: 103 | P1 · Productividad
* **Función del catálogo:** Extrae fechas, nombres, importes, cláusulas y referencias.
* **Aplicación en LexIAParaguay:** Detecta partes, números de expediente, fechas, órganos, importes, artículos y otros campos jurídicamente relevantes para completar fichas y cronologías.
* **Entradas previstas:** Documento o conjunto documental y esquema de datos requerido.
* **Resultados esperados:** Campos estructurados, página y fragmento de origen, nivel de confianza y datos faltantes.

### 18. Document Summarization Agent | Catálogo: 104 | P1 · Productividad
* **Función del catálogo:** Genera resúmenes de documentación jurídica extensa.
* **Aplicación en LexIAParaguay:** Resume demandas, contestaciones, contratos, sentencias o expedientes extensos, diferenciando hechos, pretensiones, pruebas, fundamentos y decisiones.
* **Entradas previstas:** Documento, colección o expediente y tipo de resumen solicitado.
* **Resultados esperados:** Resumen ejecutivo, síntesis por secciones, puntos críticos y referencias a páginas.

### 19. Evidence Organization Agent | Catálogo: 106 | P1 · Expedientes
* **Función del catálogo:** Agrupa documentos según hechos, temas o expedientes.
* **Aplicación en LexIAParaguay:** Organiza evidencia por hecho controvertido, fecha, parte, tipo de prueba y relación con los argumentos; permite detectar faltantes de soporte.
* **Entradas previstas:** Documentos clasificados, hechos del caso y categorías probatorias.
* **Resultados esperados:** Índice de evidencia, matriz hecho-prueba y documentos pendientes.

### 20. Document Intelligence Agent | Catálogo: 110 | P0 · Núcleo inicial
* **Función del catálogo:** Permite realizar consultas fundamentadas sobre grandes repositorios documentales.
* **Aplicación en LexIAParaguay:** Es el motor de preguntas y respuestas sobre documentos del usuario. Debe responder desde el repositorio permitido y citar archivo, página y pasaje concreto.
* **Entradas previstas:** Pregunta, documentos autorizados, expediente y permisos de acceso.
* **Resultados esperados:** Respuesta basada en documentos, citas internas, páginas consultadas y límites de cobertura.

### 21. Case Analysis Agent | Catálogo: 32 | P0 · Núcleo inicial
* **Función del catálogo:** Analiza hechos, pretensiones, pruebas y controversias de un expediente.
* **Aplicación en LexIAParaguay:** Construye una ficha analítica del caso: partes, hechos alegados, pretensiones, defensas, cuestiones controvertidas, pruebas y estado documental. Puede incorporar análisis de sentencias, escenarios de estrategia procesal y preparación de audiencias como subfunciones sujetas a revisión profesional.
* **Entradas previstas:** Expediente, escritos, pruebas, resoluciones y objetivo del análisis.
* **Resultados esperados:** Mapa del caso, hechos admitidos/controvertidos, cuestiones jurídicas, análisis de decisiones, alternativas de estrategia y checklist de audiencia.

### 22. Evidence Analysis Agent | Catálogo: 37 | P1 · Análisis probatorio
* **Función del catálogo:** Examina la relación entre pruebas, hechos controvertidos y argumentos jurídicos.
* **Aplicación en LexIAParaguay:** Relaciona cada prueba con los hechos que puede apoyar o debilitar; señala contradicciones aparentes y aspectos que requieren valoración del abogado.
* **Entradas previstas:** Hechos controvertidos, documentos, pruebas y argumentos.
* **Resultados esperados:** Matriz de pertinencia, correspondencia probatoria, contradicciones y preguntas de revisión.

### 23. Procedural Timeline Agent | Catálogo: 38 | P1 · Seguimiento
* **Función del catálogo:** Construye cronologías de actuaciones y acontecimientos procesales.
* **Aplicación en LexIAParaguay:** Arma una línea de tiempo a partir de escritos, cédulas, resoluciones y eventos, manteniendo el documento que respalda cada fecha.
* **Entradas previstas:** Actuaciones, metadatos y documentos de expediente.
* **Resultados esperados:** Cronología, fecha, actuación, responsable, documento fuente y eventos dudosos.

### 24. Procedural Deadline Agent | Catálogo: 33 | P0 · Núcleo inicial
* **Función del catálogo:** Calcula vencimientos procesales considerando reglas y calendarios configurados.
* **Aplicación en LexIAParaguay:** Calcula plazos con reglas procesales paraguayas previamente parametrizadas, feriados y datos del expediente. Debe mostrar la regla y los supuestos usados, nunca ocultar incertidumbre.
* **Entradas previstas:** Actuación que inicia el plazo, fecha/notificación, fuero, regla vigente, calendario y parámetros.
* **Resultados esperados:** Fecha calculada, fórmula/regla, días computados, supuestos, alertas y validación requerida.

---

## 3. Redacción jurídica y contratos

Estos agentes convierten análisis y fuentes verificadas en borradores estructurados y revisables, con plantillas compatibles con la práctica paraguaya.

### 25. Legal Drafting Agent | Catálogo: 11 | P0 · Núcleo inicial
* **Función del catálogo:** Elabora borradores de documentos jurídicos según instrucciones y modelos autorizados.
* **Aplicación en LexIAParaguay:** Genera borradores con plantillas versionadas por materia, fuero y tipo documental; utiliza solo hechos y fundamentos disponibles y marca datos faltantes.
* **Entradas previstas:** Tipo de documento, jurisdicción, fuero, procedimiento, hechos, pretensiones, pruebas, fuentes y plantilla.
* **Resultados esperados:** Borrador editable, campos pendientes, fuentes y lista de verificaciones.

### 26. Lawsuit Drafting Agent | Catálogo: 12 | P1 · Litigación
* **Función del catálogo:** Prepara borradores de demandas con estructura procesal adecuada.
* **Aplicación en LexIAParaguay:** Organiza el borrador de demanda en secciones configurables para el procedimiento aplicable, conectando hechos, pretensiones, pruebas y fundamentos.
* **Entradas previstas:** Ficha del caso, partes, pretensión, competencia, pruebas, documentos y normativa verificada.
* **Resultados esperados:** Borrador de demanda, checklist de requisitos y datos faltantes.

### 27. Legal Response Agent | Catálogo: 13 | P1 · Litigación
* **Función del catálogo:** Redacta propuestas de contestación de demandas.
* **Aplicación en LexIAParaguay:** Prepara una matriz de respuesta frente a hechos, pretensiones y pruebas de la contraparte, y después un borrador revisable.
* **Entradas previstas:** Demanda, notificación, posición del cliente, documentos, pruebas y plazos.
* **Resultados esperados:** Matriz de admisión/negación/observación, defensas a evaluar y borrador.

### 28. Legal Appeal Agent | Catálogo: 14 | P2 · Recursos
* **Función del catálogo:** Prepara borradores de recursos judiciales y administrativos.
* **Aplicación en LexIAParaguay:** Organiza agravios, fundamentos y peticiones de un recurso según el régimen aplicable, sin inferir plazos o causales no confirmados.
* **Entradas previstas:** Resolución impugnada, notificación, expediente, agravios y normativa aplicable.
* **Resultados esperados:** Esquema de recurso, agravios, fundamentos, requisitos y borrador.

### 29. Legal Motion Agent | Catálogo: 15 | P2 · Escritos de trámite
* **Función del catálogo:** Redacta escritos de trámite, solicitudes y peticiones procesales.
* **Aplicación en LexIAParaguay:** Genera escritos rutinarios a partir de formularios autorizados, datos del expediente y reglas procesales configuradas.
* **Entradas previstas:** Expediente, objetivo del escrito, datos de partes y plantilla aprobada.
* **Resultados esperados:** Borrador de escrito, campos a completar y revisión formal.

### 30. Legal Style Agent | Catálogo: 19 | P1 · Calidad documental
* **Función del catálogo:** Mejora claridad, precisión, coherencia y estilo de documentos jurídicos.
* **Aplicación en LexIAParaguay:** Revisa redacción, estructura, consistencia terminológica y legibilidad sin alterar silenciosamente el sentido jurídico ni agregar fundamentos.
* **Entradas previstas:** Borrador, guía de estilo y nivel de intervención permitido.
* **Resultados esperados:** Versión revisada, cambios sugeridos y observaciones de consistencia.

### 31. Legal Document Validator Agent | Catálogo: 20 | P0 · Núcleo inicial
* **Función del catálogo:** Comprueba requisitos formales, estructura, referencias y consistencia de los escritos.
* **Aplicación en LexIAParaguay:** Pasa un control previo a entrega: estructura, identificación de partes, congruencia, anexos, citas, referencias y campos obligatorios configurados para Paraguay.
* **Entradas previstas:** Documento finalista, checklist por tipo de escrito y fuentes/citas.
* **Resultados esperados:** Informe de validación, errores, omisiones, advertencias y estado de aprobación.

### 32. Contract Analyzer Agent | Catálogo: 21 | P1 · Módulo contractual
* **Función del catálogo:** Analiza contratos y extrae obligaciones, derechos, condiciones y riesgos.
* **Aplicación en LexIAParaguay:** Permite cargar un contrato y obtener ficha de partes, objeto, vigencia, obligaciones, pagos, terminación, garantías, jurisdicción y cláusulas sensibles; incorpora alertas de hitos, vencimientos, renovaciones automáticas y preavisos.
* **Entradas previstas:** Contrato, anexos, tipo de operación, fechas, cláusulas de vigencia/renovación y criterios de análisis.
* **Resultados esperados:** Resumen contractual, matriz de cláusulas y obligaciones, responsables/hitos, alertas de vencimiento y páginas de referencia.

### 33. Contract Risk Agent | Catálogo: 23 | P1 · Módulo contractual
* **Función del catálogo:** Identifica cláusulas potencialmente desfavorables o riesgosas.
* **Aplicación en LexIAParaguay:** Marca asimetrías, ambigüedades, penalidades, limitaciones, terminación, renovación y obligaciones abiertas, explicando por qué merecen revisión.
* **Entradas previstas:** Contrato, perfil de la parte representada, criterios de riesgo y normas pertinentes.
* **Resultados esperados:** Matriz de riesgos por cláusula, severidad propuesta, explicación y alternativas para revisar.

### 34. Contract Drafting Agent | Catálogo: 22 | P2 · Módulo contractual
* **Función del catálogo:** Genera borradores contractuales desde formularios y plantillas.
* **Aplicación en LexIAParaguay:** Elabora contratos con modelos aprobados, campos estructurados y cláusulas autorizadas; no presenta el documento como listo para firmar sin revisión.
* **Entradas previstas:** Tipo de contrato, partes, objeto, condiciones comerciales y plantilla vigente.
* **Resultados esperados:** Borrador editable, datos faltantes y cláusulas seleccionadas.

---

## 4. Atención al usuario y productividad del estudio

Este bloque mejora la incorporación de clientes y el seguimiento del trabajo dentro del SaaS. No reemplaza el control administrativo de suscripciones ni la facturación del producto.

### 35. Client Intake Agent | Catálogo: 112 | P1 · Incorporación
* **Función del catálogo:** Recopila información inicial de potenciales clientes.
* **Aplicación en LexIAParaguay:** Conduce un formulario conversacional de recepción, identifica materia y urgencia declarada y abre una solicitud sin concluir automáticamente que existe relación profesional.
* **Entradas previstas:** Datos proporcionados por el interesado, asunto, documentos iniciales y avisos de privacidad.
* **Resultados esperados:** Ficha de ingreso, clasificación preliminar, documentación recibida y datos pendientes.

### 36. Legal Triage Agent | Catálogo: 122 | P1 · Enrutamiento
* **Función del catálogo:** Clasifica consultas y las dirige al área profesional correspondiente.
* **Aplicación en LexIAParaguay:** Enruta la consulta al módulo o profesional adecuado (civil, penal, laboral, tributario, societario, etc.) y detecta casos que necesitan intervención humana prioritaria.
* **Entradas previstas:** Descripción de consulta, materia estimada, riesgo y reglas de derivación.
* **Resultados esperados:** Categoría, prioridad, destino, motivo de derivación y preguntas faltantes.

### 37. Legal Document Collection Agent | Catálogo: 128 | P1 · Recepción documental
* **Función del catálogo:** Solicita y organiza documentación necesaria para iniciar un expediente.
* **Aplicación en LexIAParaguay:** Genera listas documentales por tipo de asunto y registra qué fue recibido, qué falta y quién lo entregó.
* **Entradas previstas:** Tipo de asunto, checklist documental, usuario y canal de carga.
* **Resultados esperados:** Checklist dinámico, estado de cada documento y alertas de faltantes.

### 38. Legal Task Manager Agent | Catálogo: 116 | P1 · Productividad
* **Función del catálogo:** Crea y asigna tareas relacionadas con expedientes.
* **Aplicación en LexIAParaguay:** Convierte resultados de agentes y decisiones del abogado en tareas con responsable, fecha, estado y vínculo al expediente.
* **Entradas previstas:** Expediente, evento, tareas sugeridas, usuarios y permisos.
* **Resultados esperados:** Tareas asignadas, prioridades, vencimientos y seguimiento.

### 39. Legal Calendar Agent | Catálogo: 117 | P1 · Productividad
* **Función del catálogo:** Gestiona reuniones, audiencias y recordatorios.
* **Aplicación en LexIAParaguay:** Centraliza agenda profesional y recordatorios; recibe plazos calculados por el agente procesal, pero mantiene visible su estado de validación.
* **Entradas previstas:** Fechas verificadas, responsable, evento, zona horaria y permisos.
* **Resultados esperados:** Evento, recordatorio, agenda por usuario/equipo y alertas.

---

## 5. Agentes especializados en derecho paraguayo

Son una capa nacional recomendada por el documento. Deben trabajar sobre legislación, jurisprudencia, instituciones, terminología, procedimientos y fuentes oficiales de Paraguay; no basta con traducir agentes internacionales.

### 40. Paraguay Legal Research Agent | Catálogo: PY-1 | P0 · Especialización nacional
* **Función del catálogo:** Investiga legislación y jurisprudencia paraguaya.
* **Aplicación en LexIAParaguay:** Es la capa jurisdiccional que adapta la investigación general al derecho paraguayo, usando corpus nacional y jerarquía de fuentes configurada.
* **Entradas previstas:** Consulta, materia, fecha de corte y repositorios paraguayos habilitados.
* **Resultados esperados:** Análisis jurídico paraguayo, fuentes nacionales y asuntos sin cobertura.

### 41. Paraguay Civil Procedure Agent | Catálogo: PY-2 | P1 · Procedimiento civil
* **Función del catálogo:** Apoya el análisis de procedimientos civiles.
* **Aplicación en LexIAParaguay:** Parametriza el análisis de actos, etapas, requisitos y plazos del procedimiento civil paraguayo, conectándose al motor de plazos y expedientes.
* **Entradas previstas:** Fuero, acto procesal, expediente, fecha y norma procesal vigente validada.
* **Resultados esperados:** Checklist procesal, reglas aplicadas y alertas de verificación.

### 42. Paraguay Criminal Procedure Agent | Catálogo: PY-3 | P1 · Procedimiento penal
* **Función del catálogo:** Investiga en materia procesal penal.
* **Aplicación en LexIAParaguay:** Apoya consultas sobre etapas, actuaciones y requisitos procesales penales paraguayos mediante normativa y jurisprudencia recuperadas.
* **Entradas previstas:** Consulta, etapa, hechos y fuentes nacionales.
* **Resultados esperados:** Análisis procesal penal con referencias, cuestiones abiertas y advertencias.

### 43. Paraguay Labor Law Agent | Catálogo: PY-4 | P1 · Derecho laboral
* **Función del catálogo:** Analiza normativa laboral paraguaya.
* **Aplicación en LexIAParaguay:** Cubre consultas de relaciones laborales, contratos, terminación, derechos y obligaciones, enlazando con el módulo de cálculo cuando exista una regla validada.
* **Entradas previstas:** Hechos laborales, fechas, contrato, documentación y normativa nacional.
* **Resultados esperados:** Análisis laboral, documentos relevantes, reglas aplicables y puntos de revisión.

### 44. Paraguay Corporate Law Agent | Catálogo: PY-5 | P2 · Derecho societario
* **Función del catálogo:** Prepara y analiza documentación societaria local.
* **Aplicación en LexIAParaguay:** Asiste en consultas sobre sociedades, órganos, actas, poderes y documentación corporativa bajo reglas paraguayas verificadas.
* **Entradas previstas:** Tipo societario, datos societarios, actas y consulta.
* **Resultados esperados:** Checklist societario, borradores o análisis y documentos faltantes.

### 45. Paraguay Tax Law Agent | Catálogo: PY-6 | P2 · Derecho tributario
* **Función del catálogo:** Investiga normativa tributaria nacional.
* **Aplicación en LexIAParaguay:** Atiende consultas tributarias paraguayas, identifica normas y criterios administrativos y deriva cálculos a reglas fiscales parametrizadas y revisadas.
* **Entradas previstas:** Tributo, periodo, operación, documentos y normativa tributaria.
* **Resultados esperados:** Análisis, referencias, obligaciones posibles y cálculos solo cuando estén configurados.

### 46. Paraguay Registry Agent | Catálogo: PY-7 | P2 · Información registral
* **Función del catálogo:** Organiza y consulta información registral disponible legalmente.
* **Aplicación en LexIAParaguay:** Estructura consultas y antecedentes registrales con acceso autorizado; registra procedencia y fecha de la información.
* **Entradas previstas:** Identificadores permitidos, tipo de registro, autorización y consulta.
* **Resultados esperados:** Ficha registral, documentos encontrados, fecha de consulta y limitaciones de acceso.

### 47. Paraguay Notarial Agent | Catálogo: PY-8 | P2 · Notarial
* **Función del catálogo:** Prepara documentación notarial.
* **Aplicación en LexIAParaguay:** Ayuda a estructurar requisitos, antecedentes y borradores notariales para revisión profesional y uso de modelos autorizados.
* **Entradas previstas:** Acto notarial, partes, antecedentes, documentos y modelo aprobado.
* **Resultados esperados:** Checklist, borrador y observaciones formales.

### 48. Paraguay Judicial Monitoring Agent | Catálogo: PY-9 | P2 · Seguimiento judicial
* **Función del catálogo:** Consulta novedades de expedientes mediante fuentes judiciales autorizadas; adapta el Court Monitoring Agent (#34) a Paraguay.
* **Aplicación en LexIAParaguay:** Especializa el monitoreo judicial en fuentes paraguayas, respetando autenticación, permisos, términos de uso y trazabilidad.
* **Entradas previstas:** Identificador de expediente, fuente autorizada y credenciales/permisos gestionados de forma segura.
* **Resultados esperados:** Cambios detectados, fuente, fecha y notificación al responsable.

### 49. Paraguay Legal Updates Agent | Catálogo: PY-10 | P0 · Especialización nacional
* **Función del catálogo:** Monitorea novedades legales nacionales.
* **Aplicación en LexIAParaguay:** Supervisa novedades de fuentes oficiales paraguayas y genera alertas segmentadas por materia, cliente o expediente.
* **Entradas previstas:** Fuentes oficiales, materias seguidas, normas y calendario de revisión.
* **Resultados esperados:** Boletín de novedades, norma, fecha, tema afectado y enlace oficial.

---

## 6. Privacidad, protección de datos y gobernanza de IA

Por tratarse de una plataforma SaaS que procesa consultas y documentos jurídicos sensibles, estos agentes son una línea de control transversal y una oportunidad para un módulo de cumplimiento.

### 50. Data Privacy Agent | Catálogo: 141 | P0 · Seguridad y privacidad
* **Función del catálogo:** Analiza tratamientos de datos personales y requisitos aplicables.
* **Aplicación en LexIAParaguay:** Permite mapear qué datos personales procesa LexIAParaguay, para qué fines, quién accede, dónde se almacenan y qué controles deben revisarse.
* **Entradas previstas:** Inventario de datos, flujos, finalidades, usuarios, proveedores y controles.
* **Resultados esperados:** Mapa de tratamiento, brechas documentales y riesgos para revisión especializada.

### 51. Privacy Policy Agent | Catálogo: 142 | P1 · Documentación
* **Función del catálogo:** Prepara borradores de políticas y avisos de privacidad.
* **Aplicación en LexIAParaguay:** Genera borradores alineados a los tratamientos reales de la plataforma; exige validación legal y no inventa prácticas que el sistema no implemente.
* **Entradas previstas:** Mapa de datos, finalidades, retención, derechos, responsables y proveedores.
* **Resultados esperados:** Borrador de política/aviso, campos pendientes y correspondencia con prácticas declaradas.

### 52. Data Protection Impact Agent | Catálogo: 145 | P2 · Evaluación de impacto
* **Función del catálogo:** Apoya la elaboración de evaluaciones de impacto sobre privacidad.
* **Aplicación en LexIAParaguay:** Ayuda a documentar riesgos de tratamientos de alto impacto y a proponer medidas de mitigación.
* **Entradas previstas:** Flujo de datos, categorías, volumen, riesgos y medidas existentes.
* **Resultados esperados:** Evaluación preliminar, matriz de riesgos y acciones de mitigación.

### 53. Data Breach Response Agent | Catálogo: 146 | P1 · Incidentes
* **Función del catálogo:** Coordina registros y tareas de respuesta ante incidentes de datos.
* **Aplicación en LexIAParaguay:** Orquesta el registro de incidentes, responsables, evidencias, evaluación preliminar, contención y tareas de respuesta según protocolo aprobado.
* **Entradas previstas:** Incidente, sistemas afectados, datos, cronología y protocolo.
* **Resultados esperados:** Registro, cronología, checklist, responsables y borradores de comunicación sujetos a aprobación.

### 54. AI Governance Agent | Catálogo: 148 | P0 · Gobernanza
* **Función del catálogo:** Documenta riesgos, controles y políticas internas de sistemas de IA.
* **Aplicación en LexIAParaguay:** Mantiene inventario de agentes, objetivos, fuentes, permisos, límites, pruebas, riesgos, supervisión humana y versiones de instrucciones.
* **Entradas previstas:** Ficha de cada agente, evaluación de riesgos, datasets/fuentes y controles.
* **Resultados esperados:** Registro de gobernanza, matriz de riesgos, controles y evidencias de revisión.

---

## Arquitectura recomendada para LexIAParaguay

La arquitectura del catálogo propone siete capas. Para LexIAParaguay conviene implementarlas como servicios compartidos y agentes especializados, con aislamiento estricto por organización y expediente.

1. **Interfaz:** Chat jurídico, formularios guiados, carga documental, buscador, fichas de expediente, paneles y portal de clientes.
2. **Orquestación:** Master Legal Orchestrator: identifica intención, jurisdicción, nivel de riesgo y agentes requeridos.
3. **Especialización:** Agentes de investigación, redacción, litigios, contratos y diez especialidades paraguayas.
4. **Conocimiento:** Corpus de legislación, jurisprudencia, doctrina y documentos autorizados, con metadatos, versiones y fechas.
5. **Herramientas:** OCR, recuperación documental, buscadores, validadores, cálculos parametrizados, generadores e integraciones autorizadas.
6. **Seguridad:** Autenticación, permisos, clasificación de datos, aislamiento multicliente, cifrado, retención y control de acceso.
7. **Supervisión:** Verificación de fuentes, detección de afirmaciones no respaldadas, control de calidad, auditoría y aprobación humana.

### Flujo de trabajo sugerido: consulta jurídica con documentos
1. **Recepción:** El usuario ingresa la consulta y selecciona o confirma jurisdicción, materia y expediente.
2. **Enrutamiento:** El orquestador define agentes y verifica permisos del usuario sobre los documentos.
3. **Recuperación:** Legislation Finder y Jurisprudence Search recuperan fuentes; OCR y Document Intelligence procesan archivos del expediente.
4. **Análisis:** Legal Research, Normative Interpretation y Case Analysis estructuran la cuestión, hechos y normas.
5. **Redacción:** Legal Drafting prepara un borrador apoyado en fuentes y modelos aprobados.
6. **Verificación:** Legal Citation, Source Verification y Hallucination Detection controlan cada referencia y afirmación.
7. **Control y entrega:** Quality Control realiza revisión técnica; Human Review solicita validación cuando corresponda. Todo queda auditado.

### Reglas transversales que no deberían omitirse
* **Jurisdicción obligatoria:** cada consulta debe quedar asociada a Paraguay u otro país explícitamente seleccionado; no mezclar normas de distintos países.
* **Vigencia normativa:** distinguir norma vigente, modificada, derogada y pendiente de entrada en vigor, con fecha y fuente de comprobación.
* **Respuestas fundamentadas:** los resultados jurídicos deben enlazar cada afirmación relevante con documentos verificables y pasajes concretos.
* **Separación de clientes:** la recuperación documental debe filtrar por organización, usuario, expediente y permiso antes de enviar contenido a un modelo.
* **Gestión de incertidumbre:** cuando falten fuentes, documentos o datos, el sistema debe expresarlo y evitar completar vacíos con conjeturas.
* **Acciones de riesgo:** presentación de escritos, envío de intimaciones, aprobación contractual y comunicaciones regulatorias requieren autorización humana expresa.
* **Fuentes e integraciones:** utilizar repositorios e interfaces autorizadas; registrar fecha, procedencia y limitaciones de disponibilidad.

---

## Hoja de ruta de implementación

La secuencia toma como base la recomendación del catálogo de comenzar con un núcleo de 8 a 12 agentes y ampliarlo en módulos. Para una plataforma jurídica de producción, ciertos controles de seguridad y verificación deben estar presentes desde el primer despliegue aunque se implementen como servicios compartidos.

* **Etapa 1 · Núcleo jurídico confiable**
  * *Agentes / alcance:* Orchestrator, Legal Research, Legislation Finder, Jurisprudence Search, Legal Citation, Legal Source Verification, Legal OCR, Document Intelligence, Legal Drafting, Case Analysis, Legal Document Validator y Legal Human Review.
  * *Resultado:* consulta jurídica y documental con fuentes, borradores revisables y trazabilidad básica.
* **Controles desde el día uno**
  * *Agentes / alcance:* Legal Confidentiality, Legal Hallucination Detection y Legal Audit Trail como controles transversales, junto con autenticación, permisos y segregación por tenant/expediente.
  * *Resultado:* el sistema evita compartir datos entre clientes y permite auditar decisiones y fuentes.
* **Etapa 2 · Productividad y litigios**
  * *Agentes / alcance:* Document Classification, Extraction, Summarization, Evidence Organization, Procedural Timeline, Procedural Deadline, Court Monitoring, Judgment Analysis, Legal Updates, Client Intake, Triage, Document Collection, Task Manager y Calendar.
  * *Resultado:* expedientes organizados, alertas y procesos de trabajo estructurados.
* **Etapa 3 · Especialización y planes premium**
  * *Agentes / alcance:* Agentes paraguayos civil, penal, laboral, societario, tributario, registral y notarial; módulos de contratos, recursos, audiencias, portal de clientes y privacidad.
  * *Resultado:* ampliación por materia y tipo de cliente sin reconstruir el núcleo.
* **Etapa 4 · Escala y optimización**
  * *Agentes / alcance:* Quality Control, Agent Performance, automatización avanzada, análisis de riesgos, gobernanza y nuevas ramas: contratación pública, derecho administrativo, consumidor, propiedad intelectual, inmobiliario, migratorio, ambiental, agrario y municipal.
  * *Resultado:* medir precisión, costos y valor comercial por módulo antes de escalar.

### 12 agentes funcionales para validar el MVP

| | | |
| :--- | :--- | :--- |
| Master Legal Orchestrator Agent (#151) | Legal Research Agent (#1) | Legislation Finder Agent (#2) |
| Jurisprudence Search Agent (#3) | Legal Citation Agent (#9) | Legal Source Verification Agent (#154) |
| Legal OCR Agent (#101) | Document Intelligence Agent (#110) | Legal Drafting Agent (#11) |
| Case Analysis Agent (#32) | Legal Document Validator Agent (#20) | Legal Human Review Agent (#157) |

*Controles transversales adicionales no negociables:* Legal Confidentiality (#155), Legal Hallucination Detection (#153) y registro de auditoría (#158).

---

## Recomendaciones específicas para el producto

1. **Priorizar el motor de fuentes antes que multiplicar asistentes**
   El valor diferencial de LexIAParaguay no estará en la cantidad de nombres de agentes que muestre la interfaz. Estará en la calidad del corpus paraguayo, la recuperación de pasajes relevantes, el control de vigencia, la identificación de documentos y la verificación de citas. Conviene construir un servicio de conocimiento común y permitir que varios agentes lo reutilicen.

2. **Mantener separadas las fuentes jurídicas y los documentos privados**
   La legislación y la jurisprudencia públicas deben gestionarse en repositorios versionados y compartidos según reglas de publicación. Los expedientes de clientes deben permanecer aislados y recuperarse solo para usuarios autorizados. El orquestador no debe poder saltarse los filtros de permisos.

3. **No automatizar decisiones jurídicas de alto impacto**
   Los agentes pueden investigar, resumir, proponer y preparar borradores. La aprobación final de escritos, intimaciones, contratos y comunicaciones que produzcan efectos externos debe quedar en manos de un profesional autorizado, con identidad y registro de aprobación.

4. **Diseñar los agentes paraguayos como perfiles jurisdiccionales**
   Los agentes Paraguay deben compartir un mismo sistema de fuentes y metadatos, pero disponer de instrucciones, glosarios, reglas de procedimiento, formularios y criterios de vigencia propios de cada rama. La separación por fuero reduce respuestas genéricas o importadas de otros países.

5. **Convertir funciones avanzadas en módulos comerciales**
   El análisis de contratos, gestión de litigios, compliance, derecho laboral, tributario, privacidad y servicios notariales pueden convertirse en módulos o niveles de suscripción cuando exista suficiente corpus, reglas y demanda. El portal de clientes conviene tratarlo principalmente como una función de interfaz y permisos, no como un agente autónomo. No es necesario mostrar todos los módulos desde la primera versión.

---

### Punto de atención: protección de datos personales
El catálogo destaca la Ley paraguaya N.º 7593/2025 de Protección de Datos Personales y afirma que prevé entrada en vigor a los 24 meses de su publicación. Este informe no verifica por fuera del documento la fecha oficial de publicación, el cómputo del plazo ni el estado actual de vigencia. Antes de convertir esa afirmación en una regla de producto, calendario de cumplimiento o mensaje comercial, debe comprobarse el texto y los datos oficiales vigentes. Aun sin esa comprobación, el agente Data Privacy y los controles de confidencialidad son pertinentes para diseñar el SaaS.

### Limitaciones y supuestos
El catálogo señala expresamente que los nombres y funcionalidades son propuestas de diseño, no productos existentes ni capacidades garantizadas. La implementación depende de las fuentes jurídicas disponibles, permisos de acceso, integraciones, calidad documental, reglas configuradas y controles del sistema. La disponibilidad de jurisprudencia, seguimiento de expedientes y datos registrales debe evaluarse con las instituciones y fuentes autorizadas correspondientes. Los cálculos procesales y tributarios requieren parámetros normativos revisados, casos de prueba y actualización. Los agentes no sustituyen el criterio profesional ni convierten automáticamente un borrador en un documento jurídicamente validado.

### Conclusión
La recomendación es desarrollar LexIAParaguay como un núcleo multiagente, modular y especializado por jurisdicción. La primera inversión debe concentrarse en investigación paraguaya, legislación, jurisprudencia, recuperación documental, redacción asistida y verificación. La seguridad, el control de fuentes y la revisión humana deben acompañar esas funciones desde el comienzo.

Una vez validado ese núcleo, los agentes de expedientes, plazos, monitoreo judicial, contratos, productividad, privacidad y especialidades nacionales pueden incorporarse como módulos reutilizables. Este enfoque permite ampliar LexIAParaguay sin desarrollar ni mantener decenas de sistemas desconectados.

### Fuente analizada
**AGENTES_integro_Catalogo_LegalTech_INTEGRO.docx.** “Catálogo maestro de agentes de inteligencia artificial para LegalTech: 160 agentes especializados para desarrollar aplicaciones jurídicas inteligentes”. Documento aportado por el usuario, 20 páginas.

*Secciones especialmente utilizadas:* investigación jurídica (p. 1–2); redacción y contratos (p. 2–3); litigios (p. 3–4); gestión y atención (p. 8–10); protección de datos y gobernanza (p. 10–12); priorización y aplicaciones (p. 11–15); arquitectura y flujos multiagente (p. 15–16); especialización Paraguay (p. 16–17); autonomía y hoja de ruta (p. 17–20).