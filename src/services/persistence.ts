import { buildApiEndpoint, INTEGRATION_CONFIG } from '../config/integration';

export type PersistenceRecordKey =
  | 'expedientes'
  | 'clientes'
  | 'tasks'
  | 'documents'
  | 'automations'
  | 'conversations'
  | 'session'
  | 'theme';

export type PersistenceModeId =
  | 'localStorage-fallback'
  | 'supabase-client-rest'
  | 'supabase-server-proxy';

export interface PersistenceAdapter {
  readonly mode: PersistenceModeId;
  getSync<T>(localKey: string, fallback: T): T;
  getRemote<T>(recordKey: PersistenceRecordKey): Promise<T | null>;
  setRemote<T>(recordKey: PersistenceRecordKey, payload: T): Promise<boolean>;
  removeRemote(recordKey: PersistenceRecordKey): Promise<boolean>;
}

const LOCAL_KEY_MAP: Record<PersistenceRecordKey, string> = {
  expedientes: 'lexiaparaguay_expedientes_v1',
  clientes: 'lexiaparaguay_clientes_v1',
  tasks: 'lexiaparaguay_tasks_v1',
  documents: 'lexiaparaguay_docs_v1',
  automations: 'lexiaparaguay_automations_v1',
  conversations: 'lexiaparaguay_chat_conversations_v1',
  session: 'lexia_user_session',
  theme: 'lexiaparaguay_theme',
};

const WORKSPACE_SCOPE_STORAGE = 'lexiaparaguay_workspace_scope_v1';

export function getWorkspaceScope(): string {
  if (typeof window === 'undefined') return 'default';
  try {
    const raw = localStorage.getItem(WORKSPACE_SCOPE_STORAGE) || 'default';
    const clean = raw.replace(/[^a-zA-Z0-9._@-]/g, '').slice(0, 80);
    return clean.length >= 3 ? clean : 'default';
  } catch {
    return 'default';
  }
}

export function setWorkspaceScope(identifier: string | null | undefined): string {
  const clean = String(identifier || 'default')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._@-]/g, '')
    .slice(0, 80);
  const scope = clean.length >= 3 ? clean : 'default';
  try {
    localStorage.setItem(WORKSPACE_SCOPE_STORAGE, scope);
  } catch {}
  return scope;
}

export function getWorkspaceRequestHeaders(
  extra?: Record<string, string>
): Record<string, string> {
  return {
    'x-lexia-workspace-id': getWorkspaceScope(),
    ...(extra || {}),
  };
}

class LocalStorageAdapter implements PersistenceAdapter {
  readonly mode: PersistenceModeId = 'localStorage-fallback';

  getSync<T>(localKey: string, fallback: T): T {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = localStorage.getItem(localKey);
      if (raw === null) return fallback;
      // Soportar tanto cadenas planas ('light'/'dark') como JSON
      if (typeof fallback === 'string' && !raw.startsWith('"') && !raw.startsWith('{') && !raw.startsWith('[')) {
        return raw as unknown as T;
      }
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  async getRemote<T>(_recordKey: PersistenceRecordKey): Promise<T | null> {
    return null;
  }

  async setRemote<T>(_recordKey: PersistenceRecordKey, _payload: T): Promise<boolean> {
    return false;
  }

  async removeRemote(_recordKey: PersistenceRecordKey): Promise<boolean> {
    return false;
  }
}

class SupabaseDirectAdapter extends LocalStorageAdapter {
  override readonly mode: PersistenceModeId = 'supabase-client-rest';
  private readonly url: string;
  private readonly anonKey: string;

  constructor(url: string, anonKey: string) {
    super();
    this.url = url.replace(/\/+$/, '');
    this.anonKey = anonKey;
  }

  override async getRemote<T>(recordKey: PersistenceRecordKey): Promise<T | null> {
    try {
      const scope = getWorkspaceScope();
      const res = await fetch(
        `${this.url}/rest/v1/lexia_workspace_state?workspace_key=eq.${encodeURIComponent(scope)}&record_key=eq.${encodeURIComponent(recordKey)}&select=payload&limit=1`,
        {
          headers: {
            apikey: this.anonKey,
            Authorization: `Bearer ${this.anonKey}`,
          },
        }
      );
      if (!res.ok) return null;
      const rows = (await res.json()) as Array<{ payload?: T }>;
      return rows[0]?.payload ?? null;
    } catch {
      return null;
    }
  }

  override async setRemote<T>(recordKey: PersistenceRecordKey, payload: T): Promise<boolean> {
    try {
      const scope = getWorkspaceScope();
      const res = await fetch(
        `${this.url}/rest/v1/lexia_workspace_state?on_conflict=workspace_key,record_key`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: this.anonKey,
            Authorization: `Bearer ${this.anonKey}`,
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            workspace_key: scope,
            record_key: recordKey,
            payload,
            updated_at: new Date().toISOString(),
          }),
        }
      );
      return res.ok;
    } catch {
      return false;
    }
  }

  override async removeRemote(recordKey: PersistenceRecordKey): Promise<boolean> {
    try {
      const scope = getWorkspaceScope();
      const res = await fetch(
        `${this.url}/rest/v1/lexia_workspace_state?workspace_key=eq.${encodeURIComponent(scope)}&record_key=eq.${encodeURIComponent(recordKey)}`,
        {
          method: 'DELETE',
          headers: {
            apikey: this.anonKey,
            Authorization: `Bearer ${this.anonKey}`,
          },
        }
      );
      return res.ok;
    } catch {
      return false;
    }
  }
}

class ExpressProxyAdapter extends LocalStorageAdapter {
  override readonly mode: PersistenceModeId = 'supabase-server-proxy';

  override async getRemote<T>(recordKey: PersistenceRecordKey): Promise<T | null> {
    try {
      const scope = getWorkspaceScope();
      const res = await fetch(
        buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.state}/${recordKey}`),
        {
          headers: {
            'x-lexia-workspace-id': scope,
          },
        }
      );
      if (!res.ok) return null;
      const json = (await res.json()) as { configured?: boolean; data?: T | null };
      if (!json.configured || json.data === undefined || json.data === null) return null;
      return json.data;
    } catch {
      return null;
    }
  }

  override async setRemote<T>(recordKey: PersistenceRecordKey, payload: T): Promise<boolean> {
    try {
      const scope = getWorkspaceScope();
      const res = await fetch(
        buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.state}/${recordKey}`),
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-lexia-workspace-id': scope,
          },
          body: JSON.stringify({ payload }),
        }
      );
      if (!res.ok) return false;
      const json = (await res.json()) as { savedInCloud?: boolean };
      return Boolean(json.savedInCloud);
    } catch {
      return false;
    }
  }

  override async removeRemote(recordKey: PersistenceRecordKey): Promise<boolean> {
    try {
      const scope = getWorkspaceScope();
      const res = await fetch(
        buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.state}/${recordKey}`),
        {
          method: 'DELETE',
          headers: {
            'x-lexia-workspace-id': scope,
          },
        }
      );
      return res.ok;
    } catch {
      return false;
    }
  }
}

function createAdapter(): PersistenceAdapter {
  if (INTEGRATION_CONFIG.SUPABASE_CLIENT_URL && INTEGRATION_CONFIG.SUPABASE_CLIENT_ANON_KEY) {
    return new SupabaseDirectAdapter(
      INTEGRATION_CONFIG.SUPABASE_CLIENT_URL,
      INTEGRATION_CONFIG.SUPABASE_CLIENT_ANON_KEY
    );
  }
  return new ExpressProxyAdapter();
}

const activeAdapter = createAdapter();

export const persistenceService = {
  readSync<T>(recordKey: PersistenceRecordKey, fallback: T): T {
    return activeAdapter.getSync(LOCAL_KEY_MAP[recordKey], fallback);
  },

  write<T>(recordKey: PersistenceRecordKey, value: T): void {
    const localKey = LOCAL_KEY_MAP[recordKey];
    try {
      const serialized = typeof value === 'string' && recordKey === 'theme' ? value : JSON.stringify(value);
      localStorage.setItem(localKey, serialized);
    } catch {}
    void activeAdapter.setRemote(recordKey, value);
  },

  remove(recordKey: PersistenceRecordKey): void {
    const localKey = LOCAL_KEY_MAP[recordKey];
    try {
      localStorage.removeItem(localKey);
    } catch {}
    void activeAdapter.removeRemote(recordKey);
  },

  async hydrate<T>(recordKey: PersistenceRecordKey): Promise<T | null> {
    const remote = await activeAdapter.getRemote<T>(recordKey);
    if (remote !== null) {
      const localKey = LOCAL_KEY_MAP[recordKey];
      try {
        const serialized = typeof remote === 'string' && recordKey === 'theme' ? remote : JSON.stringify(remote);
        localStorage.setItem(localKey, serialized);
      } catch {}
    }
    return remote;
  },

  exportWorkspaceSnapshot(): Record<string, unknown> {
    const snapshot: Record<string, unknown> = {
      exportedAt: new Date().toISOString(),
      platform: 'LexIAParaguay',
      workspaceScope: getWorkspaceScope(),
      records: {},
    };
    const records: Record<string, unknown> = {};
    (Object.keys(LOCAL_KEY_MAP) as PersistenceRecordKey[]).forEach((k) => {
      try {
        const raw = localStorage.getItem(LOCAL_KEY_MAP[k]);
        if (raw !== null) {
          records[k] = k === 'theme' && !raw.startsWith('"') ? raw : JSON.parse(raw);
        }
      } catch {}
    });
    snapshot.records = records;
    return snapshot;
  },

  importWorkspaceSnapshot(rawJson: unknown): boolean {
    if (!rawJson || typeof rawJson !== 'object') return false;
    const records = (rawJson as { records?: Record<string, unknown> }).records;
    if (!records || typeof records !== 'object') return false;

    (Object.keys(LOCAL_KEY_MAP) as PersistenceRecordKey[]).forEach((k) => {
      if (k in records && records[k] !== undefined) {
        this.write(k, records[k]);
      }
    });
    return true;
  },
};

export const SUPABASE_WORKSPACE_SCHEMA_SQL = `-- Tabla opcional para sincronización de expedientes, sesión y documentos en Supabase
CREATE TABLE IF NOT EXISTS public.lexia_workspace_state (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_key TEXT NOT NULL,
  record_key TEXT NOT NULL,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (workspace_key, record_key)
);

ALTER TABLE public.lexia_workspace_state ENABLE ROW LEVEL SECURITY;

-- Nota: En producción, restringe las políticas RLS por auth.uid() o claim de organización.`;
