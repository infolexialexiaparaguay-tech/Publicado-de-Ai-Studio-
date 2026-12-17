import crypto from 'crypto';
import { Pool, type PoolClient } from 'pg';

export type TenantRole = 'owner' | 'admin' | 'abogado' | 'asistente' | 'lectura';

export interface DbUser {
  id: string;
  email: string;
  fullName: string;
  matricula: string;
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DbTenant {
  id: string;
  name: string;
  slug: string;
  plan: string;
  createdAt: string;
}

export interface DbMembership {
  id: string;
  userId: string;
  tenantId: string;
  role: TenantRole;
  createdAt: string;
}

export interface DbSession {
  id: string;
  tokenHash: string;
  userId: string;
  tenantId: string;
  csrfToken: string;
  ipAddress?: string;
  userAgent?: string;
  expiresAt: string;
  revokedAt?: string | null;
  createdAt: string;
}

export interface DbAuthRateLimit {
  scopeKey: string;
  attemptCount: number;
  windowStartedAt: string;
  lockedUntil: string | null;
}

export interface DbPrivateDocument {
  docId: string;
  tenantId: string;
  docName: string;
  docType: string;
  expedienteRef: string;
  mimeType: string;
  byteSize: number;
  storageKey?: string | null;
  sha256?: string | null;
  summary?: string | null;
  ocrMethod: 'pdf_native' | 'tesseract_ocr' | 'plain_text';
  ocrConfidence?: number | null;
  pageCount: number;
  chunkCount: number;
  charCount: number;
  indexedAt: string;
}

export interface DbDocumentPage {
  id: string;
  tenantId: string;
  documentId: string;
  pageNumber: number;
  extractionMethod: 'pdf_native' | 'tesseract_ocr' | 'plain_text';
  confidence?: number | null;
  textContent: string;
}

export interface DbDocumentChunk {
  chunkId: string;
  tenantId: string;
  docId: string;
  docName: string;
  docType: string;
  expedienteRef: string;
  pageEstimate: number;
  chunkIndex: number;
  text: string;
  sha256?: string | null;
  embedding?: number[] | null;
  indexedAt: string;
}

export interface DbIngestionJob {
  id: string;
  tenantId: string;
  documentId?: string | null;
  fileName: string;
  status: 'recibido' | 'en_cola' | 'procesando' | 'completado' | 'fallido';
  ocrMethod?: string | null;
  pagesProcessed: number;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DbAuditTrailEntry {
  id: string;
  timestamp: string;
  workspaceId: string;
  actor: string;
  action: string;
  category:
    | 'consulta_ia'
    | 'ocr_documento'
    | 'analisis_contrato'
    | 'analisis_caso'
    | 'validacion'
    | 'revision_humana'
    | 'triage'
    | 'privacidad'
    | 'autenticacion';
  materia: string;
  agentsInvoked: string[];
  expedienteRef?: string;
  sourcesUsed: string[];
  verificationStatus:
    | 'verificado'
    | 'con_advertencias'
    | 'pendiente_revision'
    | 'aprobado_humano'
    | 'rechazado_humano';
  summary: string;
}

export interface DbHumanReviewItem {
  id: string;
  createdAt: string;
  updatedAt: string;
  workspaceId: string;
  title: string;
  docType: string;
  materia: string;
  expedienteRef?: string;
  sourceAgent: string;
  riskLevel: 'medio' | 'alto';
  contentPreview: string;
  validationWarnings: string[];
  status: 'pending_review' | 'approved' | 'changes_requested' | 'rejected';
  reviewerUserId?: string;
  reviewerName?: string;
  reviewerMatricula?: string;
  decisionNotes?: string;
}

export interface DbBreachIncident {
  id: string;
  reportedAt: string;
  workspaceId: string;
  title: string;
  severity: 'baja' | 'media' | 'alta' | 'critica';
  affectedScope: string;
  containmentActions: string;
  requiresAuthorityAssessment: boolean;
  status: 'registrado' | 'contenido' | 'cerrado';
}

export interface DbAiExecution {
  id: string;
  tenantId: string | null;
  provider: string;
  model: string;
  endpoint: string;
  durationMs: number;
  status: 'ok' | 'error';
  errorCode?: string | null;
  createdAt: string;
}

export interface DbNormativeSource {
  id: string;
  sourceName: string;
  url: string;
  jurisdiction: string;
  docType: string;
  publishedAt?: string | null;
  consultedAt: string;
  version: string;
  sha256?: string | null;
  verificationStatus: 'incorporada_curada' | 'importada_oficial' | 'pendiente_verificacion';
  summary: string;
  createdAt: string;
}

export interface DbNormativeArticle {
  id: string;
  sourceId: string;
  ley: string;
  numero: string;
  titulo: string;
  estado: string;
  contenido: string;
  url: string;
  embedding?: number[] | null;
  createdAt: string;
}

export interface DbHealthInfo {
  ok: boolean;
  mode: 'postgresql' | 'dev-memory-non-persistent' | 'unconfigured';
  persistent: boolean;
  pgvectorAvailable: boolean;
  latencyMs?: number;
  warning?: string;
  error?: string;
}

export function isDevMemoryFallbackAllowed(): boolean {
  if (process.env.DATABASE_URL?.trim()) return false;
  if (process.env.ALLOW_INSECURE_DEV_STORE === 'true') return true;
  return process.env.NODE_ENV !== 'production';
}

export function getPersistenceBackendMode(): DbHealthInfo['mode'] {
  if (process.env.DATABASE_URL?.trim()) return 'postgresql';
  if (isDevMemoryFallbackAllowed()) return 'dev-memory-non-persistent';
  return 'unconfigured';
}

// --- In-memory dev/test storage (strictly isolated per tenantId, non-persistent) ---
interface MemoryStoreData {
  tenants: Map<string, DbTenant>;
  users: Map<string, DbUser>;
  usersByEmail: Map<string, string>;
  memberships: DbMembership[];
  sessions: Map<string, DbSession>;
  sessionsByTokenHash: Map<string, string>;
  authRateLimits: Map<string, DbAuthRateLimit>;
  workspaceRecords: Map<string, { payload: unknown; updatedAt: string }>;
  privateDocuments: Map<string, DbPrivateDocument>;
  documentPages: DbDocumentPage[];
  documentChunks: DbDocumentChunk[];
  ingestionJobs: Map<string, DbIngestionJob>;
  auditTrail: DbAuditTrailEntry[];
  humanReviews: Map<string, DbHumanReviewItem>;
  breachIncidents: DbBreachIncident[];
  aiExecutions: DbAiExecution[];
  normativeSources: Map<string, DbNormativeSource>;
  normativeArticles: DbNormativeArticle[];
}

function createEmptyMemoryStore(): MemoryStoreData {
  return {
    tenants: new Map(),
    users: new Map(),
    usersByEmail: new Map(),
    memberships: [],
    sessions: new Map(),
    sessionsByTokenHash: new Map(),
    authRateLimits: new Map(),
    workspaceRecords: new Map(),
    privateDocuments: new Map(),
    documentPages: [],
    documentChunks: [],
    ingestionJobs: new Map(),
    auditTrail: [],
    humanReviews: new Map(),
    breachIncidents: [],
    aiExecutions: [],
    normativeSources: new Map(),
    normativeArticles: [],
  };
}

let mem: MemoryStoreData = createEmptyMemoryStore();
let poolInstance: Pool | null = null;

function getPgPool(): Pool | null {
  const connStr = process.env.DATABASE_URL?.trim();
  if (!connStr) return null;
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: connStr,
      max: Number(process.env.PG_POOL_MAX) || 15,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    });
  }
  return poolInstance;
}

async function withTenantClient<T>(
  tenantId: string,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const pool = getPgPool();
  if (!pool) {
    throw new Error('DATABASE_URL no configurada.');
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantId]);
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

function assertStoreAvailable(): 'pg' | 'mem' {
  const pool = getPgPool();
  if (pool) return 'pg';
  if (isDevMemoryFallbackAllowed()) return 'mem';
  throw new Error('DATABASE_NOT_CONFIGURED: PostgreSQL (DATABASE_URL) no está configurada en producción.');
}

export const db = {
  resetMemoryStoreForTests(): void {
    mem = createEmptyMemoryStore();
  },

  async checkHealth(): Promise<DbHealthInfo> {
    const mode = getPersistenceBackendMode();
    if (mode === 'postgresql') {
      const pool = getPgPool()!;
      const t0 = Date.now();
      try {
        await pool.query('SELECT 1');
        let pgvectorAvailable = false;
        try {
          const ext = await pool.query<{ exists: boolean }>(
            "SELECT EXISTS(SELECT 1 FROM pg_extension WHERE extname = 'vector') AS exists"
          );
          pgvectorAvailable = Boolean(ext.rows[0]?.exists);
        } catch {
          pgvectorAvailable = false;
        }
        return {
          ok: true,
          mode: 'postgresql',
          persistent: true,
          pgvectorAvailable,
          latencyMs: Date.now() - t0,
        };
      } catch (err) {
        return {
          ok: false,
          mode: 'postgresql',
          persistent: true,
          pgvectorAvailable: false,
          latencyMs: Date.now() - t0,
          error: err instanceof Error ? err.message : 'Error conectando a PostgreSQL.',
        };
      }
    }

    if (mode === 'dev-memory-non-persistent') {
      return {
        ok: true,
        mode: 'dev-memory-non-persistent',
        persistent: false,
        pgvectorAvailable: false,
        warning:
          'Almacenamiento temporal en memoria para desarrollo/pruebas sin PostgreSQL. Los datos se pierden al reiniciar.',
      };
    }

    return {
      ok: false,
      mode: 'unconfigured',
      persistent: false,
      pgvectorAvailable: false,
      error: 'DATABASE_URL no configurada en entorno de producción.',
    };
  },

  // --- Auth: Users, Tenants, Memberships, Sessions ---
  async findUserByEmail(email: string): Promise<DbUser | null> {
    const normalized = email.trim().toLowerCase();
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const id = mem.usersByEmail.get(normalized);
      return id ? mem.users.get(id) || null : null;
    }
    const pool = getPgPool()!;
    const res = await pool.query(
      'SELECT id, email, full_name, matricula, password_hash, is_active, created_at, updated_at FROM users WHERE email = $1 LIMIT 1',
      [normalized]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      matricula: row.matricula,
      passwordHash: row.password_hash,
      isActive: row.is_active,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  },

  async findUserById(userId: string): Promise<DbUser | null> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return mem.users.get(userId) || null;
    }
    const pool = getPgPool()!;
    const res = await pool.query(
      'SELECT id, email, full_name, matricula, password_hash, is_active, created_at, updated_at FROM users WHERE id = $1 LIMIT 1',
      [userId]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      fullName: row.full_name,
      matricula: row.matricula,
      passwordHash: row.password_hash,
      isActive: row.is_active,
      createdAt: new Date(row.created_at).toISOString(),
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  },

  async createUserWithTenant(params: {
    email: string;
    fullName: string;
    matricula?: string;
    passwordHash: string;
    organizationName: string;
    role?: TenantRole;
  }): Promise<{ user: DbUser; tenant: DbTenant; membership: DbMembership }> {
    const now = new Date().toISOString();
    const normalizedEmail = params.email.trim().toLowerCase();
    const userId = crypto.randomUUID();
    const tenantId = crypto.randomUUID();
    const membershipId = crypto.randomUUID();
    const baseSlug = params.organizationName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40) || 'estudio';
    const slug = `${baseSlug}-${tenantId.slice(0, 8)}`;

    const user: DbUser = {
      id: userId,
      email: normalizedEmail,
      fullName: params.fullName.trim(),
      matricula: (params.matricula || '').trim(),
      passwordHash: params.passwordHash,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const tenant: DbTenant = {
      id: tenantId,
      name: params.organizationName.trim(),
      slug,
      plan: 'free_selfhost',
      createdAt: now,
    };
    const membership: DbMembership = {
      id: membershipId,
      userId,
      tenantId,
      role: params.role || 'owner',
      createdAt: now,
    };

    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      if (mem.usersByEmail.has(normalizedEmail)) {
        throw new Error('EMAIL_ALREADY_EXISTS');
      }
      mem.users.set(userId, user);
      mem.usersByEmail.set(normalizedEmail, userId);
      mem.tenants.set(tenantId, tenant);
      mem.memberships.push(membership);
      return { user, tenant, membership };
    }

    const pool = getPgPool()!;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'INSERT INTO users (id, email, full_name, matricula, password_hash, is_active, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [user.id, user.email, user.fullName, user.matricula, user.passwordHash, true, now, now]
      );
      await client.query(
        'INSERT INTO tenants (id, name, slug, plan, created_at) VALUES ($1, $2, $3, $4, $5)',
        [tenant.id, tenant.name, tenant.slug, tenant.plan, now]
      );
      await client.query(
        'INSERT INTO memberships (id, user_id, tenant_id, role, created_at) VALUES ($1, $2, $3, $4, $5)',
        [membership.id, user.id, tenant.id, membership.role, now]
      );
      await client.query('COMMIT');
      return { user, tenant, membership };
    } catch (err: unknown) {
      await client.query('ROLLBACK').catch(() => {});
      if (typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505') {
        throw new Error('EMAIL_ALREADY_EXISTS');
      }
      throw err;
    } finally {
      client.release();
    }
  },

  async createUserInExistingTenant(params: {
    email: string;
    fullName: string;
    matricula?: string;
    passwordHash: string;
    tenantId: string;
    role: TenantRole;
  }): Promise<{ user: DbUser; membership: DbMembership }> {
    const now = new Date().toISOString();
    const normalizedEmail = params.email.trim().toLowerCase();
    const userId = crypto.randomUUID();
    const membershipId = crypto.randomUUID();
    const user: DbUser = {
      id: userId,
      email: normalizedEmail,
      fullName: params.fullName.trim(),
      matricula: (params.matricula || '').trim(),
      passwordHash: params.passwordHash,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const membership: DbMembership = {
      id: membershipId,
      userId,
      tenantId: params.tenantId,
      role: params.role,
      createdAt: now,
    };

    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      if (mem.usersByEmail.has(normalizedEmail)) throw new Error('EMAIL_ALREADY_EXISTS');
      if (!mem.tenants.has(params.tenantId)) throw new Error('TENANT_NOT_FOUND');
      mem.users.set(userId, user);
      mem.usersByEmail.set(normalizedEmail, userId);
      mem.memberships.push(membership);
      return { user, membership };
    }

    const pool = getPgPool()!;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        'INSERT INTO users (id, email, full_name, matricula, password_hash, is_active, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [user.id, user.email, user.fullName, user.matricula, user.passwordHash, true, now, now]
      );
      await client.query(
        'INSERT INTO memberships (id, user_id, tenant_id, role, created_at) VALUES ($1, $2, $3, $4, $5)',
        [membership.id, user.id, params.tenantId, membership.role, now]
      );
      await client.query('COMMIT');
      return { user, membership };
    } catch (err: unknown) {
      await client.query('ROLLBACK').catch(() => {});
      if (typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505') {
        throw new Error('EMAIL_ALREADY_EXISTS');
      }
      throw err;
    } finally {
      client.release();
    }
  },

  async getPrimaryMembershipForUser(
    userId: string
  ): Promise<{ membership: DbMembership; tenant: DbTenant } | null> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const m = mem.memberships.find((row) => row.userId === userId);
      if (!m) return null;
      const t = mem.tenants.get(m.tenantId);
      return t ? { membership: m, tenant: t } : null;
    }
    const pool = getPgPool()!;
    const res = await pool.query(
      `SELECT m.id AS m_id, m.user_id, m.tenant_id, m.role, m.created_at AS m_created_at,
              t.name AS t_name, t.slug AS t_slug, t.plan AS t_plan, t.created_at AS t_created_at
       FROM memberships m
       JOIN tenants t ON t.id = m.tenant_id
       WHERE m.user_id = $1
       ORDER BY m.created_at ASC LIMIT 1`,
      [userId]
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      membership: {
        id: r.m_id,
        userId: r.user_id,
        tenantId: r.tenant_id,
        role: r.role as TenantRole,
        createdAt: new Date(r.m_created_at).toISOString(),
      },
      tenant: {
        id: r.tenant_id,
        name: r.t_name,
        slug: r.t_slug,
        plan: r.t_plan,
        createdAt: new Date(r.t_created_at).toISOString(),
      },
    };
  },

  async listTenantMembers(
    tenantId: string
  ): Promise<Array<{ userId: string; email: string; fullName: string; matricula: string; role: TenantRole; createdAt: string }>> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return mem.memberships
        .filter((m) => m.tenantId === tenantId)
        .map((m) => {
          const u = mem.users.get(m.userId);
          return {
            userId: m.userId,
            email: u?.email || '',
            fullName: u?.fullName || '',
            matricula: u?.matricula || '',
            role: m.role,
            createdAt: m.createdAt,
          };
        });
    }
    const pool = getPgPool()!;
    const res = await pool.query(
      `SELECT u.id, u.email, u.full_name, u.matricula, m.role, m.created_at
       FROM memberships m JOIN users u ON u.id = m.user_id
       WHERE m.tenant_id = $1 ORDER BY m.created_at ASC`,
      [tenantId]
    );
    return res.rows.map((r) => ({
      userId: r.id,
      email: r.email,
      fullName: r.full_name,
      matricula: r.matricula,
      role: r.role as TenantRole,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  },

  async createSession(params: {
    tokenHash: string;
    userId: string;
    tenantId: string;
    csrfToken: string;
    ipAddress?: string;
    userAgent?: string;
    expiresAt: string;
  }): Promise<DbSession> {
    const session: DbSession = {
      id: crypto.randomUUID(),
      tokenHash: params.tokenHash,
      userId: params.userId,
      tenantId: params.tenantId,
      csrfToken: params.csrfToken,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      expiresAt: params.expiresAt,
      revokedAt: null,
      createdAt: new Date().toISOString(),
    };
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.sessions.set(session.id, session);
      mem.sessionsByTokenHash.set(session.tokenHash, session.id);
      return session;
    }
    const pool = getPgPool()!;
    await pool.query(
      `INSERT INTO sessions (id, token_hash, user_id, tenant_id, csrf_token, ip_address, user_agent, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        session.id,
        session.tokenHash,
        session.userId,
        session.tenantId,
        session.csrfToken,
        session.ipAddress || null,
        session.userAgent || null,
        session.expiresAt,
        session.createdAt,
      ]
    );
    return session;
  },

  async findActiveSessionByTokenHash(tokenHash: string): Promise<{
    session: DbSession;
    user: DbUser;
    tenant: DbTenant;
    role: TenantRole;
  } | null> {
    const kind = assertStoreAvailable();
    const nowMs = Date.now();
    if (kind === 'mem') {
      const sid = mem.sessionsByTokenHash.get(tokenHash);
      if (!sid) return null;
      const session = mem.sessions.get(sid);
      if (!session || session.revokedAt || new Date(session.expiresAt).getTime() <= nowMs) {
        return null;
      }
      const user = mem.users.get(session.userId);
      const tenant = mem.tenants.get(session.tenantId);
      const membership = mem.memberships.find(
        (m) => m.userId === session.userId && m.tenantId === session.tenantId
      );
      if (!user || !user.isActive || !tenant || !membership) return null;
      return { session, user, tenant, role: membership.role };
    }

    const pool = getPgPool()!;
    const res = await pool.query(
      `SELECT s.id AS s_id, s.token_hash, s.user_id, s.tenant_id, s.csrf_token, s.expires_at, s.revoked_at, s.created_at AS s_created_at,
              u.email, u.full_name, u.matricula, u.password_hash, u.is_active, u.created_at AS u_created_at, u.updated_at AS u_updated_at,
              t.name AS t_name, t.slug AS t_slug, t.plan AS t_plan, t.created_at AS t_created_at,
              m.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN tenants t ON t.id = s.tenant_id
       JOIN memberships m ON m.user_id = s.user_id AND m.tenant_id = s.tenant_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > NOW() AND u.is_active = TRUE
       LIMIT 1`,
      [tokenHash]
    );
    const r = res.rows[0];
    if (!r) return null;
    return {
      session: {
        id: r.s_id,
        tokenHash: r.token_hash,
        userId: r.user_id,
        tenantId: r.tenant_id,
        csrfToken: r.csrf_token,
        expiresAt: new Date(r.expires_at).toISOString(),
        revokedAt: null,
        createdAt: new Date(r.s_created_at).toISOString(),
      },
      user: {
        id: r.user_id,
        email: r.email,
        fullName: r.full_name,
        matricula: r.matricula,
        passwordHash: r.password_hash,
        isActive: r.is_active,
        createdAt: new Date(r.u_created_at).toISOString(),
        updatedAt: new Date(r.u_updated_at).toISOString(),
      },
      tenant: {
        id: r.tenant_id,
        name: r.t_name,
        slug: r.t_slug,
        plan: r.t_plan,
        createdAt: new Date(r.t_created_at).toISOString(),
      },
      role: r.role as TenantRole,
    };
  },

  async revokeSessionByTokenHash(tokenHash: string): Promise<void> {
    const kind = assertStoreAvailable();
    const now = new Date().toISOString();
    if (kind === 'mem') {
      const sid = mem.sessionsByTokenHash.get(tokenHash);
      if (sid) {
        const s = mem.sessions.get(sid);
        if (s) s.revokedAt = now;
      }
      return;
    }
    const pool = getPgPool()!;
    await pool.query('UPDATE sessions SET revoked_at = NOW() WHERE token_hash = $1', [tokenHash]);
  },

  async checkAndIncrementAuthAttempt(
    scopeKey: string,
    maxAttempts = 8,
    windowMs = 15 * 60_000,
    lockMs = 15 * 60_000
  ): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
    const kind = assertStoreAvailable();
    const now = Date.now();
    if (kind === 'mem') {
      const row = mem.authRateLimits.get(scopeKey);
      if (row?.lockedUntil && new Date(row.lockedUntil).getTime() > now) {
        return {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((new Date(row.lockedUntil).getTime() - now) / 1000)),
        };
      }
      const freshWindow = !row || now - new Date(row.windowStartedAt).getTime() > windowMs;
      const attemptCount = freshWindow ? 1 : row.attemptCount + 1;
      const lockedUntil = attemptCount >= maxAttempts ? new Date(now + lockMs).toISOString() : null;
      mem.authRateLimits.set(scopeKey, {
        scopeKey,
        attemptCount,
        windowStartedAt: freshWindow ? new Date(now).toISOString() : row!.windowStartedAt,
        lockedUntil,
      });
      if (lockedUntil) {
        return { allowed: false, retryAfterSeconds: Math.ceil(lockMs / 1000) };
      }
      return { allowed: true };
    }

    const pool = getPgPool()!;
    const existing = await pool.query(
      'SELECT attempt_count, window_started_at, locked_until FROM auth_rate_limits WHERE scope_key = $1',
      [scopeKey]
    );
    const r = existing.rows[0];
    if (r?.locked_until && new Date(r.locked_until).getTime() > now) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((new Date(r.locked_until).getTime() - now) / 1000)),
      };
    }
    const freshWindow = !r || now - new Date(r.window_started_at).getTime() > windowMs;
    const attemptCount = freshWindow ? 1 : Number(r.attempt_count) + 1;
    const lockedUntil = attemptCount >= maxAttempts ? new Date(now + lockMs).toISOString() : null;
    await pool.query(
      `INSERT INTO auth_rate_limits (scope_key, attempt_count, window_started_at, locked_until)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (scope_key) DO UPDATE SET
         attempt_count = EXCLUDED.attempt_count,
         window_started_at = EXCLUDED.window_started_at,
         locked_until = EXCLUDED.locked_until`,
      [scopeKey, attemptCount, freshWindow ? new Date(now).toISOString() : r.window_started_at, lockedUntil]
    );
    if (lockedUntil) {
      return { allowed: false, retryAfterSeconds: Math.ceil(lockMs / 1000) };
    }
    return { allowed: true };
  },

  async clearAuthAttempts(scopeKey: string): Promise<void> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.authRateLimits.delete(scopeKey);
      return;
    }
    const pool = getPgPool()!;
    await pool.query('DELETE FROM auth_rate_limits WHERE scope_key = $1', [scopeKey]);
  },

  // --- Workspace State Records (strictly scoped by tenantId) ---
  async getWorkspaceRecord<T = unknown>(
    tenantId: string,
    recordKey: string
  ): Promise<{ data: T | null; updatedAt: string | null }> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const hit = mem.workspaceRecords.get(`${tenantId}:${recordKey}`);
      return hit
        ? { data: hit.payload as T, updatedAt: hit.updatedAt }
        : { data: null, updatedAt: null };
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query<{ payload: T; updated_at: string }>(
        'SELECT payload, updated_at FROM workspace_records WHERE tenant_id = $1 AND record_key = $2 LIMIT 1',
        [tenantId, recordKey]
      );
      const row = res.rows[0];
      return row
        ? { data: row.payload, updatedAt: new Date(row.updated_at).toISOString() }
        : { data: null, updatedAt: null };
    });
  },

  async upsertWorkspaceRecord(
    tenantId: string,
    recordKey: string,
    payload: unknown
  ): Promise<void> {
    const now = new Date().toISOString();
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.workspaceRecords.set(`${tenantId}:${recordKey}`, { payload, updatedAt: now });
      return;
    }
    await withTenantClient(tenantId, async (client) => {
      await client.query(
        `INSERT INTO workspace_records (id, tenant_id, record_key, payload, updated_at)
         VALUES ($1, $2, $3, $4::jsonb, $5)
         ON CONFLICT (tenant_id, record_key) DO UPDATE SET
           payload = EXCLUDED.payload,
           updated_at = EXCLUDED.updated_at`,
        [crypto.randomUUID(), tenantId, recordKey, JSON.stringify(payload ?? null), now]
      );

      // Sincronizar también en tablas relacionales normalizadas cuando corresponda
      if (recordKey === 'expedientes' && Array.isArray(payload)) {
        await client.query('DELETE FROM cases WHERE tenant_id = $1', [tenantId]);
        for (const item of payload.slice(0, 200)) {
          if (item && typeof item === 'object') {
            const c = item as Record<string, unknown>;
            await client.query(
              `INSERT INTO cases (id, tenant_id, expediente_code, caratula, juzgado, fuero, estado, notas_memoria, updated_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
              [
                String(c.id || crypto.randomUUID()),
                tenantId,
                String(c.expediente || 'S/N').slice(0, 120),
                String(c.caratula || 'Sin carátula').slice(0, 300),
                String(c.juzgado || '').slice(0, 200),
                String(c.fuero || 'Civil').slice(0, 80),
                String(c.estado || 'En trámite').slice(0, 80),
                String(c.notasMemoria || '').slice(0, 5000),
                now,
              ]
            );
          }
        }
      } else if (recordKey === 'clientes' && Array.isArray(payload)) {
        await client.query('DELETE FROM clients WHERE tenant_id = $1', [tenantId]);
        for (const item of payload.slice(0, 200)) {
          if (item && typeof item === 'object') {
            const c = item as Record<string, unknown>;
            await client.query(
              `INSERT INTO clients (id, tenant_id, nombre, tipo, documento, contacto, area, estado)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                String(c.id || crypto.randomUUID()),
                tenantId,
                String(c.nombre || 'Cliente').slice(0, 200),
                String(c.tipo || 'Persona Física').slice(0, 60),
                String(c.documento || '').slice(0, 80),
                String(c.contacto || '').slice(0, 120),
                String(c.area || 'Civil').slice(0, 80),
                String(c.estado || 'Activo').slice(0, 60),
              ]
            );
          }
        }
      } else if (recordKey === 'tasks' && Array.isArray(payload)) {
        await client.query('DELETE FROM tasks WHERE tenant_id = $1', [tenantId]);
        for (const item of payload.slice(0, 300)) {
          if (item && typeof item === 'object') {
            const t = item as Record<string, unknown>;
            await client.query(
              `INSERT INTO tasks (id, tenant_id, expediente_ref, titulo, vencimiento, completada)
               VALUES ($1, $2, $3, $4, $5, $6)`,
              [
                String(t.id || crypto.randomUUID()),
                tenantId,
                String(t.expedienteRef || '').slice(0, 120),
                String(t.titulo || 'Tarea').slice(0, 300),
                String(t.vencimiento || '').slice(0, 60),
                Boolean(t.completada),
              ]
            );
          }
        }
      }
    });
  },

  async deleteWorkspaceRecord(tenantId: string, recordKey: string): Promise<boolean> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return mem.workspaceRecords.delete(`${tenantId}:${recordKey}`);
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        'DELETE FROM workspace_records WHERE tenant_id = $1 AND record_key = $2',
        [tenantId, recordKey]
      );
      return (res.rowCount || 0) > 0;
    });
  },

  // --- Private Documents, Pages, Chunks & Ingestion Jobs ---
  async upsertPrivateDocumentWithChunks(params: {
    document: DbPrivateDocument;
    pages: DbDocumentPage[];
    chunks: DbDocumentChunk[];
  }): Promise<void> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.privateDocuments.set(params.document.docId, params.document);
      mem.documentPages = mem.documentPages.filter(
        (p) => !(p.tenantId === params.document.tenantId && p.documentId === params.document.docId)
      );
      mem.documentPages.push(...params.pages);
      mem.documentChunks = mem.documentChunks.filter(
        (c) => !(c.tenantId === params.document.tenantId && c.docId === params.document.docId)
      );
      mem.documentChunks.push(...params.chunks);
      return;
    }

    await withTenantClient(params.document.tenantId, async (client) => {
      await client.query('DELETE FROM document_chunks WHERE tenant_id = $1 AND document_id = $2', [
        params.document.tenantId,
        params.document.docId,
      ]);
      await client.query('DELETE FROM document_pages WHERE tenant_id = $1 AND document_id = $2', [
        params.document.tenantId,
        params.document.docId,
      ]);
      await client.query(
        `INSERT INTO private_documents (id, tenant_id, doc_name, doc_type, expediente_ref, mime_type, byte_size, storage_key, sha256, summary, ocr_method, ocr_confidence, page_count, chunk_count, char_count, indexed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (id) DO UPDATE SET
           doc_name = EXCLUDED.doc_name,
           doc_type = EXCLUDED.doc_type,
           expediente_ref = EXCLUDED.expediente_ref,
           mime_type = EXCLUDED.mime_type,
           byte_size = EXCLUDED.byte_size,
           storage_key = EXCLUDED.storage_key,
           sha256 = EXCLUDED.sha256,
           summary = EXCLUDED.summary,
           ocr_method = EXCLUDED.ocr_method,
           ocr_confidence = EXCLUDED.ocr_confidence,
           page_count = EXCLUDED.page_count,
           chunk_count = EXCLUDED.chunk_count,
           char_count = EXCLUDED.char_count,
           indexed_at = EXCLUDED.indexed_at`,
        [
          params.document.docId,
          params.document.tenantId,
          params.document.docName,
          params.document.docType,
          params.document.expedienteRef,
          params.document.mimeType,
          params.document.byteSize,
          params.document.storageKey || null,
          params.document.sha256 || null,
          params.document.summary || null,
          params.document.ocrMethod,
          params.document.ocrConfidence ?? null,
          params.document.pageCount,
          params.document.chunkCount,
          params.document.charCount,
          params.document.indexedAt,
        ]
      );

      for (const page of params.pages) {
        await client.query(
          `INSERT INTO document_pages (id, tenant_id, document_id, page_number, extraction_method, confidence, text_content)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            page.id,
            page.tenantId,
            page.documentId,
            page.pageNumber,
            page.extractionMethod,
            page.confidence ?? null,
            page.textContent,
          ]
        );
      }

      for (const chunk of params.chunks) {
        await client.query(
          `INSERT INTO document_chunks (id, tenant_id, document_id, doc_name, doc_type, expediente_ref, page_estimate, chunk_index, text_content, sha256, embedding_json, indexed_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)`,
          [
            chunk.chunkId,
            chunk.tenantId,
            chunk.docId,
            chunk.docName,
            chunk.docType,
            chunk.expedienteRef,
            chunk.pageEstimate,
            chunk.chunkIndex,
            chunk.text,
            chunk.sha256 || null,
            chunk.embedding ? JSON.stringify(chunk.embedding) : null,
            chunk.indexedAt,
          ]
        );
      }
    });
  },

  async listPrivateDocuments(tenantId: string): Promise<DbPrivateDocument[]> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return Array.from(mem.privateDocuments.values())
        .filter((d) => d.tenantId === tenantId)
        .sort((a, b) => b.indexedAt.localeCompare(a.indexedAt));
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, doc_name, doc_type, expediente_ref, mime_type, byte_size, storage_key, sha256, summary, ocr_method, ocr_confidence, page_count, chunk_count, char_count, indexed_at
         FROM private_documents WHERE tenant_id = $1 ORDER BY indexed_at DESC`,
        [tenantId]
      );
      return res.rows.map((r) => ({
        docId: r.id,
        tenantId: r.tenant_id,
        docName: r.doc_name,
        docType: r.doc_type,
        expedienteRef: r.expediente_ref,
        mimeType: r.mime_type,
        byteSize: Number(r.byte_size),
        storageKey: r.storage_key,
        sha256: r.sha256,
        summary: r.summary,
        ocrMethod: r.ocr_method,
        ocrConfidence: r.ocr_confidence !== null ? Number(r.ocr_confidence) : null,
        pageCount: Number(r.page_count),
        chunkCount: Number(r.chunk_count),
        charCount: Number(r.char_count),
        indexedAt: new Date(r.indexed_at).toISOString(),
      }));
    });
  },

  async getPrivateDocumentById(tenantId: string, docId: string): Promise<DbPrivateDocument | null> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const d = mem.privateDocuments.get(docId);
      return d && d.tenantId === tenantId ? d : null;
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, doc_name, doc_type, expediente_ref, mime_type, byte_size, storage_key, sha256, summary, ocr_method, ocr_confidence, page_count, chunk_count, char_count, indexed_at
         FROM private_documents WHERE tenant_id = $1 AND id = $2 LIMIT 1`,
        [tenantId, docId]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        docId: r.id,
        tenantId: r.tenant_id,
        docName: r.doc_name,
        docType: r.doc_type,
        expedienteRef: r.expediente_ref,
        mimeType: r.mime_type,
        byteSize: Number(r.byte_size),
        storageKey: r.storage_key,
        sha256: r.sha256,
        summary: r.summary,
        ocrMethod: r.ocr_method,
        ocrConfidence: r.ocr_confidence !== null ? Number(r.ocr_confidence) : null,
        pageCount: Number(r.page_count),
        chunkCount: Number(r.chunk_count),
        charCount: Number(r.char_count),
        indexedAt: new Date(r.indexed_at).toISOString(),
      };
    });
  },

  async deletePrivateDocument(tenantId: string, docId: string): Promise<DbPrivateDocument | null> {
    const existing = await this.getPrivateDocumentById(tenantId, docId);
    if (!existing) return null;
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.privateDocuments.delete(docId);
      mem.documentPages = mem.documentPages.filter(
        (p) => !(p.tenantId === tenantId && p.documentId === docId)
      );
      mem.documentChunks = mem.documentChunks.filter(
        (c) => !(c.tenantId === tenantId && c.docId === docId)
      );
      return existing;
    }
    await withTenantClient(tenantId, async (client) => {
      await client.query('DELETE FROM private_documents WHERE tenant_id = $1 AND id = $2', [
        tenantId,
        docId,
      ]);
    });
    return existing;
  },

  async listTenantDocumentChunks(params: {
    tenantId: string;
    expedienteRef?: string;
    docId?: string;
  }): Promise<DbDocumentChunk[]> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return mem.documentChunks.filter((c) => {
        if (c.tenantId !== params.tenantId) return false;
        if (params.docId && c.docId !== params.docId) return false;
        if (
          params.expedienteRef &&
          params.expedienteRef.toLowerCase() !== 'sin vincular' &&
          c.expedienteRef.toLowerCase() !== params.expedienteRef.toLowerCase()
        ) {
          return false;
        }
        return true;
      });
    }
    return withTenantClient(params.tenantId, async (client) => {
      const clauses = ['tenant_id = $1'];
      const values: unknown[] = [params.tenantId];
      if (params.docId) {
        values.push(params.docId);
        clauses.push(`document_id = $${values.length}`);
      }
      if (params.expedienteRef && params.expedienteRef.toLowerCase() !== 'sin vincular') {
        values.push(params.expedienteRef.toLowerCase());
        clauses.push(`LOWER(expediente_ref) = $${values.length}`);
      }
      const res = await client.query(
        `SELECT id, tenant_id, document_id, doc_name, doc_type, expediente_ref, page_estimate, chunk_index, text_content, sha256, embedding_json, indexed_at
         FROM document_chunks WHERE ${clauses.join(' AND ')} ORDER BY chunk_index ASC LIMIT 500`,
        values
      );
      return res.rows.map((r) => ({
        chunkId: r.id,
        tenantId: r.tenant_id,
        docId: r.document_id,
        docName: r.doc_name,
        docType: r.doc_type,
        expedienteRef: r.expediente_ref,
        pageEstimate: Number(r.page_estimate),
        chunkIndex: Number(r.chunk_index),
        text: r.text_content,
        sha256: r.sha256,
        embedding: Array.isArray(r.embedding_json) ? r.embedding_json : null,
        indexedAt: new Date(r.indexed_at).toISOString(),
      }));
    });
  },

  async createIngestionJob(job: DbIngestionJob): Promise<void> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.ingestionJobs.set(job.id, job);
      return;
    }
    await withTenantClient(job.tenantId, async (client) => {
      await client.query(
        `INSERT INTO ingestion_jobs (id, tenant_id, document_id, file_name, status, ocr_method, pages_processed, error_message, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          job.id,
          job.tenantId,
          job.documentId || null,
          job.fileName,
          job.status,
          job.ocrMethod || null,
          job.pagesProcessed,
          job.errorMessage || null,
          job.createdAt,
          job.updatedAt,
        ]
      );
    });
  },

  async updateIngestionJob(
    tenantId: string,
    jobId: string,
    patch: Partial<Pick<DbIngestionJob, 'status' | 'documentId' | 'ocrMethod' | 'pagesProcessed' | 'errorMessage'>>
  ): Promise<void> {
    const now = new Date().toISOString();
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const existing = mem.ingestionJobs.get(jobId);
      if (existing && existing.tenantId === tenantId) {
        mem.ingestionJobs.set(jobId, { ...existing, ...patch, updatedAt: now });
      }
      return;
    }
    await withTenantClient(tenantId, async (client) => {
      await client.query(
        `UPDATE ingestion_jobs
         SET status = COALESCE($3, status),
             document_id = COALESCE($4, document_id),
             ocr_method = COALESCE($5, ocr_method),
             pages_processed = COALESCE($6, pages_processed),
             error_message = COALESCE($7, error_message),
             updated_at = $8
         WHERE tenant_id = $1 AND id = $2`,
        [
          tenantId,
          jobId,
          patch.status ?? null,
          patch.documentId ?? null,
          patch.ocrMethod ?? null,
          patch.pagesProcessed ?? null,
          patch.errorMessage ?? null,
          now,
        ]
      );
    });
  },

  async getIngestionJob(tenantId: string, jobId: string): Promise<DbIngestionJob | null> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const j = mem.ingestionJobs.get(jobId);
      return j && j.tenantId === tenantId ? j : null;
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, document_id, file_name, status, ocr_method, pages_processed, error_message, created_at, updated_at
         FROM ingestion_jobs WHERE tenant_id = $1 AND id = $2 LIMIT 1`,
        [tenantId, jobId]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        id: r.id,
        tenantId: r.tenant_id,
        documentId: r.document_id,
        fileName: r.file_name,
        status: r.status,
        ocrMethod: r.ocr_method,
        pagesProcessed: Number(r.pages_processed),
        errorMessage: r.error_message,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      };
    });
  },

  // --- Audit Trail, Human Reviews, Breach Incidents, AI Executions ---
  async insertAuditTrail(entry: DbAuditTrailEntry): Promise<void> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.auditTrail.unshift(entry);
      if (mem.auditTrail.length > 500) mem.auditTrail = mem.auditTrail.slice(0, 500);
      return;
    }
    await withTenantClient(entry.workspaceId, async (client) => {
      await client.query(
        `INSERT INTO audit_trail (id, tenant_id, actor, action, category, materia, agents_invoked, expediente_ref, sources_used, verification_status, summary, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9::jsonb, $10, $11, $12)`,
        [
          entry.id,
          entry.workspaceId,
          entry.actor,
          entry.action,
          entry.category,
          entry.materia,
          JSON.stringify(entry.agentsInvoked),
          entry.expedienteRef || null,
          JSON.stringify(entry.sourcesUsed),
          entry.verificationStatus,
          entry.summary,
          entry.timestamp,
        ]
      );
    });
  },

  async queryAuditTrail(
    tenantId: string,
    filters?: { category?: string; materia?: string; limit?: number }
  ): Promise<DbAuditTrailEntry[]> {
    const limit = Math.min(200, Math.max(1, filters?.limit || 80));
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      let items = mem.auditTrail.filter((e) => e.workspaceId === tenantId);
      if (filters?.category && filters.category !== 'todas') {
        items = items.filter((e) => e.category === filters.category);
      }
      if (filters?.materia && filters.materia !== 'Todas') {
        items = items.filter((e) => e.materia.toLowerCase() === filters.materia?.toLowerCase());
      }
      return items.slice(0, limit);
    }

    return withTenantClient(tenantId, async (client) => {
      const clauses = ['tenant_id = $1'];
      const vals: unknown[] = [tenantId];
      if (filters?.category && filters.category !== 'todas') {
        vals.push(filters.category);
        clauses.push(`category = $${vals.length}`);
      }
      if (filters?.materia && filters.materia !== 'Todas') {
        vals.push(filters.materia.toLowerCase());
        clauses.push(`LOWER(materia) = $${vals.length}`);
      }
      vals.push(limit);
      const res = await client.query(
        `SELECT id, created_at, tenant_id, actor, action, category, materia, agents_invoked, expediente_ref, sources_used, verification_status, summary
         FROM audit_trail WHERE ${clauses.join(' AND ')} ORDER BY created_at DESC LIMIT $${vals.length}`,
        vals
      );
      return res.rows.map((r) => ({
        id: r.id,
        timestamp: new Date(r.created_at).toISOString(),
        workspaceId: r.tenant_id,
        actor: r.actor,
        action: r.action,
        category: r.category,
        materia: r.materia,
        agentsInvoked: Array.isArray(r.agents_invoked) ? r.agents_invoked : [],
        expedienteRef: r.expediente_ref || undefined,
        sourcesUsed: Array.isArray(r.sources_used) ? r.sources_used : [],
        verificationStatus: r.verification_status,
        summary: r.summary,
      }));
    });
  },

  async insertHumanReview(item: DbHumanReviewItem): Promise<void> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.humanReviews.set(item.id, item);
      return;
    }
    await withTenantClient(item.workspaceId, async (client) => {
      await client.query(
        `INSERT INTO human_reviews (id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13, $14, $15, $16, $17)`,
        [
          item.id,
          item.workspaceId,
          item.title,
          item.docType,
          item.materia,
          item.expedienteRef || null,
          item.sourceAgent,
          item.riskLevel,
          item.contentPreview,
          JSON.stringify(item.validationWarnings),
          item.status,
          item.reviewerUserId || null,
          item.reviewerName || null,
          item.reviewerMatricula || null,
          item.decisionNotes || null,
          item.createdAt,
          item.updatedAt,
        ]
      );
    });
  },

  async listHumanReviews(tenantId: string): Promise<DbHumanReviewItem[]> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return Array.from(mem.humanReviews.values())
        .filter((r) => r.workspaceId === tenantId)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at
         FROM human_reviews WHERE tenant_id = $1 ORDER BY updated_at DESC LIMIT 120`,
        [tenantId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        docType: r.doc_type,
        materia: r.materia,
        expedienteRef: r.expediente_ref || undefined,
        sourceAgent: r.source_agent,
        riskLevel: r.risk_level,
        contentPreview: r.content_preview,
        validationWarnings: Array.isArray(r.validation_warnings) ? r.validation_warnings : [],
        status: r.status,
        reviewerUserId: r.reviewer_user_id || undefined,
        reviewerName: r.reviewer_name || undefined,
        reviewerMatricula: r.reviewer_matricula || undefined,
        decisionNotes: r.decision_notes || undefined,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      }));
    });
  },

  async getHumanReviewById(tenantId: string, id: string): Promise<DbHumanReviewItem | null> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const r = mem.humanReviews.get(id);
      return r && r.workspaceId === tenantId ? r : null;
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at
         FROM human_reviews WHERE tenant_id = $1 AND id = $2 LIMIT 1`,
        [tenantId, id]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        docType: r.doc_type,
        materia: r.materia,
        expedienteRef: r.expediente_ref || undefined,
        sourceAgent: r.source_agent,
        riskLevel: r.risk_level,
        contentPreview: r.content_preview,
        validationWarnings: Array.isArray(r.validation_warnings) ? r.validation_warnings : [],
        status: r.status,
        reviewerUserId: r.reviewer_user_id || undefined,
        reviewerName: r.reviewer_name || undefined,
        reviewerMatricula: r.reviewer_matricula || undefined,
        decisionNotes: r.decision_notes || undefined,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      };
    });
  },

  async updateHumanReviewDecision(
    tenantId: string,
    id: string,
    decision: {
      status: 'approved' | 'changes_requested' | 'rejected';
      reviewerUserId?: string;
      reviewerName: string;
      reviewerMatricula?: string;
      decisionNotes?: string;
    }
  ): Promise<DbHumanReviewItem | null> {
    const now = new Date().toISOString();
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      const target = mem.humanReviews.get(id);
      if (!target || target.workspaceId !== tenantId) return null;
      target.status = decision.status;
      target.reviewerUserId = decision.reviewerUserId;
      target.reviewerName = decision.reviewerName;
      target.reviewerMatricula = decision.reviewerMatricula;
      target.decisionNotes = decision.decisionNotes;
      target.updatedAt = now;
      return target;
    }

    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `UPDATE human_reviews
         SET status = $3, reviewer_user_id = $4, reviewer_name = $5, reviewer_matricula = $6, decision_notes = $7, updated_at = $8
         WHERE tenant_id = $1 AND id = $2
         RETURNING id, tenant_id, title, doc_type, materia, expediente_ref, source_agent, risk_level, content_preview, validation_warnings, status, reviewer_user_id, reviewer_name, reviewer_matricula, decision_notes, created_at, updated_at`,
        [
          tenantId,
          id,
          decision.status,
          decision.reviewerUserId || null,
          decision.reviewerName,
          decision.reviewerMatricula || null,
          decision.decisionNotes || null,
          now,
        ]
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        docType: r.doc_type,
        materia: r.materia,
        expedienteRef: r.expediente_ref || undefined,
        sourceAgent: r.source_agent,
        riskLevel: r.risk_level,
        contentPreview: r.content_preview,
        validationWarnings: Array.isArray(r.validation_warnings) ? r.validation_warnings : [],
        status: r.status,
        reviewerUserId: r.reviewer_user_id || undefined,
        reviewerName: r.reviewer_name || undefined,
        reviewerMatricula: r.reviewer_matricula || undefined,
        decisionNotes: r.decision_notes || undefined,
        createdAt: new Date(r.created_at).toISOString(),
        updatedAt: new Date(r.updated_at).toISOString(),
      };
    });
  },

  async insertBreachIncident(record: DbBreachIncident): Promise<void> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.breachIncidents.unshift(record);
      return;
    }
    await withTenantClient(record.workspaceId, async (client) => {
      await client.query(
        `INSERT INTO breach_incidents (id, tenant_id, title, severity, affected_scope, containment_actions, requires_authority_assessment, status, reported_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          record.id,
          record.workspaceId,
          record.title,
          record.severity,
          record.affectedScope,
          record.containmentActions,
          record.requiresAuthorityAssessment,
          record.status,
          record.reportedAt,
        ]
      );
    });
  },

  async listBreachIncidents(tenantId: string): Promise<DbBreachIncident[]> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return mem.breachIncidents.filter((i) => i.workspaceId === tenantId);
    }
    return withTenantClient(tenantId, async (client) => {
      const res = await client.query(
        `SELECT id, tenant_id, title, severity, affected_scope, containment_actions, requires_authority_assessment, status, reported_at
         FROM breach_incidents WHERE tenant_id = $1 ORDER BY reported_at DESC LIMIT 100`,
        [tenantId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        workspaceId: r.tenant_id,
        title: r.title,
        severity: r.severity,
        affectedScope: r.affected_scope,
        containmentActions: r.containment_actions,
        requiresAuthorityAssessment: Boolean(r.requires_authority_assessment),
        status: r.status,
        reportedAt: new Date(r.reported_at).toISOString(),
      }));
    });
  },

  async recordAiExecution(exec: Omit<DbAiExecution, 'id' | 'createdAt'>): Promise<void> {
    const item: DbAiExecution = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      ...exec,
    };
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.aiExecutions.unshift(item);
      if (mem.aiExecutions.length > 300) mem.aiExecutions = mem.aiExecutions.slice(0, 300);
      return;
    }
    const pool = getPgPool()!;
    await pool.query(
      `INSERT INTO ai_executions (id, tenant_id, provider, model, endpoint, duration_ms, status, error_code, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        item.id,
        item.tenantId,
        item.provider,
        item.model,
        item.endpoint,
        item.durationMs,
        item.status,
        item.errorCode || null,
        item.createdAt,
      ]
    );
  },

  // --- Official Normative Registry & Articles ---
  async insertNormativeSourceWithArticles(params: {
    source: DbNormativeSource;
    articles: DbNormativeArticle[];
  }): Promise<void> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      mem.normativeSources.set(params.source.id, params.source);
      mem.normativeArticles = mem.normativeArticles.filter((a) => a.sourceId !== params.source.id);
      mem.normativeArticles.push(...params.articles);
      return;
    }
    const pool = getPgPool()!;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(
        `INSERT INTO normative_sources (id, source_name, url, jurisdiction, doc_type, published_at, consulted_at, version, sha256, verification_status, summary, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         ON CONFLICT (id) DO UPDATE SET
           consulted_at = EXCLUDED.consulted_at,
           version = EXCLUDED.version,
           sha256 = EXCLUDED.sha256,
           verification_status = EXCLUDED.verification_status,
           summary = EXCLUDED.summary`,
        [
          params.source.id,
          params.source.sourceName,
          params.source.url,
          params.source.jurisdiction,
          params.source.docType,
          params.source.publishedAt || null,
          params.source.consultedAt,
          params.source.version,
          params.source.sha256 || null,
          params.source.verificationStatus,
          params.source.summary,
          params.source.createdAt,
        ]
      );
      await client.query('DELETE FROM normative_articles WHERE source_id = $1', [params.source.id]);
      for (const art of params.articles) {
        await client.query(
          `INSERT INTO normative_articles (id, source_id, ley, numero, titulo, estado, contenido, url, embedding_json, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10)`,
          [
            art.id,
            art.sourceId,
            art.ley,
            art.numero,
            art.titulo,
            art.estado,
            art.contenido,
            art.url,
            art.embedding ? JSON.stringify(art.embedding) : null,
            art.createdAt,
          ]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  },

  async listNormativeSources(): Promise<DbNormativeSource[]> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return Array.from(mem.normativeSources.values()).sort((a, b) =>
        b.consultedAt.localeCompare(a.consultedAt)
      );
    }
    const pool = getPgPool()!;
    const res = await pool.query(
      'SELECT id, source_name, url, jurisdiction, doc_type, published_at, consulted_at, version, sha256, verification_status, summary, created_at FROM normative_sources ORDER BY consulted_at DESC LIMIT 200'
    );
    return res.rows.map((r) => ({
      id: r.id,
      sourceName: r.source_name,
      url: r.url,
      jurisdiction: r.jurisdiction,
      docType: r.doc_type,
      publishedAt: r.published_at,
      consultedAt: new Date(r.consulted_at).toISOString(),
      version: r.version,
      sha256: r.sha256,
      verificationStatus: r.verification_status,
      summary: r.summary,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  },

  async listNormativeArticles(): Promise<DbNormativeArticle[]> {
    const kind = assertStoreAvailable();
    if (kind === 'mem') {
      return mem.normativeArticles;
    }
    const pool = getPgPool()!;
    const res = await pool.query(
      'SELECT id, source_id, ley, numero, titulo, estado, contenido, url, embedding_json, created_at FROM normative_articles ORDER BY created_at DESC LIMIT 500'
    );
    return res.rows.map((r) => ({
      id: r.id,
      sourceId: r.source_id,
      ley: r.ley,
      numero: r.numero,
      titulo: r.titulo,
      estado: r.estado,
      contenido: r.contenido,
      url: r.url,
      embedding: Array.isArray(r.embedding_json) ? r.embedding_json : null,
      createdAt: new Date(r.created_at).toISOString(),
    }));
  },
};
