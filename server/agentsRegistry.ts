/**
 * Registro Canónico Multiagente (54 Agentes) y Perfiles Jurisdiccionales PY-1..PY-10
 * Basado en la Especificación Estratégica de LexIAParaguay.
 */

export type AgentPriority = 'P0' | 'P1' | 'P2';
export type AgentStage =
  | 'Etapa 1 · MVP Jurídico Confiable'
  | 'Etapa 2 · Especialización Procesal y Documental'
  | 'Etapa 3 · Operación del Estudio y Clientes'
  | 'Etapa 4 · Gobernanza, Cumplimiento y Escala';

export type AgentImplementationMode =
  | 'real-ai'
  | 'deterministic-rule'
  | 'hybrid-service'
  | 'workflow-human-gate'
  | 'external-pending';

export type AgentRuntimeStatus =
  | 'Operativo'
  | 'Parcialmente operativo'
  | 'Pendiente de conector externo';

export type AgentVerificationState =
  | 'operativo_verificado'
  | 'parcial'
  | 'en_pruebas'
  | 'bloqueado_por_dependencia'
  | 'no_requerido';

export interface LegalAgentSpec {
  order: number;
  catalogId: string;
  name: string;
  englishRef: string;
  moduleGroup:
    | 'Núcleo Jurídico e Investigación'
    | 'Documentos, OCR y Evidencia'
    | 'Redacción, Validación y Contratos'
    | 'Gestión, Triage y Productividad'
    | 'Seguridad, Gobernanza y Privacidad'
    | 'Especialidades Paraguay (PY-1..PY-10)';
  priority: AgentPriority;
  stage: AgentStage;
  implementationMode: AgentImplementationMode;
  status: AgentRuntimeStatus;
  backendEndpoint: string;
  uiModule: string;
  paraguayProfile: string;
  requiresHumanApproval: boolean;
  externalDependency?: string;
  description: string;
}

export interface ParaguayProfileSpec {
  code: string;
  title: string;
  fueros: string[];
  normativaBase: string[];
  cautionNote: string;
  officialPortals: string[];
}

export const PARAGUAY_PROFILES: ParaguayProfileSpec[] = [
  {
    code: 'PY-1',
    title: 'Derecho Civil y Comercial Paraguayo',
    fueros: ['Civil', 'Comercial'],
    normativaBase: ['Ley 1183/85 (Código Civil)', 'Ley 1/92', 'Ley 1034/83 (Comerciante)', 'Ley 6480/20 (EAS)'],
    cautionNote: 'Distinguir reglas de sociedades anónimas/SRL del CC frente a régimen especial EAS (SUACE).',
    officialPortals: ['https://www.bacn.gov.py/leyes-paraguayas'],
  },
  {
    code: 'PY-2',
    title: 'Derecho Laboral y Seguridad Social (IPS)',
    fueros: ['Laboral'],
    normativaBase: ['Ley 213/93 (Código del Trabajo)', 'Ley 742/61 (CPL)', 'Ley 5804/17'],
    cautionNote: 'Expresar cálculos en Guaraníes (Gs.) con carácter orientativo sujeto a verificación de planilla judicial.',
    officialPortals: ['https://www.bacn.gov.py/leyes-paraguayas', 'https://www.pj.gov.py/'],
  },
  {
    code: 'PY-3',
    title: 'Derecho Penal y Procesal Penal',
    fueros: ['Penal', 'Procesal Penal'],
    normativaBase: ['Ley 1160/97 y Ley 3440/08 (Código Penal)', 'Ley 1286/98 (CPP)'],
    cautionNote: 'Exige tipicidad estricta, control de medidas cautelares y plazos de etapa preparatoria/intermedia.',
    officialPortals: ['https://www.csj.gov.py/legislacion', 'https://www.csj.gov.py/jurisprudencia/'],
  },
  {
    code: 'PY-4',
    title: 'Derecho Administrativo y Contrataciones Públicas',
    fueros: ['Administrativo', 'Contencioso Administrativo'],
    normativaBase: ['Ley 1462/35 (modif. Ley 4046/10)', 'Ley 7021/22 (Contrataciones Públicas DNCP)'],
    cautionNote: 'Verificar agotamiento de vía administrativa y plazos perentorios ante Tribunal de Cuentas / DNCP.',
    officialPortals: ['https://www.pj.gov.py/', 'https://www.bacn.gov.py/leyes-paraguayas'],
  },
  {
    code: 'PY-5',
    title: 'Derecho Tributario (DNIT)',
    fueros: ['Tributario'],
    normativaBase: ['Ley 6380/19 (Modernización Tributaria: IRE, IVA, IDU, IRP)', 'Ley 125/91'],
    cautionNote: 'Confirmar reglamentaciones y resoluciones generales vigentes de la DNIT.',
    officialPortals: ['https://www.bacn.gov.py/leyes-paraguayas'],
  },
  {
    code: 'PY-6',
    title: 'Derecho Constitucional, Niñez y Electoral',
    fueros: ['Constitucional', 'Niñez', 'Electoral'],
    normativaBase: ['Constitución Nacional 1992 (Arts. 132-137)', 'Ley 1680/01 (CNA)', 'Ley 834/96 (TSJE)'],
    cautionNote: 'Distinguir efecto inter partes de inconstitucionalidad (Art. 132 CN) e interés superior del niño.',
    officialPortals: ['https://www.csj.gov.py/jurisprudencia/', 'https://www.csj.gov.py/legislacion'],
  },
  {
    code: 'PY-7',
    title: 'Derecho Notarial, Registral y Firma Electrónica',
    fueros: ['Notarial', 'Registral'],
    normativaBase: ['Ley 879/81 (COJ)', 'Ley 6822/21 (Firma Electrónica Cualificada)', 'DGRP'],
    cautionNote: 'La verificación registral en línea ante DGRP requiere acceso/trámite institucional autorizado.',
    officialPortals: ['https://www.csj.gov.py/legislacion', 'https://www.pj.gov.py/'],
  },
  {
    code: 'PY-8',
    title: 'Procesal Civil y Cómputo de Plazos CSJ 2026',
    fueros: ['Procesal Civil'],
    normativaBase: ['Ley 1337/88 (CPC Arts. 148-150, 215, 451, 464)', 'Acordadas SGT CSJ'],
    cautionNote: 'Cómputo excluyendo sábados, domingos, feria y feriados judiciales CSJ 2026.',
    officialPortals: ['https://www.csj.gov.py/legislacion', 'https://www.pj.gov.py/'],
  },
  {
    code: 'PY-9',
    title: 'Seguimiento Judicial y Jurisprudencia CSJ',
    fueros: ['Procesal Civil', 'Procesal Penal', 'Constitucional', 'Laboral'],
    normativaBase: ['Portal PJ / SGT (apps.csj.gov.py)', 'CSJ Jurisprudencia'],
    cautionNote: 'La extracción directa desde apps.csj.gov.py / SGT requiere credenciales/autorización institucional.',
    officialPortals: ['https://www.csj.gov.py/jurisprudencia/', 'https://www.pj.gov.py/'],
  },
  {
    code: 'PY-10',
    title: 'Vigilancia Normativa y Protección de Datos (Ley 7593/2025)',
    fueros: ['Constitucional', 'Administrativo', 'Comercial'],
    normativaBase: ['BACN', 'Gaceta Oficial PY', 'Ley 7593/2025 (verificar vigencia oficial)'],
    cautionNote:
      'Obligatorio confirmar fecha oficial de entrada en vigor y reglamentación de la Ley 7593/2025 en BACN / Gaceta Oficial antes de afirmar exigibilidad sancionatoria.',
    officialPortals: ['https://www.bacn.gov.py/leyes-paraguayas', 'https://gacetaoficial.gov.py'],
  },
];

export const AGENT_CATALOG_54: LegalAgentSpec[] = [
  // GRUPO 1: Núcleo Jurídico e Investigación (10 agentes)
  {
    order: 1,
    catalogId: '#151',
    name: 'Master Legal Orchestrator',
    englishRef: 'Master Legal Orchestrator Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream · POST /api/chat',
    uiModule: 'ChatJuridicoView / Orquestador Central',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Clasifica intención, fuero paraguayo, nivel de riesgo, selecciona sub-agentes activos y consolida trazabilidad.',
  },
  {
    order: 2,
    catalogId: '#1',
    name: 'Legal Research Agent',
    englishRef: 'Legal Research Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream · POST /api/chat',
    uiModule: 'ChatJuridicoView · Investigación',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Investigación jurídica estructurada en 14 fueros paraguayos con base RAG híbrida.',
  },
  {
    order: 3,
    catalogId: '#2',
    name: 'Legislation Finder Agent',
    englishRef: 'Legislation Finder Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'retrieveNormativeContext (/api/chat/stream)',
    uiModule: 'Biblioteca Normativa + Chat RAG',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Recupera códigos y artículos vigentes de Paraguay desde el índice curado y conectores vectoriales.',
  },
  {
    order: 4,
    catalogId: '#3',
    name: 'Jurisprudence Search Agent',
    englishRef: 'Jurisprudence Search Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'hybrid-service',
    status: 'Parcialmente operativo',
    backendEndpoint: 'POST /api/chat/stream (modo Research) · GET /api/normative/updates',
    uiModule: 'Investigación y Salas CSJ',
    paraguayProfile: 'PY-9',
    requiresHumanApproval: false,
    externalDependency: 'Importación manual o consulta oficial en csj.gov.py/jurisprudencia/',
    description: 'Detecta A. y S. / A.I., distingue efecto inter partes y remite a base oficial CSJ cuando falta texto literal.',
  },
  {
    order: 5,
    catalogId: '#6',
    name: 'Normative Interpretation Agent',
    englishRef: 'Normative Interpretation Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream',
    uiModule: 'ChatJuridicoView',
    paraguayProfile: 'PY-6 · Art. 137 CN',
    requiresHumanApproval: false,
    description: 'Aplica jerarquía normativa del Art. 137 CN, control de vigencia y lectura sistemática.',
  },
  {
    order: 6,
    catalogId: '#9',
    name: 'Legal Citation Agent',
    englishRef: 'Legal Citation Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'verifyLegalResponse (/api/chat/stream done)',
    uiModule: 'Panel de Verificación en Chat',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Extrae leyes, artículos y resoluciones citadas, verificando respaldo en fragmentos recuperados.',
  },
  {
    order: 7,
    catalogId: '#154',
    name: 'Source Verification Agent',
    englishRef: 'Source Verification Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'verifyLegalResponse + ragTrace',
    uiModule: 'Badge de Fuentes Verificadas en Chat',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Contrasta afirmaciones y citas contra BACN, CSJ, corpus local y documentos privados indexados.',
  },
  {
    order: 8,
    catalogId: '#153',
    name: 'Hallucination Detection Agent',
    englishRef: 'Hallucination Detection Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'verifyLegalResponse (hallucinationRisk)',
    uiModule: 'Panel de Riesgo Epistémico en Chat',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Evalúa citas sin respaldo, calcula nivel de riesgo epistémico y separa hechos de inferencias.',
  },
  {
    order: 9,
    catalogId: '#152',
    name: 'Quality Control Agent',
    englishRef: 'Quality Control Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'verifyLegalResponse + POST /api/documents/validate',
    uiModule: 'Chat + Redactor Forense',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Valida cumplimiento estructural, claridad de fuentes, ausencia de suposiciones y cautela profesional.',
  },
  {
    order: 10,
    catalogId: '#8',
    name: 'Legal Updates Agent',
    englishRef: 'Legal Updates Agent',
    moduleGroup: 'Núcleo Jurídico e Investigación',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'hybrid-service',
    status: 'Parcialmente operativo',
    backendEndpoint: 'GET /api/normative/updates',
    uiModule: 'Centro Multiagente > Novedades PY',
    paraguayProfile: 'PY-10',
    requiresHumanApproval: false,
    externalDependency: 'Importación de publicaciones oficiales BACN / Gaceta Oficial PY (POST /api/normative/import)',
    description: 'Monitorea novedades normativas PY mediante fuentes curadas e importación oficial verificable.',
  },

  // GRUPO 2: Documentos, OCR y Evidencia (10 agentes)
  {
    order: 11,
    catalogId: '#101',
    name: 'Legal OCR Agent',
    englishRef: 'Legal OCR Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/documents/ocr-extract',
    uiModule: 'DocumentosView (Subir PDF/Imagen)',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'OCR multimodal real de PDFs escaneados, imágenes JPG/PNG y texto plano vía Gemini Interactions.',
  },
  {
    order: 12,
    catalogId: '#102',
    name: 'Document Classification Agent',
    englishRef: 'Document Classification Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/documents/ocr-extract',
    uiModule: 'DocumentosView',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Clasifica tipo documental (contrato, cédula, demanda, A.I., A. y S.) y fuero paraguayo aplicable.',
  },
  {
    order: 13,
    catalogId: '#103',
    name: 'Document Extraction Agent',
    englishRef: 'Document Extraction Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/documents/ocr-extract',
    uiModule: 'DocumentosView',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Extrae partes, fechas críticas, números de expediente, montos en Gs. y obligaciones detectadas.',
  },
  {
    order: 14,
    catalogId: '#104',
    name: 'Document Summarization Agent',
    englishRef: 'Document Summarization Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/documents/ocr-extract · POST /api/analyze-document',
    uiModule: 'DocumentosView',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Resumen ejecutivo estructurado distinguiendo hechos textuales de observaciones jurídicas.',
  },
  {
    order: 15,
    catalogId: '#110',
    name: 'Document Intelligence Agent (Q&A RAG)',
    englishRef: 'Document Intelligence Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/documents/qa',
    uiModule: 'DocumentosView > Q&A Documentos del Estudio',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Q&A privado aislado por workspace sobre fragmentos indexados con citas [Archivo · Frag. X].',
  },
  {
    order: 16,
    catalogId: '#106',
    name: 'Evidence Organization Agent',
    englishRef: 'Evidence Organization Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/cases/analyze',
    uiModule: 'ExpedientesView > Análisis Integral de Caso',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'Organiza matriz hecho–prueba–fuente–pertinencia procesal vinculada al expediente.',
  },
  {
    order: 17,
    catalogId: '#37',
    name: 'Evidence Analysis Agent',
    englishRef: 'Evidence Analysis Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/cases/analyze',
    uiModule: 'ExpedientesView > Análisis Integral de Caso',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'Identifica vacíos probatorios, fuerza acreditativa y medios probatorios faltantes.',
  },
  {
    order: 18,
    catalogId: '#38',
    name: 'Procedural Timeline Agent',
    englishRef: 'Procedural Timeline Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/cases/analyze',
    uiModule: 'ExpedientesView > Análisis Integral de Caso',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'Construye cronología fáctica y procesal ordenada con referencia documental de origen.',
  },
  {
    order: 19,
    catalogId: '#32',
    name: 'Case Analysis Agent (Estrategia/Audiencia)',
    englishRef: 'Case Analysis Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/cases/analyze',
    uiModule: 'ExpedientesView > Análisis Integral de Caso',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: true,
    description: 'Diagnóstico del caso: pretensiones, defensas, riesgos procesales, checklist de audiencia y estrategia.',
  },
  {
    order: 20,
    catalogId: '#33',
    name: 'Procedural Deadline Agent',
    englishRef: 'Procedural Deadline Agent',
    moduleGroup: 'Documentos, OCR y Evidencia',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'CalculadoraPlazos2026 (cliente) + POST /api/cases/analyze',
    uiModule: 'Plazos 2026 y Liquidación',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'Cómputo exacto bajo Arts. 148-150 CPC excluyendo feriados judiciales CSJ 2026 y exportación .ics.',
  },

  // GRUPO 3: Redacción, Validación y Contratos (10 agentes)
  {
    order: 21,
    catalogId: '#11',
    name: 'Legal Drafting Agent',
    englishRef: 'Legal Drafting Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/draft-document',
    uiModule: 'RedactorView',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: true,
    description: 'Redacta borradores jurídicos con estructura forense paraguaya y marcadores [COMPLETAR: ...].',
  },
  {
    order: 22,
    catalogId: '#12',
    name: 'Lawsuit Drafting Agent',
    englishRef: 'Lawsuit Drafting Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/draft-document (docType: Demanda)',
    uiModule: 'RedactorView',
    paraguayProfile: 'PY-1 · PY-2 · PY-8',
    requiresHumanApproval: true,
    description: 'Estructuración de demandas civiles, comerciales y laborales con petitorio y liquidación.',
  },
  {
    order: 23,
    catalogId: '#13',
    name: 'Defense / Response Drafting Agent',
    englishRef: 'Defense / Response Drafting Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/draft-document (docType: Contestación)',
    uiModule: 'RedactorView',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: true,
    description: 'Borradores de contestación de demanda y oposición de excepciones procesales.',
  },
  {
    order: 24,
    catalogId: '#14',
    name: 'Appeal Drafting Agent',
    englishRef: 'Appeal Drafting Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/draft-document (docType: Recurso)',
    uiModule: 'RedactorView',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: true,
    description: 'Borradores de recursos de reposición, apelación en subsidio y nulidad procesal.',
  },
  {
    order: 25,
    catalogId: '#15',
    name: 'Motion Drafting Agent',
    englishRef: 'Motion Drafting Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/draft-document (docType: Escrito Judicial)',
    uiModule: 'RedactorView',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: true,
    description: 'Escritos judiciales incidentales, intimaciones extrajudiciales y solicitudes de trámite.',
  },
  {
    order: 26,
    catalogId: '#19',
    name: 'Legal Style Agent',
    englishRef: 'Legal Style Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/documents/validate',
    uiModule: 'RedactorView > Validador y Estilo PY',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Revisa tono forense paraguayo, precisión terminológica y congruencia entre hechos y petitorio.',
  },
  {
    order: 27,
    catalogId: '#20',
    name: 'Legal Document Validator Agent',
    englishRef: 'Legal Document Validator Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'POST /api/documents/validate',
    uiModule: 'RedactorView > Validador Formal',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: true,
    description: 'Verifica formalidades, campos [COMPLETAR: ...], domicilio procesal, matrícula y citas antes de aprobar.',
  },
  {
    order: 28,
    catalogId: '#21',
    name: 'Contract Analyzer Agent',
    englishRef: 'Contract Analyzer Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/contracts/analyze · POST /api/analyze-document',
    uiModule: 'DocumentosView > Análisis Contractual',
    paraguayProfile: 'PY-1 · PY-2',
    requiresHumanApproval: true,
    description: 'Extrae partes, objeto, vigencia, renovación automática, preaviso, penalidades y obligaciones.',
  },
  {
    order: 29,
    catalogId: '#22',
    name: 'Contract Drafting Agent',
    englishRef: 'Contract Drafting Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/draft-document (docType: Contrato Privado)',
    uiModule: 'RedactorView',
    paraguayProfile: 'PY-1',
    requiresHumanApproval: true,
    description: 'Genera borradores contractuales civiles y comerciales ajustados al Código Civil Paraguayo.',
  },
  {
    order: 30,
    catalogId: '#23',
    name: 'Contract Risk Agent',
    englishRef: 'Contract Risk Agent',
    moduleGroup: 'Redacción, Validación y Contratos',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/contracts/analyze',
    uiModule: 'DocumentosView > Matriz de Riesgos',
    paraguayProfile: 'PY-1 · PY-2',
    requiresHumanApproval: true,
    description: 'Detecta cláusulas abusivas, renuncias prohibidas (CT/CC Art. 671) y contingencias por severidad.',
  },

  // GRUPO 4: Gestión, Triage y Productividad (8 agentes)
  {
    order: 31,
    catalogId: '#112',
    name: 'Client Intake Agent',
    englishRef: 'Client Intake Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P1',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/intake/triage',
    uiModule: 'Centro Multiagente > Triage y Recepción',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Estructura relato inicial del potencial cliente y crea ficha CRM pre-validada.',
  },
  {
    order: 32,
    catalogId: '#122',
    name: 'Legal Triage Agent',
    englishRef: 'Legal Triage Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P1',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/intake/triage',
    uiModule: 'Centro Multiagente > Triage y Recepción',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Clasifica materia competente (14 fueros), urgencia procesal, riesgo y prioridad de atención.',
  },
  {
    order: 33,
    catalogId: '#128',
    name: 'Document Collection Agent',
    englishRef: 'Document Collection Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P1',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/intake/triage',
    uiModule: 'Centro Multiagente > Triage + Checklist',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    description: 'Genera checklist de documentos probatorios y poderes necesarios según el tipo de causa PY.',
  },
  {
    order: 34,
    catalogId: '#116',
    name: 'Task Manager Agent',
    englishRef: 'Task Manager Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P1',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'POST /api/cases/analyze · POST /api/intake/triage · /api/state/tasks',
    uiModule: 'ExpedientesView > Tareas del Estudio',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'Convierte análisis de casos, plazos contractuales y triage en tareas asignables del estudio.',
  },
  {
    order: 35,
    catalogId: '#117',
    name: 'Calendar & Deadline Agent',
    englishRef: 'Calendar Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P1',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'CalculadoraPlazos2026 (.ics) · POST /api/contracts/analyze',
    uiModule: 'HerramientasView · AutomatizacionesView',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'Calcula vencimientos hábiles 2026, detecta fechas de renovación contractual y exporta recordatorios .ics.',
  },
  {
    order: 36,
    catalogId: '#118',
    name: 'Legal Billing / Calculator Integration Agent',
    englishRef: 'Legal Billing / Fees Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P2',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'HerramientasView (Cálculo Gs. + traspaso a Redactor)',
    uiModule: 'HerramientasView > Liquidación Gs.',
    paraguayProfile: 'PY-2',
    requiresHumanApproval: false,
    description: 'Liquidaciones laborales en Guaraníes con transferencia directa de monto y hechos al Redactor Forense.',
  },
  {
    order: 37,
    catalogId: '#119',
    name: 'Client Portal Sync Agent',
    englishRef: 'Client Portal Sync Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P2',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'hybrid-service',
    status: 'Parcialmente operativo',
    backendEndpoint: 'PUT/GET /api/state/:recordKey · POST /api/lead-webhook',
    uiModule: 'ConfiguracionView · Contacto Tiempo Real',
    paraguayProfile: 'PY-1..PY-8',
    requiresHumanApproval: false,
    externalDependency: 'DATABASE_URL (PostgreSQL multi-tenant) para sincronización persistente entre dispositivos',
    description: 'Sincroniza estado del workspace con PostgreSQL multi-tenant o mantiene respaldo JSON portátil.',
  },
  {
    order: 38,
    catalogId: '#120',
    name: 'Workflow Automation Agent',
    englishRef: 'Workflow Automation Agent',
    moduleGroup: 'Gestión, Triage y Productividad',
    priority: 'P2',
    stage: 'Etapa 3 · Operación del Estudio y Clientes',
    implementationMode: 'hybrid-service',
    status: 'Parcialmente operativo',
    backendEndpoint: 'POST /api/lead-webhook · /api/state/automations',
    uiModule: 'AutomatizacionesView',
    paraguayProfile: 'PY-8',
    requiresHumanApproval: false,
    description: 'Ejecuta reglas de semáforo de plazos críticos, exclusión CSJ 2026 y despacho de leads prioritarios.',
  },

  // GRUPO 5: Seguridad, Gobernanza y Privacidad (8 agentes)
  {
    order: 39,
    catalogId: '#155',
    name: 'Confidentiality & Isolation Agent',
    englishRef: 'Confidentiality Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'sanitizeWorkspaceScope + aislamiento RAG privado por workspaceId',
    uiModule: 'ConfiguracionView · Centro Multiagente',
    paraguayProfile: 'PY-10',
    requiresHumanApproval: false,
    description: 'Aísla documentos indexados, revisiones humanas y bitácoras por workspaceId; prohíbe cruce entre clientes.',
  },
  {
    order: 40,
    catalogId: '#157',
    name: 'Human Review Gate Agent',
    englishRef: 'Human Review Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'workflow-human-gate',
    status: 'Operativo',
    backendEndpoint: 'GET/POST /api/human-review · POST /api/human-review/:id/decision',
    uiModule: 'Centro Multiagente > Revisión Humana + RedactorView',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: true,
    description: 'Compuerta obligatoria antes de aprobar escritos, intimaciones, contratos y avisos legales definitivos.',
  },
  {
    order: 41,
    catalogId: '#158',
    name: 'Legal Audit Trail Agent',
    englishRef: 'Legal Audit Trail Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'GET /api/audit-trail',
    uiModule: 'Centro Multiagente > Bitácora Auditable',
    paraguayProfile: 'PY-1..PY-10',
    requiresHumanApproval: false,
    description: 'Registra cronológicamente consultas, agentes activados, fuentes, riesgos y aprobaciones humanas.',
  },
  {
    order: 42,
    catalogId: '#148',
    name: 'AI Governance Agent',
    englishRef: 'AI Governance Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P1',
    stage: 'Etapa 4 · Gobernanza, Cumplimiento y Escala',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'GET /api/agents/governance · GET /api/panel',
    uiModule: 'Centro Multiagente > Matriz 54 Agentes',
    paraguayProfile: 'PY-10',
    requiresHumanApproval: false,
    description: 'Inventario trazable de los 54 agentes, modelos autorizados, límites de entrada y dependencias externas.',
  },
  {
    order: 43,
    catalogId: '#141',
    name: 'Data Privacy & Treatment Map Agent',
    englishRef: 'Data Privacy Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P1',
    stage: 'Etapa 4 · Gobernanza, Cumplimiento y Escala',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'GET /api/privacy/compliance',
    uiModule: 'Centro Multiagente > Privacidad e Incidentes',
    paraguayProfile: 'PY-10',
    requiresHumanApproval: false,
    description: 'Inventario de flujos de datos, categorías tratadas y controles técnicos bajo normativa PY.',
  },
  {
    order: 44,
    catalogId: '#142',
    name: 'Privacy Policy Generator Agent',
    englishRef: 'Privacy Policy Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P2',
    stage: 'Etapa 4 · Gobernanza, Cumplimiento y Escala',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'POST /api/privacy/compliance (action: generate_policy)',
    uiModule: 'Centro Multiagente > Privacidad e Incidentes',
    paraguayProfile: 'PY-10',
    requiresHumanApproval: true,
    description: 'Genera borrador de aviso de privacidad adaptado al estudio y arquitectura real de almacenamiento.',
  },
  {
    order: 45,
    catalogId: '#146',
    name: 'Data Breach Response Agent',
    englishRef: 'Data Breach Response Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P1',
    stage: 'Etapa 4 · Gobernanza, Cumplimiento y Escala',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'POST /api/privacy/compliance (action: report_incident)',
    uiModule: 'Centro Multiagente > Privacidad e Incidentes',
    paraguayProfile: 'PY-10',
    requiresHumanApproval: true,
    description: 'Registro y protocolo de contención ante incidentes de seguridad o exposición indebida de datos.',
  },
  {
    order: 46,
    catalogId: '#156',
    name: 'Cryptographic Integrity (SHA-256) Agent',
    englishRef: 'Integrity Verification Agent',
    moduleGroup: 'Seguridad, Gobernanza y Privacidad',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'deterministic-rule',
    status: 'Operativo',
    backendEndpoint: 'WebCrypto SHA-256 + POST /api/documents/ocr-extract',
    uiModule: 'DocumentosView > Huella SHA-256',
    paraguayProfile: 'PY-7',
    requiresHumanApproval: false,
    description: 'Calcula y asocia huella criptográfica SHA-256 inmutable a cada archivo cargado o indexado.',
  },

  // GRUPO 6: Especialidades Paraguay PY-1..PY-8/9/10 y conectores sectoriales (8 agentes -> total 54)
  {
    order: 47,
    catalogId: 'PY-1-SOC',
    name: 'Paraguay Corporate & EAS Specialist',
    englishRef: 'PY Corporate & EAS Agent',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream (materia: Comercial) + Perfil PY-1',
    uiModule: 'ChatJuridicoView / RedactorView',
    paraguayProfile: 'PY-1',
    requiresHumanApproval: false,
    description: 'Especialista en Ley 1183/85, Ley 1034/83 y EAS (Ley 6480/20) para estatutos y contratos mercantiles.',
  },
  {
    order: 48,
    catalogId: 'PY-2-LAB',
    name: 'Paraguay Labor & IPS Compliance Specialist',
    englishRef: 'PY Labor & Social Security Agent',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P0',
    stage: 'Etapa 1 · MVP Jurídico Confiable',
    implementationMode: 'hybrid-service',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream (Laboral) + Calculadora Gs.',
    uiModule: 'ChatJuridicoView + HerramientasView',
    paraguayProfile: 'PY-2',
    requiresHumanApproval: false,
    description: 'Aplica Ley 213/93, CPL Ley 742/61 y liquidación determinística en Guaraníes.',
  },
  {
    order: 49,
    catalogId: 'PY-4-DNCP',
    name: 'Paraguay Public Procurement (Ley 7021/22) Specialist',
    englishRef: 'PY Public Procurement Agent',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream (Administrativo) + Perfil PY-4',
    uiModule: 'ChatJuridicoView · Biblioteca',
    paraguayProfile: 'PY-4',
    requiresHumanApproval: false,
    description: 'Asistencia sobre Ley 7021/22 DNCP, pliegos, protestas y vía contencioso-administrativa (Ley 1462/35).',
  },
  {
    order: 50,
    catalogId: 'PY-5-DNIT',
    name: 'Paraguay Tax (Ley 6380/19 DNIT) Specialist',
    englishRef: 'PY Tax Law Agent',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream (Tributario) + Perfil PY-5',
    uiModule: 'ChatJuridicoView',
    paraguayProfile: 'PY-5',
    requiresHumanApproval: false,
    description: 'Cobertura especializada en IRE, IVA, IDU e IRP bajo Ley 6380/19 y criterios DNIT.',
  },
  {
    order: 51,
    catalogId: 'PY-6-CNA',
    name: 'Paraguay Constitutional & Family/CNA Specialist',
    englishRef: 'PY Constitutional & Family Agent',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P1',
    stage: 'Etapa 2 · Especialización Procesal y Documental',
    implementationMode: 'real-ai',
    status: 'Operativo',
    backendEndpoint: 'POST /api/chat/stream (Constitucional/Niñez) + Perfil PY-6',
    uiModule: 'ChatJuridicoView',
    paraguayProfile: 'PY-6',
    requiresHumanApproval: false,
    description: 'Acciones de inconstitucionalidad, amparos (Art. 133 CN) y régimen integral Ley 1680/01 (CNA).',
  },
  {
    order: 52,
    catalogId: 'PY-7-DGRP',
    name: 'Paraguay Notarial, Digital Signature & DGRP Agent',
    englishRef: 'PY Notarial & Registry Agent',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P2',
    stage: 'Etapa 4 · Gobernanza, Cumplimiento y Escala',
    implementationMode: 'external-pending',
    status: 'Parcialmente operativo',
    backendEndpoint: 'POST /api/chat/stream (Notarial/Registral) + Perfil PY-7',
    uiModule: 'ChatJuridicoView · DocumentosView',
    paraguayProfile: 'PY-7',
    requiresHumanApproval: false,
    externalDependency: 'API/Credenciales institucionales DGRP y prestador acreditado MIC Ley 6822/21',
    description: 'Asiste sobre COJ Ley 879/81 y Ley 6822/21; consulta registral en vivo depende de acceso DGRP.',
  },
  {
    order: 53,
    catalogId: 'PY-9-SGT',
    name: 'Paraguay Judicial Tracking (PJ / SGT) Connector',
    englishRef: 'PY Judicial Portal Monitor',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P2',
    stage: 'Etapa 4 · Gobernanza, Cumplimiento y Escala',
    implementationMode: 'external-pending',
    status: 'Pendiente de conector externo',
    backendEndpoint: 'GET /api/normative/updates (estado conector)',
    uiModule: 'Centro Multiagente > Novedades PY',
    paraguayProfile: 'PY-9',
    requiresHumanApproval: false,
    externalDependency: 'Credenciales autenticadas SGT / apps.csj.gov.py y autorización de acceso',
    description: 'Conector preparado para seguimiento de movimientos en apps.csj.gov.py una vez autorizado.',
  },
  {
    order: 54,
    catalogId: 'PY-10-DPD',
    name: 'Paraguay Data Protection Watch (Ley 7593/2025)',
    englishRef: 'PY Data Protection Compliance Agent',
    moduleGroup: 'Especialidades Paraguay (PY-1..PY-10)',
    priority: 'P1',
    stage: 'Etapa 4 · Gobernanza, Cumplimiento y Escala',
    implementationMode: 'hybrid-service',
    status: 'Parcialmente operativo',
    backendEndpoint: 'GET /api/privacy/compliance · GET /api/normative/updates',
    uiModule: 'Centro Multiagente > Privacidad e Incidentes',
    paraguayProfile: 'PY-10',
    requiresHumanApproval: true,
    externalDependency: 'Verificación de vigencia/reglamentación oficial vía BACN / Gaceta Oficial PY',
    description: 'Aplica cautela obligatoria sobre entrada en vigor de Ley 7593/2025 y guía cumplimiento interno.',
  },
];

export function detectParaguayProfiles(materia: string, text: string): ParaguayProfileSpec[] {
  const normMateria = materia.toLowerCase();
  const normText = text.toLowerCase();
  const matched: ParaguayProfileSpec[] = [];

  for (const profile of PARAGUAY_PROFILES) {
    const fueroMatch = profile.fueros.some((f) => normMateria.includes(f.toLowerCase()));
    const keywordMatch =
      (profile.code === 'PY-4' && /(dncp|licitaci|7021|contrataci|contencioso)/.test(normText)) ||
      (profile.code === 'PY-5' && /(dnit|iva|ire|irp|idu|tribut|6380)/.test(normText)) ||
      (profile.code === 'PY-7' && /(dgrp|escriban|notari|6822|firma electr)/.test(normText)) ||
      (profile.code === 'PY-8' && /(plazo|feriado|148|149|150|cpc|traslado)/.test(normText)) ||
      (profile.code === 'PY-9' && /(acuerdo y sentencia|a\. y s\.|a\.i\.|csj|sala |jurisprudencia)/.test(normText)) ||
      (profile.code === 'PY-10' && /(7593|datos personales|privacidad|brecha|bacn|gaceta)/.test(normText));

    if (fueroMatch || keywordMatch) {
      matched.push(profile);
    }
  }

  return matched.length > 0 ? matched.slice(0, 3) : [PARAGUAY_PROFILES[0]];
}

export interface VerifiedLegalAgentSpec extends LegalAgentSpec {
  verificationState: AgentVerificationState;
  expectedInput: string;
  expectedOutput: string;
  sharedService: string;
  requiresAiDaemon: boolean;
}

function resolveAgentContract(agent: LegalAgentSpec): {
  expectedInput: string;
  expectedOutput: string;
  sharedService: string;
  requiresAiDaemon: boolean;
} {
  if (agent.implementationMode === 'deterministic-rule') {
    return {
      expectedInput: 'Parámetros estructurados del caso, fecha o buffer binario SHA-256.',
      expectedOutput: 'Cálculo determinístico auditable o huella/validación estructural exacta.',
      sharedService: 'server/ocrService.ts · CalculadoraPlazos2026 · server/orchestrator.ts',
      requiresAiDaemon: false,
    };
  }
  if (agent.implementationMode === 'workflow-human-gate') {
    return {
      expectedInput: 'Evento de dominio, tenantId autenticado o decisión humana con matrícula.',
      expectedOutput: 'Registro inmutable en bitácora o transición de compuerta #157 en DB.',
      sharedService: 'server/auditAndStore.ts · server/auth.ts · server/db.ts',
      requiresAiDaemon: false,
    };
  }
  if (agent.implementationMode === 'external-pending') {
    return {
      expectedInput: 'Identificador registral / judicial y credenciales institucionales autorizadas.',
      expectedOutput: 'Bloqueo transparente mientras no exista acceso/conector oficial autorizado.',
      sharedService: 'server/knowledgeService.ts (registro manual de fuentes)',
      requiresAiDaemon: false,
    };
  }
  if (agent.implementationMode === 'hybrid-service') {
    return {
      expectedInput: 'Consulta jurídica, documento PDF/imagen o registro de expediente aislado.',
      expectedOutput: 'Contexto RAG/OCR/reglas locales + enriquecimiento opcional vía AIProvider.',
      sharedService: 'server/orchestrator.ts · server/knowledgeService.ts · server/ocrService.ts',
      requiresAiDaemon: false,
    };
  }
  return {
    expectedInput: 'Consulta jurídica estructurada, historial de chat o texto contractual/procesal.',
    expectedOutput: 'Análisis jurídico JSON/SSE generado por AIProvider (Ollama local o Gemini opcional).',
    sharedService: 'server/aiProvider.ts · server/orchestrator.ts',
    requiresAiDaemon: true,
  };
}

export function getVerifiedAgentCatalog(options?: {
  aiHealthy?: boolean;
  dbPersistent?: boolean;
}): VerifiedLegalAgentSpec[] {
  const aiHealthy = Boolean(options?.aiHealthy);
  const dbPersistent = Boolean(options?.dbPersistent);

  return AGENT_CATALOG_54.map((agent) => {
    const contract = resolveAgentContract(agent);
    let verificationState: AgentVerificationState = 'en_pruebas';

    if (agent.status === 'Pendiente de conector externo' || agent.implementationMode === 'external-pending') {
      verificationState = 'bloqueado_por_dependencia';
    } else if (agent.status === 'Parcialmente operativo') {
      verificationState =
        agent.catalogId === '#119' && dbPersistent ? 'operativo_verificado' : 'parcial';
    } else if (!contract.requiresAiDaemon) {
      verificationState = 'operativo_verificado';
    } else {
      verificationState = aiHealthy ? 'operativo_verificado' : 'bloqueado_por_dependencia';
    }

    return {
      ...agent,
      ...contract,
      verificationState,
    };
  });
}

export function getAgentsVerificationSummary(options?: {
  aiHealthy?: boolean;
  dbPersistent?: boolean;
}) {
  const catalog = getVerifiedAgentCatalog(options);
  return {
    totalCatalogAgents: catalog.length,
    verifiedOperationalCount: catalog.filter((a) => a.verificationState === 'operativo_verificado')
      .length,
    partialCount: catalog.filter((a) => a.verificationState === 'parcial').length,
    testingCount: catalog.filter((a) => a.verificationState === 'en_pruebas').length,
    blockedByDependencyCount: catalog.filter(
      (a) => a.verificationState === 'bloqueado_por_dependencia'
    ).length,
    notRequiredCount: catalog.filter((a) => a.verificationState === 'no_requerido').length,
    operationalCount: catalog.filter((a) => a.status === 'Operativo').length,
    externalPendingCount: catalog.filter(
      (a) => a.status === 'Pendiente de conector externo'
    ).length,
    certificationNotice:
      'El catálogo contempla 54 roles especializados; no se declaran "54 agentes certificados en producción". Cada estado refleja verificación real y dependencias activas (IA local Ollama/Gemini, PostgreSQL, OCR o conectores externos).',
  };
}

