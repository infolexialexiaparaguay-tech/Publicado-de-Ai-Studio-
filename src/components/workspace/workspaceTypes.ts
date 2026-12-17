import type { LegalCitation } from '../../data/legalData';

export interface RagTraceInfo {
  groundingMode: 'hybrid-local-lexical' | 'pgvector+local' | 'fastapi+local';
  retrievedCount: number;
  retrievedRefs: Array<{
    ley: string;
    numero: string;
    titulo: string;
    url: string;
    sourceType: string;
  }>;
  externalConnectorsPending: string[];
}

export interface OrchestrationPlanInfo {
  intent: string;
  intentLabel: string;
  materia: string;
  mode: string;
  riskLevel: 'bajo' | 'medio' | 'alto';
  humanReviewRecommended: boolean;
  pyProfiles: Array<{
    code: string;
    title: string;
    cautionNote: string;
  }>;
  selectedAgents: Array<{ catalogId: string; name: string; role: string }>;
  privateChunksUsed: number;
}

export interface VerificationReportInfo {
  citationsDetected: string[];
  verifiedInRetrievedContext: string[];
  requiresOfficialVerification: string[];
  privateDocRefsUsed: string[];
  hallucinationRisk: 'bajo' | 'medio' | 'alto';
  qualityChecks: {
    officialSourceReferenced: boolean;
    epistemicDistinctionPresent: boolean;
    noInventedRulingFlag: boolean;
    professionalCautionIncluded: boolean;
  };
  epistemicSummary: {
    fuentesOficiales: string[];
    documentosPrivados: string[];
    notaIntegridad: string;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  citation?: Partial<LegalCitation>;
  materia?: string;
  modelUsed?: string;
  ragTrace?: RagTraceInfo;
  orchestrationPlan?: OrchestrationPlanInfo;
  verificationReport?: VerificationReportInfo;
  timingMs?: number;
  complexityLevel?: 'estándar' | 'compleja' | 'alta_complejidad';
  interrupted?: boolean;
  isError?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  materia: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ClientRecord {
  id: string;
  nombre: string;
  documento: string;
  telefono: string;
  email: string;
  tipo: 'Persona Física' | 'Persona Jurídica';
}

export interface CaseRecord {
  id: string;
  expediente: string;
  caratula: string;
  juzgado: string;
  fuero: string;
  estado: 'En trámite' | 'Plazo pendiente' | 'Audiencia fijada' | 'Con sentencia' | 'Archivado';
  clienteId?: string;
  diasRestantes?: number;
  notasMemoria: string;
}

export interface StudyTask {
  id: string;
  titulo: string;
  responsable: string;
  expedienteRef: string;
  vencimiento: string;
  completada: boolean;
}

export interface StoredDocumentRecord {
  id: string;
  nombre: string;
  tipo: string;
  expedienteRef: string;
  fechaCarga: string;
  sha256?: string;
  contenido: string;
  esDemostrativo?: boolean;
}

export interface AutomationRule {
  id: string;
  nombre: string;
  descripcion: string;
  activa: boolean;
  alcance: string;
}

export interface PanelIntegrationEntry {
  configured: boolean;
  required?: boolean;
  status: string;
  envVars: string[];
}

export interface PanelModelProfileEntry {
  model: string;
  temperature: number | string;
  thinkingLevel: string;
}

export interface PanelStatusResponse {
  platform: string;
  backendMode?: string;
  persistenceMode?: string;
  databasePersistent?: boolean;
  pgvectorAvailable?: boolean;
  streamingEnabled?: boolean;
  rateLimitActive?: boolean;
  authMode?: string;
  productionReadiness?: {
    readyForPublicSaas: boolean;
    summary: string;
  };
  aiProviders?: {
    activeProvider: string;
    activeStatus: {
      status: string;
      provider: string;
      configuredModel: string;
      detail: string;
      availableModels?: string[];
      missingModels?: string[];
    };
    ollama?: {
      status: string;
      baseUrl?: string;
      configuredModel: string;
      detail: string;
    };
    gemini?: {
      status: string;
      configuredModel: string;
      detail: string;
    };
    queueDepth?: number;
    maxConcurrency?: number;
  };
  ocrCapabilities?: {
    pdfNativeParser?: string;
    tesseractCliInstalled?: boolean;
    pdftoppmInstalled?: boolean;
    tesseractJsBundled?: boolean;
    offlineSpaTrainedDataPresent?: boolean;
    ocrLangs?: string;
    storageDir?: string;
  };
  timestamp: string;
  modelProfiles?: Record<string, PanelModelProfileEntry>;
  integrations: Record<string, PanelIntegrationEntry>;
}

export const INITIAL_CLIENTES: ClientRecord[] = [
  {
    id: 'cli-1',
    nombre: 'María González (Ejemplo demostrativo)',
    documento: '[COMPLETAR: CI]',
    telefono: '[COMPLETAR: Teléfono]',
    email: '[COMPLETAR: Email]',
    tipo: 'Persona Física',
  },
  {
    id: 'cli-2',
    nombre: 'Estudio Asociado / Consulta Corporativa (Ejemplo)',
    documento: '[COMPLETAR: RUC]',
    telefono: '[COMPLETAR: Teléfono]',
    email: '[COMPLETAR: Email]',
    tipo: 'Persona Jurídica',
  },
];

export const INITIAL_EXPEDIENTES: CaseRecord[] = [
  {
    id: 'exp-1',
    expediente: 'EXP-DEMO-1184',
    caratula: 'Demanda ordinaria s/ Cumplimiento de Contrato (Ejemplo)',
    juzgado: 'Juzgado Civil y Comercial 1er Turno - Capital',
    fuero: 'Civil',
    estado: 'Plazo pendiente',
    clienteId: 'cli-2',
    diasRestantes: 2,
    notasMemoria: 'Caso demostrativo: verificar traslado conforme Art. 215 CPC y documental adjunta.',
  },
  {
    id: 'exp-2',
    expediente: 'EXP-DEMO-1291',
    caratula: 'Cobro de Guaraníes por Despido Injustificado (Ejemplo)',
    juzgado: 'Juzgado Laboral 2do Turno - Capital',
    fuero: 'Laboral',
    estado: 'Audiencia fijada',
    clienteId: 'cli-1',
    diasRestantes: 5,
    notasMemoria: 'Caso demostrativo: audiencia de conciliación laboral y cálculo referencial Arts. 87, 91 y 243 CT.',
  },
  {
    id: 'exp-3',
    expediente: 'EXP-DEMO-0882',
    caratula: 'Asistencia Alimentaria y Relacionamiento (Ejemplo)',
    juzgado: 'Juzgado de la Niñez y Adolescencia - Luque',
    fuero: 'Niñez',
    estado: 'En trámite',
    clienteId: 'cli-1',
    diasRestantes: 9,
    notasMemoria: 'Caso demostrativo: actualización de planilla conforme Ley 1680/01 Art. 97.',
  },
];

export const INITIAL_TASKS: StudyTask[] = [
  {
    id: 'tsk-1',
    titulo: 'Revisar cédula de notificación y cargar fecha en Calculadora 2026',
    responsable: 'Abogado titular',
    expedienteRef: 'EXP-DEMO-1184',
    vencimiento: '2026-11-15',
    completada: false,
  },
  {
    id: 'tsk-2',
    titulo: 'Preparar liquidación referencial en Gs. para audiencia',
    responsable: 'Equipo Laboral',
    expedienteRef: 'EXP-DEMO-1291',
    vencimiento: '2026-11-20',
    completada: false,
  },
];

export const INITIAL_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'auto-1',
    nombre: 'Alerta de plazos críticos (< 48 hs)',
    descripcion: 'Resalta en el semáforo procesal cualquier vencimiento dentro de las próximas 48 horas hábiles.',
    activa: true,
    alcance: 'Local (Calculadora y Expedientes)',
  },
  {
    id: 'auto-2',
    nombre: 'Exclusión automática de feriados judiciales CSJ 2026',
    descripcion: 'Aplica los días inháiles y asuetos registrados en el calendario oficial paraguayo.',
    activa: true,
    alcance: 'Local (Art. 148-150 CPC)',
  },
  {
    id: 'auto-3',
    nombre: 'Despacho de webhook de consultas en tiempo real',
    descripcion: 'Envía solicitudes del formulario de contacto prioritario al endpoint /api/lead-webhook.',
    activa: true,
    alcance: 'Servidor local (/api/lead-webhook)',
  },
];

export const DEMO_CONTRACT_TEXT = `CONTRATO DE TRABAJO A PLAZO INDETERMINADO (TEXTO DEMOSTRATIVO)

Entre EMPRESA DEMOSTRATIVA S.A. (RUC a completar) y TRABAJADOR DEMOSTRATIVO (CI a completar) se conviene:
PRIMERA - OBJETO: Prestación de servicios administrativos en Asunción, Paraguay.
SEGUNDA - SALARIO: Se fija remuneración mensual sujeta a descuentos unilaterales por eventuales faltantes sin autorización escrita ni límite porcentual.
TERCERA - JORNADA: 48 horas semanales ordinarias.
CUARTA - RENUNCIA ANTICIPADA: El trabajador renuncia anticipadamente al preaviso y a cualquier indemnización por despido injustificado, obligándose a pagar Gs. 5.000.000 por capacitación si rescinde el vínculo.
QUINTA - CONFIDENCIALIDAD: Obligación de reserva sobre información comercial de la empresa.
SEXTA - VIGENCIA: Tiempo indeterminado desde su suscripción.`;
