import { buildApiEndpoint, INTEGRATION_CONFIG } from '../config/integration';

export type PersistenceRecordKey =
  | 'expedientes'
  | 'clientes'
  | 'tasks'
  | 'documents'
  | 'automations'
  | 'conversations'
  | 'theme';

export type TenantRole = 'owner' | 'admin' | 'abogado' | 'asistente' | 'lectura';

export interface AuthSessionTenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  nombre: string;
  matricula: string;
  role: TenantRole;
}

export interface AuthMeResponse {
  authenticated: boolean;
  user?: AuthSessionUser;
  tenant?: AuthSessionTenant;
  csrfToken?: string;
  expiresAt?: string;
}

const THEME_STORAGE_KEY = 'lexiaparaguay_theme';
const LEGACY_LOCAL_SESSION_KEY = 'lexia_user_session';

// Token CSRF y tenant activo mantenidos estrictamente en memoria (nunca en localStorage)
let inMemoryCsrfToken: string | null = null;
let inMemoryTenant: AuthSessionTenant | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token && token.trim() ? token.trim() : null;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export function setWorkspaceTenant(tenant: AuthSessionTenant | null): void {
  inMemoryTenant = tenant;
}

export function getWorkspaceTenant(): AuthSessionTenant | null {
  return inMemoryTenant;
}

export function isSessionAuthenticated(): boolean {
  return Boolean(inMemoryTenant?.id && inMemoryCsrfToken);
}

export function getWorkspaceScope(): string {
  return inMemoryTenant?.id || 'publico-sin-sesion';
}

export function getWorkspaceRequestHeaders(
  extra?: Record<string, string>
): Record<string, string> {
  return {
    ...(inMemoryCsrfToken ? { 'x-lexia-csrf': inMemoryCsrfToken } : {}),
    ...(extra || {}),
  };
}

function applyAuthResponse(payload: AuthMeResponse | null): void {
  if (payload?.authenticated && payload.tenant && payload.csrfToken) {
    setCsrfToken(payload.csrfToken);
    setWorkspaceTenant(payload.tenant);
  } else {
    setCsrfToken(null);
    setWorkspaceTenant(null);
  }
}

export const authService = {
  async me(): Promise<AuthMeResponse> {
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.authMe), {
        method: 'GET',
        credentials: 'include',
      });
      if (!res.ok) {
        applyAuthResponse(null);
        return { authenticated: false };
      }
      const data = (await res.json()) as AuthMeResponse;
      applyAuthResponse(data);
      return data;
    } catch {
      applyAuthResponse(null);
      return { authenticated: false };
    }
  },

  async login(input: { email: string; password: string }): Promise<AuthMeResponse> {
    const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.authLogin), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json().catch(() => ({}))) as AuthMeResponse & { error?: string };
    if (!res.ok || !data.authenticated) {
      throw new Error(data.error || `No se pudo iniciar sesión (HTTP ${res.status}).`);
    }
    applyAuthResponse(data);
    return data;
  },

  async register(input: {
    email: string;
    password: string;
    fullName: string;
    organizationName: string;
    matricula?: string;
  }): Promise<AuthMeResponse> {
    const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.authRegister), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json().catch(() => ({}))) as AuthMeResponse & { error?: string };
    if (!res.ok || !data.authenticated) {
      throw new Error(data.error || `No se pudo completar el registro (HTTP ${res.status}).`);
    }
    applyAuthResponse(data);
    return data;
  },

  async logout(): Promise<void> {
    try {
      await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.authLogout), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(),
      });
    } catch {
      // Limpia estado local igualmente
    } finally {
      applyAuthResponse(null);
      try {
        localStorage.removeItem(LEGACY_LOCAL_SESSION_KEY);
      } catch {}
    }
  },
};

export const persistenceService = {
  readSync<T>(recordKey: PersistenceRecordKey, fallback: T): T {
    if (typeof window === 'undefined' || recordKey !== 'theme') return fallback;
    try {
      const raw = localStorage.getItem(THEME_STORAGE_KEY);
      if (raw === 'dark' || raw === 'light') return raw as unknown as T;
      if (raw && raw.startsWith('"')) {
        const parsed = JSON.parse(raw);
        if (parsed === 'dark' || parsed === 'light') return parsed as unknown as T;
      }
      return fallback;
    } catch {
      return fallback;
    }
  },

  async write<T>(recordKey: PersistenceRecordKey, value: T): Promise<boolean> {
    if (recordKey === 'theme' && typeof window !== 'undefined') {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, String(value));
      } catch {}
    }
    if (!isSessionAuthenticated()) {
      return false;
    }
    try {
      const res = await fetch(buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.state}/${recordKey}`), {
        method: 'PUT',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ payload: value }),
      });
      if (!res.ok) return false;
      const json = (await res.json()) as { savedInCloud?: boolean };
      return Boolean(json.savedInCloud);
    } catch {
      return false;
    }
  },

  async remove(recordKey: PersistenceRecordKey): Promise<boolean> {
    if (!isSessionAuthenticated()) {
      return false;
    }
    try {
      const res = await fetch(buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.state}/${recordKey}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(),
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async hydrate<T>(recordKey: PersistenceRecordKey): Promise<T | null> {
    if (!isSessionAuthenticated()) {
      return null;
    }
    try {
      const res = await fetch(buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.state}/${recordKey}`), {
        method: 'GET',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { configured?: boolean; data?: T | null };
      if (!json.configured || json.data === undefined || json.data === null) return null;
      if (recordKey === 'theme' && (json.data === 'dark' || json.data === 'light')) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, String(json.data));
        } catch {}
      }
      return json.data;
    } catch {
      return null;
    }
  },

  exportWorkspaceSnapshot(records: Partial<Record<PersistenceRecordKey, unknown>>): Record<string, unknown> {
    return {
      exportedAt: new Date().toISOString(),
      platform: 'LexIAParaguay',
      workspaceScope: getWorkspaceScope(),
      tenantName: inMemoryTenant?.name || 'Sin sesión autenticada',
      records,
    };
  },

  async importWorkspaceSnapshot(rawJson: unknown): Promise<boolean> {
    if (!rawJson || typeof rawJson !== 'object') return false;
    const records = (rawJson as { records?: Record<string, unknown> }).records;
    if (!records || typeof records !== 'object') return false;
    if (!isSessionAuthenticated()) return false;

    const allowed: PersistenceRecordKey[] = [
      'expedientes',
      'clientes',
      'tasks',
      'documents',
      'automations',
      'conversations',
      'theme',
    ];
    let wroteAny = false;
    for (const key of allowed) {
      if (key in records && records[key] !== undefined) {
        const ok = await this.write(key, records[key]);
        if (ok) wroteAny = true;
      }
    }
    return wroteAny;
  },
};

export const POSTGRES_SELF_HOSTED_SCHEMA_SUMMARY = `-- Esquema PostgreSQL Multi-Tenant con RLS (migrations/001 a 003)
-- Tablas principales:
--   tenants, users, tenant_memberships, sessions, auth_attempts
--   workspace_state (tenant_id, record_key, payload JSONB)
--   private_documents, document_pages, document_chunks (embedding JSONB / pgvector opcional)
--   ingestion_jobs, human_reviews, audit_trail, privacy_incidents, normative_sources
-- Políticas RLS:
--   ENABLE ROW LEVEL SECURITY + tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
-- Comandos: npm run migrate | npm run create-admin`;
