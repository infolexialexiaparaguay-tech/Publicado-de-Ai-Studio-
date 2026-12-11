/**
 * Configuración central de navegación interna e integraciones técnicas de LEXIAPARAGUAY.
 *
 * Toda la experiencia jurídica funciona integrada dentro de la misma aplicación.
 * No se realizan redirecciones externas hacia aplicaciones separadas para usar
 * herramientas jurídicas internas.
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
  | 'modulos'
  | 'audit';

export interface IntegrationConfig {
  API_URL: string;
  ENDPOINTS: {
    chat: string;
    chatStream: string;
    panel: string;
    health: string;
    state: string;
    analyzeDocument: string;
    draftDocument: string;
    leadWebhook: string;
  };
  SUPABASE_CLIENT_URL: string;
  SUPABASE_CLIENT_ANON_KEY: string;
  EXTERNAL_REFERENCE_PORTAL: string;
  SUPABASE_COMPATIBLE: boolean;
  FIREBASE_COMPATIBLE: boolean;
}

export const INTEGRATION_CONFIG: IntegrationConfig = {
  API_URL: (import.meta.env.VITE_API_URL as string | undefined)?.trim() || '',
  ENDPOINTS: {
    chat: '/api/chat',
    chatStream: '/api/chat/stream',
    panel: '/api/panel',
    health: '/api/health',
    state: '/api/state',
    analyzeDocument: '/api/analyze-document',
    draftDocument: '/api/draft-document',
    leadWebhook: '/api/lead-webhook',
  },
  SUPABASE_CLIENT_URL: (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '',
  SUPABASE_CLIENT_ANON_KEY:
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '',
  EXTERNAL_REFERENCE_PORTAL: 'https://www.bacn.gov.py/leyes-paraguayas',
  SUPABASE_COMPATIBLE: true,
  FIREBASE_COMPATIBLE: true,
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
