/**
 * Configuración central de navegación interna e integraciones técnicas de LEXIAPARAGUAY.
 *
 * Toda la experiencia jurídica funciona integrada dentro de la misma aplicación.
 * La autenticación, sesiones HttpOnly y aislamiento multi-tenant residen exclusivamente
 * en el backend Express conectado a PostgreSQL.
 */

export type WorkspaceSectionId =
  | 'dashboard'
  | 'chat'
  | 'investigacion'
  | 'biblioteca'
  | 'documentos'
  | 'redactor'
  | 'expedientes'
  | 'herramientas'
  | 'automatizaciones'
  | 'agentes'
  | 'modulos'
  | 'configuracion'
  | 'audit';

export type AppEntryIntent =
  | 'lexia_ai'
  | 'account'
  | 'trial'
  | 'workspace'
  | 'biblioteca'
  | 'documentos'
  | 'redactor'
  | 'expedientes'
  | 'herramientas'
  | 'investigacion'
  | 'automatizaciones'
  | 'agentes'
  | 'modulos'
  | 'audit';

export interface IntegrationConfig {
  API_URL: string;
  ENDPOINTS: {
    authRegister: string;
    authLogin: string;
    authLogout: string;
    authMe: string;
    tenantsMe: string;
    tenantsMembers: string;
    chat: string;
    chatStream: string;
    panel: string;
    health: string;
    ready: string;
    state: string;
    analyzeDocument: string;
    draftDocument: string;
    leadWebhook: string;
    agentsGovernance: string;
    documentsIndexed: string;
    documentsJobs: string;
    documentsOcrExtract: string;
    documentsQa: string;
    documentsValidate: string;
    contractsAnalyze: string;
    casesAnalyze: string;
    intakeTriage: string;
    humanReview: string;
    auditTrail: string;
    normativeUpdates: string;
    normativeSources: string;
    normativeImport: string;
    privacyCompliance: string;
  };
  EXTERNAL_REFERENCE_PORTAL: string;
  POSTGRES_SELF_HOSTED: boolean;
  OLLAMA_FIRST_AI: boolean;
}

export const INTEGRATION_CONFIG: IntegrationConfig = {
  API_URL: (
    (import.meta as unknown as { env?: Record<string, string | undefined> })?.env?.VITE_API_URL || ''
  ).trim(),
  ENDPOINTS: {
    authRegister: '/api/auth/register',
    authLogin: '/api/auth/login',
    authLogout: '/api/auth/logout',
    authMe: '/api/auth/me',
    tenantsMe: '/api/tenants/me',
    tenantsMembers: '/api/tenants/members',
    chat: '/api/chat',
    chatStream: '/api/chat/stream',
    panel: '/api/panel',
    health: '/api/health',
    ready: '/api/ready',
    state: '/api/state',
    analyzeDocument: '/api/analyze-document',
    draftDocument: '/api/draft-document',
    leadWebhook: '/api/lead-webhook',
    agentsGovernance: '/api/agents/governance',
    documentsIndexed: '/api/documents/indexed',
    documentsJobs: '/api/documents/jobs',
    documentsOcrExtract: '/api/documents/ocr-extract',
    documentsQa: '/api/documents/qa',
    documentsValidate: '/api/documents/validate',
    contractsAnalyze: '/api/contracts/analyze',
    casesAnalyze: '/api/cases/analyze',
    intakeTriage: '/api/intake/triage',
    humanReview: '/api/human-review',
    auditTrail: '/api/audit-trail',
    normativeUpdates: '/api/normative/updates',
    normativeSources: '/api/normative/sources',
    normativeImport: '/api/normative/import',
    privacyCompliance: '/api/privacy/compliance',
  },
  EXTERNAL_REFERENCE_PORTAL: 'https://www.bacn.gov.py/leyes-paraguayas',
  POSTGRES_SELF_HOSTED: true,
  OLLAMA_FIRST_AI: true,
};

export function mapIntentToWorkspaceSection(intent: AppEntryIntent): WorkspaceSectionId {
  switch (intent) {
    case 'lexia_ai':
      return 'chat';
    case 'account':
      return 'configuracion';
    case 'trial':
    case 'workspace':
      return 'dashboard';
    case 'biblioteca':
      return 'biblioteca';
    case 'documentos':
      return 'documentos';
    case 'redactor':
      return 'redactor';
    case 'expedientes':
      return 'expedientes';
    case 'herramientas':
      return 'herramientas';
    case 'investigacion':
      return 'investigacion';
    case 'automatizaciones':
      return 'automatizaciones';
    case 'agentes':
      return 'agentes';
    case 'modulos':
      return 'modulos';
    case 'audit':
      return 'audit';
    default:
      return 'dashboard';
  }
}

export function buildApiEndpoint(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const rawBase = INTEGRATION_CONFIG.API_URL;
  if (!rawBase) {
    return normalizedPath;
  }
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return `${parsed.toString().replace(/\/+$/, '')}${normalizedPath}`;
    }
  } catch {
    return normalizedPath;
  }
  return normalizedPath;
}
