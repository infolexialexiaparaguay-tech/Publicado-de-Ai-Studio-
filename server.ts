import crypto from 'crypto';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import http from 'http';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { z } from 'zod';
import { CODIGOS_PARAGUAY } from './src/data/normativeIndex';
import {
  getVerifiedAgentCatalog,
  PARAGUAY_PROFILES,
} from './server/agentsRegistry';
import {
  attachOptionalAuth,
  clearUserSessionCookie,
  csrfGuard,
  extractRawSessionToken,
  hashPassword,
  hashSessionToken,
  isSessionSecretConfigured,
  issueUserSession,
  requireAuth,
  requireRole,
  serializePublicSession,
  verifyDummyPasswordTiming,
  verifyPassword,
} from './server/auth';
import {
  AIProviderUnavailableError,
  getAllProvidersHealth,
  resolveAIProvider,
} from './server/aiProvider';
import { db, getPersistenceBackendMode } from './server/db';
import {
  addBreachIncident,
  createHumanReviewItem,
  generatePrivacyPolicyDraft,
  getAuditTrail,
  getHumanReviewById,
  getPrivacyOverview,
  listHumanReviews,
  recordAuditEvent,
  submitHumanReviewDecision,
} from './server/auditAndStore';
import {
  deleteIndexedDocument,
  getIndexedDocument,
  getNormativeUpdatesFeed,
  importOfficialNormativeSource,
  indexPrivateDocument,
  listIndexedDocuments,
  retrieveNormativeContextHybrid,
  retrievePrivateDocChunks,
} from './server/knowledgeService';
import {
  deletePrivateFileFromDisk,
  DocumentUploadError,
  getExtensionForMime,
  getOcrCapabilitiesHealth,
  readPrivateBufferFromDisk,
  savePrivateBufferToDisk,
} from './server/ocrService';
import {
  getOrchestratorSummary,
  planMultiAgentExecution,
  runCaseAnalysis,
  runClientTriage,
  runContractAnalysis,
  runDocumentValidation,
  runLocalOcrAndSemanticExtract,
  runPrivateDocumentQA,
  verifyLegalResponse,
} from './server/orchestrator';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BOOT_TIME = Date.now();

const SYSTEM_INSTRUCTION_BASE = `Eres LEXIA AI, el Asistente Jurídico de Inteligencia Artificial de LexIAParaguay especializado en el ordenamiento jurídico de la República del Paraguay.

Áreas de especialización cubiertas:
- Derecho Constitucional (Constitución Nacional de 1992 y Acordadas CSJ)
- Derecho Civil (Código Civil Paraguayo Ley 1183/85, Ley 1/92)
- Derecho Procesal Civil (Código Procesal Civil Ley 1337/88)
- Derecho Comercial (Ley del Comerciante 1034/83, sociedades, títulos valores)
- Derecho Penal (Código Penal Ley 1160/97 y Ley 3440/08)
- Derecho Procesal Penal (Código Procesal Penal Ley 1286/98)
- Derecho Laboral (Código del Trabajo Ley 213/93, Ley 5804/17, CPL Ley 742/61)
- Derecho Administrativo y Contencioso Administrativo (Ley 1462/35, Ley 7021/22 DNCP)
- Derecho Tributario (Ley 6380/19 DNIT: IRE, IVA, IDU, IRP)
- Derecho Electoral (Ley 834/96 Código Electoral Paraguayo)
- Derecho de la Niñez y Adolescencia (Ley 1680/01)
- Derecho Notarial y Derecho Registral (Código de Organización Judicial, DGRP)

Principios obligatorios de rigor jurídico y honestidad epistémica:
1. Prioriza la legislación paraguaya vigente y distingue expresamente entre normas vigentes, modificadas y derogadas.
2. Nunca inventes leyes, números de artículos, acuerdos y sentencias, expedientes ni citas jurisprudenciales.
3. Si no dispones de verificación suficiente sobre un fallo o reforma puntual, adviértelo expresamente y remite a las fuentes oficiales: BACN (bacn.gov.py/leyes-paraguayas), Gaceta Oficial (gacetaoficial.gov.py), Poder Judicial (pj.gov.py) y Corte Suprema de Justicia (csj.gov.py/legislacion y csj.gov.py/jurisprudencia/).
4. Diferencia claramente entre los hechos aportados por el usuario y tus inferencias o análisis jurídicos.
5. Utiliza lenguaje jurídico formal paraguayo y expresa cálculos laborales o patrimoniales en Guaraníes (Gs.) cuando corresponda.
6. Opera estrictamente como herramienta de asistencia al criterio profesional del abogado (sujeto a revisión humana #157).

EXTRACCIÓN WEB Y VIGENCIA: Respeta la jerarquía del Art. 137 de la Constitución Nacional. Cita siempre tipo de norma, número, año, artículo, estado de vigencia y fuente oficial.
JURISPRUDENCIA CSJ: Al citar A. y S. o A.I. indica Sala, número, fecha exacta y carátula solo si constan en fuentes verificadas. Distingue efecto inter partes de líneas jurisprudenciales reiteradas.
CERO SUPOSICIONES: Si no puedes verificar en fuentes oficiales la vigencia de una ley o el contenido de un fallo CSJ, decláralo expresamente.`;

const LEGAL_SOURCE_MAP: Record<string, { leyRef: string; label: string; url: string }> = {
  Laboral: {
    leyRef: 'Ley 213/93 (Código del Trabajo)',
    label: 'BACN / Poder Judicial PY',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Civil: {
    leyRef: 'Ley 1183/85 (Código Civil)',
    label: 'BACN / Poder Judicial PY',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  'Procesal Civil': {
    leyRef: 'Ley 1337/88 (Código Procesal Civil)',
    label: 'CSJ Legislación PY',
    url: 'https://www.csj.gov.py/legislacion/',
  },
  Comercial: {
    leyRef: 'Ley 1034/83 · Ley 1183/85',
    label: 'BACN Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Penal: {
    leyRef: 'Ley 1160/97 · Ley 3440/08',
    label: 'CSJ Jurisprudencia y Leyes',
    url: 'https://www.csj.gov.py/legislacion/',
  },
  'Procesal Penal': {
    leyRef: 'Ley 1286/98 (CPP)',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
  Niñez: {
    leyRef: 'Ley 1680/01 (CNA)',
    label: 'CSJ Legislación PY',
    url: 'https://www.csj.gov.py/legislacion/',
  },
  Tributario: {
    leyRef: 'Ley 6380/19',
    label: 'BACN Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Constitucional: {
    leyRef: 'Constitución Nacional 1992',
    label: 'CSJ Sala Constitucional',
    url: 'https://www.csj.gov.py/jurisprudencia/',
  },
  Administrativo: {
    leyRef: 'Ley 1462/35 y Ley 7021/22',
    label: 'BACN / Poder Judicial PY',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  'Contencioso Administrativo': {
    leyRef: 'Ley 1462/35',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
  Electoral: {
    leyRef: 'Ley 834/96 (Código Electoral)',
    label: 'BACN Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Notarial: {
    leyRef: 'Ley 879/81 (COJ)',
    label: 'CSJ Legislación PY',
    url: 'https://www.csj.gov.py/legislacion/',
  },
  Registral: {
    leyRef: 'Ley 879/81 · DGRP',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
};

function createRateLimiter(options: { windowMs: number; maxRequests: number; label: string }) {
  const buckets = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${options.label}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const recent = (buckets.get(key) || []).filter((t) => now - t < options.windowMs);
    if (recent.length >= options.maxRequests) {
      const oldest = recent[0] || now;
      const retryAfterSeconds = Math.max(1, Math.ceil((options.windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: `Límite temporal de solicitudes alcanzado en ${options.label}. Reintenta en ${retryAfterSeconds}s.`,
        code: 'RATE_LIMITED',
        retryAfterSeconds,
      });
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > 3000) {
      for (const [bKey, arr] of buckets.entries()) {
        if (arr.every((t) => now - t >= options.windowMs)) buckets.delete(bKey);
      }
    }
    return next();
  };
}

function buildCitationFromResponse(responseText: string, materia: string) {
  const artMatch = responseText.match(/Art(?:[íi]culo|\.)?\s*(\d+[\w\-]*)/i);
  const sourceMeta = LEGAL_SOURCE_MAP[materia] || {
    leyRef: 'Legislación Paraguaya',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  };
  return {
    art: artMatch ? `Art. ${artMatch[1]} · ${sourceMeta.leyRef}` : sourceMeta.leyRef,
    label: `${materia} · ${sourceMeta.label}`,
    url: sourceMeta.url,
    text: responseText,
  };
}

function assessQueryComplexity(params: {
  query: string;
  mode: string;
  documentContext: string;
  expedienteContext: string;
  messageCount: number;
}): {
  complexityLevel: 'estándar' | 'compleja' | 'alta_complejidad';
  complexityReasons: string[];
} {
  const { query, mode, documentContext, expedienteContext, messageCount } = params;
  const reasons: string[] = [];
  if (mode === 'Research') reasons.push('Modo Research (análisis profundo)');
  else if (mode === 'Pro') reasons.push('Análisis jurídico Pro');
  if (/https?:\/\/\S+/i.test(query)) reasons.push('Referencia web URL');
  if (documentContext.trim().length > 0) reasons.push('Contraste con documento adjunto');
  if (expedienteContext.trim().length > 0) reasons.push('Memoria de expediente vinculada');
  if (query.length > 220 || (query.match(/\?/g)?.length || 0) >= 2) reasons.push('Consulta multi-criterio');
  if (messageCount >= 4) reasons.push('Hilo contextual multi-turno');

  let complexityLevel: 'estándar' | 'compleja' | 'alta_complejidad' = 'estándar';
  if (mode === 'Research' || reasons.length >= 3) complexityLevel = 'alta_complejidad';
  else if (mode === 'Pro' || reasons.length >= 1) complexityLevel = 'compleja';
  return { complexityLevel, complexityReasons: reasons };
}

function formatProviderErrorResponse(err: unknown) {
  if (err instanceof AIProviderUnavailableError) {
    return {
      statusCode: err.statusCode,
      body: {
        error: err.message,
        code: err.code,
        provider: err.provider,
      },
    };
  }
  const msg = err instanceof Error ? err.message : 'Error consultando el servicio de IA.';
  if (/503|429|ECONNREFUSED|timeout|fetch failed/i.test(msg)) {
    return {
      statusCode: 503,
      body: {
        error: 'El proveedor de IA configurado no respondió a tiempo o no está disponible.',
        code: 'AI_PROVIDER_UNAVAILABLE',
      },
    };
  }
  return {
    statusCode: 500,
    body: {
      error: 'Error interno al procesar la consulta.',
      code: 'INTERNAL_ERROR',
    },
  };
}

// Esquemas Zod estrictos
const RegisterSchema = z.object({
  email: z.string().trim().email('Correo electrónico inválido.').max(160),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.').max(128),
  fullName: z.string().trim().min(2, 'Nombre completo requerido.').max(120),
  organizationName: z.string().trim().min(2, 'Nombre de estudio u organización requerido.').max(140),
  matricula: z.string().trim().max(40).optional(),
});

const LoginSchema = z.object({
  email: z.string().trim().email('Correo inválido.').max(160),
  password: z.string().min(1, 'Contraseña requerida.').max(128),
});

const ChatRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z
          .string()
          .max(20)
          .transform((r): 'user' | 'ai' | 'assistant' | 'system' =>
            r === 'ai' || r === 'assistant' || r === 'system' ? r : 'user'
          ),
        text: z.string().trim().min(1).max(16000),
      })
    )
    .min(1)
    .max(30),
  materia: z.string().trim().max(80).default('Laboral'),
  mode: z.enum(['Fast', 'Pro', 'Research']).default('Pro'),
  documentContext: z.string().max(15000).default(''),
  expedienteContext: z.string().max(6000).default(''),
  expedienteRef: z.string().max(120).optional(),
});

const ImportNormativeSchema = z.object({
  sourceName: z.string().trim().min(3).max(160),
  url: z.string().trim().url().max(400),
  docType: z.string().trim().min(2).max(80).default('Ley'),
  publishedAt: z.string().trim().max(60).optional(),
  version: z.string().trim().max(40).optional(),
  ley: z.string().trim().min(3).max(160),
  numero: z.string().trim().min(1).max(80),
  titulo: z.string().trim().min(2).max(200),
  estado: z.string().trim().min(2).max(120).default('Vigente (importada de fuente oficial)'),
  contenido: z.string().trim().min(10).max(20000),
});

const ALLOWED_STATE_KEYS = new Set([
  'expedientes',
  'clientes',
  'tasks',
  'documents',
  'automations',
  'conversations',
  'theme',
]);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(cookieParser());
  app.use(express.json({ limit: '15mb' }));

  // Cabeceras de seguridad + CORS estricto sin comodín
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = crypto.randomUUID().slice(0, 12);
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const frameAncestors =
      process.env.CSP_FRAME_ANCESTORS?.trim() ||
      "'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com";
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors ${frameAncestors}`
    );

    const allowedOriginsRaw = process.env.ALLOWED_ORIGIN?.trim();
    const origin = req.headers.origin;
    if (allowedOriginsRaw && origin && req.path.startsWith('/api/')) {
      const allowed = allowedOriginsRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (allowed.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization, x-lexia-csrf, x-lexia-workspace-id'
        );
      }
    }
    if (req.method === 'OPTIONS' && req.path.startsWith('/api/')) {
      return res.status(204).end();
    }
    return next();
  });

  // Registro estructurado sin PII/prompts
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const start = Date.now();
    res.on('finish', () => {
      if (req.path === '/health') return;
      const logLine = {
        ts: new Date().toISOString(),
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
        tenantId: req.auth?.tenant.id || null,
      };
      if (process.env.LOG_FORMAT !== 'silent') {
        console.log(JSON.stringify(logLine));
      }
    });
    return next();
  });

  const aiRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: Number(process.env.RATE_LIMIT_AI_PER_MIN) || 25,
    label: 'ai-endpoints',
  });
  const generalApiRateLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: Number(process.env.RATE_LIMIT_API_PER_MIN) || 120,
    label: 'api-general',
  });

  app.use('/api', generalApiRateLimiter);
  app.use('/api', attachOptionalAuth);

  // ============================================================================
  // SALUD, PREPARACIÓN REAL Y PANEL TRANSPARENTE
  // ============================================================================
  app.get('/api/health', async (_req: Request, res: Response) => {
    const dbMode = getPersistenceBackendMode();
    return res.json({
      status: 'ok',
      service: 'LexIAParaguay',
      persistenceMode: dbMode,
      uptimeSeconds: Math.floor((Date.now() - BOOT_TIME) / 1000),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/ready', async (_req: Request, res: Response) => {
    const [dbHealth, aiHealth, ocrHealth] = await Promise.all([
      db.checkHealth(),
      getAllProvidersHealth(),
      getOcrCapabilitiesHealth(),
    ]);
    const isProd = process.env.NODE_ENV === 'production';
    const sessionSecretReady = !isProd || isSessionSecretConfigured();
    const readyForPublicSaas =
      dbHealth.ok &&
      dbHealth.persistent &&
      sessionSecretReady &&
      aiHealth.activeStatus.status === 'ok';

    const statusCode = dbHealth.ok && (!isProd || dbHealth.persistent) ? 200 : 503;

    return res.status(statusCode).json({
      ready: statusCode === 200,
      readyForPublicSaas,
      environment: process.env.NODE_ENV || 'development',
      checks: {
        database: dbHealth,
        aiProvider: aiHealth,
        ocrAndStorage: ocrHealth,
        sessionSecretConfigured: isSessionSecretConfigured(),
      },
      blockers: [
        ...(!dbHealth.persistent ? ['Base de datos PostgreSQL no configurada (DATABASE_URL)'] : []),
        ...(!dbHealth.ok ? [dbHealth.error || 'Error de conexión PostgreSQL'] : []),
        ...(aiHealth.activeStatus.status !== 'ok' ? [aiHealth.activeStatus.detail] : []),
        ...(isProd && !sessionSecretReady ? ['Falta SESSION_SECRET (>= 24 caracteres) en producción'] : []),
      ],
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/panel', async (_req: Request, res: Response) => {
    const [dbHealth, aiHealth, ocrHealth] = await Promise.all([
      db.checkHealth(),
      getAllProvidersHealth(),
      getOcrCapabilitiesHealth(),
    ]);
    const summary = getOrchestratorSummary({
      aiHealthy: aiHealth.activeStatus.status === 'ok',
      dbPersistent: dbHealth.persistent,
    });

    const isProd = process.env.NODE_ENV === 'production';
    const sessionSecretReady = !isProd || isSessionSecretConfigured();

    return res.json({
      platform: 'LexIAParaguay',
      backendMode: 'express-multitenant',
      persistenceMode: dbHealth.mode,
      databasePersistent: dbHealth.persistent,
      pgvectorAvailable: dbHealth.pgvectorAvailable,
      streamingEnabled: true,
      rateLimitActive: true,
      authMode: 'server-sessions-http-only-scrypt',
      multiAgentOrchestrator: summary,
      productionReadiness: {
        readyForPublicSaas:
          dbHealth.ok &&
          dbHealth.persistent &&
          sessionSecretReady &&
          aiHealth.activeStatus.status === 'ok',
        summary:
          dbHealth.persistent && aiHealth.activeStatus.status === 'ok'
            ? 'Entorno listo con PostgreSQL persistente y proveedor IA activo.'
            : 'Entorno parcialmente listo: revisa databasePersistent y aiProviders antes de abrir a clientes externos.',
      },
      aiProviders: aiHealth,
      ocrCapabilities: ocrHealth,
      integrations: {
        postgresql: {
          configured: dbHealth.persistent,
          required: true,
          status: dbHealth.ok ? (dbHealth.persistent ? 'operativo' : 'dev_memory_temporal') : 'error',
          envVars: ['DATABASE_URL'],
        },
        ollamaLocalAi: {
          configured: aiHealth.ollama.status === 'ok',
          required: true,
          status: aiHealth.ollama.status,
          envVars: ['OLLAMA_BASE_URL', 'OLLAMA_MODEL', 'OLLAMA_EMBED_MODEL'],
        },
        geminiOptionalApi: {
          configured: aiHealth.gemini.status === 'ok',
          required: false,
          status: aiHealth.gemini.status,
          envVars: ['GEMINI_API_KEY', 'AI_DISABLE_EXTERNAL'],
        },
        ocrLocalTesseract: {
          configured: ocrHealth.tesseractCliInstalled || ocrHealth.tesseractJsBundled,
          required: false,
          status: ocrHealth.offlineSpaTrainedDataPresent ? 'operativo_offline' : 'parcial_sin_spa_local',
          envVars: ['OCR_LANGS', 'TESSDATA_PREFIX', 'PRIVATE_STORAGE_DIR'],
        },
        ragNormativoHibrido: {
          configured: true,
          required: false,
          status: dbHealth.pgvectorAvailable ? 'pgvector+corpus_local' : 'hybrid_cosine_lexical+corpus_local',
          envVars: ['DATABASE_URL'],
        },
      },
      timestamp: new Date().toISOString(),
    });
  });

  // ============================================================================
  // AUTENTICACIÓN REAL MULTI-TENANT Y GESTIÓN DE ORGANIZACIÓN
  // ============================================================================
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const parsed = RegisterSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Datos de registro inválidos.',
          code: 'VALIDATION_ERROR',
        });
      }

      const ipScope = `reg:${req.ip || 'unknown'}`;
      const limit = await db.checkAndIncrementAuthAttempt(ipScope, 12, 15 * 60_000, 15 * 60_000);
      if (!limit.allowed) {
        return res.status(429).json({
          error: `Demasiados intentos de registro. Reintenta en ${limit.retryAfterSeconds}s.`,
          code: 'RATE_LIMITED',
        });
      }

      const passwordHash = await hashPassword(parsed.data.password);
      const created = await db.createUserWithTenant({
        email: parsed.data.email,
        fullName: parsed.data.fullName,
        matricula: parsed.data.matricula,
        organizationName: parsed.data.organizationName,
        passwordHash,
        role: 'owner',
      });

      const sessionData = await issueUserSession(req, res, {
        userId: created.user.id,
        tenantId: created.tenant.id,
      });

      await recordAuditEvent(created.tenant.id, {
        actor: created.user.email,
        action: 'Cuenta y organización creadas',
        category: 'autenticacion',
        materia: 'General',
        agentsInvoked: ['#155 Confidentiality'],
        sourcesUsed: [],
        verificationStatus: 'verificado',
        summary: `Alta inicial de organización "${created.tenant.name}" con rol ${created.membership.role}.`,
      });

      return res.status(201).json({
        authenticated: true,
        user: {
          id: created.user.id,
          email: created.user.email,
          nombre: created.user.fullName,
          matricula: created.user.matricula || 'Sin matrícula registrada',
          role: created.membership.role,
        },
        tenant: {
          id: created.tenant.id,
          name: created.tenant.name,
          slug: created.tenant.slug,
          plan: created.tenant.plan,
        },
        csrfToken: sessionData.csrfToken,
        expiresAt: sessionData.expiresAt,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMAIL_ALREADY_EXISTS') {
        return res.status(409).json({
          error: 'Ya existe una cuenta registrada con ese correo electrónico.',
          code: 'EMAIL_ALREADY_EXISTS',
        });
      }
      if (err instanceof Error && err.message.includes('DATABASE_NOT_CONFIGURED')) {
        return res.status(503).json({
          error: 'Base de datos PostgreSQL no configurada en producción.',
          code: 'DATABASE_NOT_CONFIGURED',
        });
      }
      return res.status(500).json({ error: 'No se pudo completar el registro.', code: 'REGISTER_ERROR' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const parsed = LoginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: 'Credenciales inválidas.',
          code: 'INVALID_CREDENTIALS',
        });
      }

      const emailNorm = parsed.data.email.toLowerCase();
      const scopeKey = `login:${req.ip || 'unknown'}:${emailNorm}`;
      const attempt = await db.checkAndIncrementAuthAttempt(scopeKey, 8, 15 * 60_000, 15 * 60_000);
      if (!attempt.allowed) {
        return res.status(429).json({
          error: `Demasiados intentos fallidos. Espera ${attempt.retryAfterSeconds}s antes de reintentar.`,
          code: 'AUTH_RATE_LIMITED',
        });
      }

      const user = await db.findUserByEmail(emailNorm);
      if (!user || !user.isActive) {
        await verifyDummyPasswordTiming(parsed.data.password);
        return res.status(401).json({ error: 'Credenciales inválidas.', code: 'INVALID_CREDENTIALS' });
      }

      const passwordOk = await verifyPassword(parsed.data.password, user.passwordHash);
      if (!passwordOk) {
        return res.status(401).json({ error: 'Credenciales inválidas.', code: 'INVALID_CREDENTIALS' });
      }

      const membershipInfo = await db.getPrimaryMembershipForUser(user.id);
      if (!membershipInfo) {
        return res.status(403).json({
          error: 'El usuario no posee membresía organizacional activa.',
          code: 'MEMBERSHIP_MISSING',
        });
      }

      await db.clearAuthAttempts(scopeKey);
      const sessionData = await issueUserSession(req, res, {
        userId: user.id,
        tenantId: membershipInfo.tenant.id,
      });

      await recordAuditEvent(membershipInfo.tenant.id, {
        actor: user.email,
        action: 'Inicio de sesión autenticado',
        category: 'autenticacion',
        materia: 'General',
        agentsInvoked: ['#155 Confidentiality'],
        sourcesUsed: [],
        verificationStatus: 'verificado',
        summary: `Acceso con rol ${membershipInfo.membership.role}.`,
      });

      return res.json({
        authenticated: true,
        user: {
          id: user.id,
          email: user.email,
          nombre: user.fullName,
          matricula: user.matricula || 'Sin matrícula registrada',
          role: membershipInfo.membership.role,
        },
        tenant: {
          id: membershipInfo.tenant.id,
          name: membershipInfo.tenant.name,
          slug: membershipInfo.tenant.slug,
          plan: membershipInfo.tenant.plan,
        },
        csrfToken: sessionData.csrfToken,
        expiresAt: sessionData.expiresAt,
      });
    } catch (err) {
      if (err instanceof Error && err.message.includes('DATABASE_NOT_CONFIGURED')) {
        return res.status(503).json({
          error: 'Base de datos PostgreSQL no configurada en producción.',
          code: 'DATABASE_NOT_CONFIGURED',
        });
      }
      return res.status(500).json({ error: 'Error al iniciar sesión.', code: 'LOGIN_ERROR' });
    }
  });

  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    const rawToken = extractRawSessionToken(req);
    if (req.auth && req.headers['x-lexia-csrf'] !== req.auth.session.csrfToken) {
      // Si hay cookie activa y envían logout desde otro origen sin CSRF, rechazar
      if (req.cookies?.lexia_sid) {
        return res.status(403).json({ error: 'Token CSRF inválido.', code: 'CSRF_TOKEN_INVALID' });
      }
    }
    if (rawToken) {
      await db.revokeSessionByTokenHash(hashSessionToken(rawToken)).catch(() => {});
    }
    clearUserSessionCookie(req, res);
    return res.json({ authenticated: false, loggedOut: true });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    if (!req.auth) {
      return res.json({ authenticated: false });
    }
    return res.json(serializePublicSession(req.auth));
  });

  // Gestión de miembros dentro del MISMO tenant (solo owner/admin)
  app.get('/api/tenants/me', requireAuth, (req: Request, res: Response) => {
    return res.json({
      tenant: req.auth!.tenant,
      role: req.auth!.role,
    });
  });

  app.get('/api/tenants/members', requireAuth, async (req: Request, res: Response) => {
    const members = await db.listTenantMembers(req.auth!.tenant.id);
    return res.json({ tenantId: req.auth!.tenant.id, members });
  });

  app.post(
    '/api/tenants/members',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin']),
    async (req: Request, res: Response) => {
      const MemberSchema = z.object({
        email: z.string().trim().email(),
        fullName: z.string().trim().min(2).max(120),
        password: z.string().min(8).max(128),
        matricula: z.string().trim().max(40).optional(),
        role: z.enum(['admin', 'abogado', 'asistente', 'lectura']).default('abogado'),
      });
      const parsed = MemberSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' });
      }
      try {
        const passwordHash = await hashPassword(parsed.data.password);
        const created = await db.createUserInExistingTenant({
          email: parsed.data.email,
          fullName: parsed.data.fullName,
          matricula: parsed.data.matricula,
          passwordHash,
          tenantId: req.auth!.tenant.id,
          role: parsed.data.role,
        });
        return res.status(201).json({
          userId: created.user.id,
          email: created.user.email,
          fullName: created.user.fullName,
          role: created.membership.role,
        });
      } catch (err) {
        if (err instanceof Error && err.message === 'EMAIL_ALREADY_EXISTS') {
          return res.status(409).json({ error: 'Ese correo ya se encuentra registrado.' });
        }
        return res.status(500).json({ error: 'No se pudo agregar el miembro.' });
      }
    }
  );

  // ============================================================================
  // PERSISTENCIA MULTI-TENANT ESTRICTA (/api/state/:recordKey)
  // ============================================================================
  app.get('/api/state/:recordKey', requireAuth, async (req: Request, res: Response) => {
    const { recordKey } = req.params;
    if (!ALLOWED_STATE_KEYS.has(recordKey)) {
      return res.status(400).json({ error: 'Clave de persistencia no permitida.' });
    }
    const tenantId = req.auth!.tenant.id;
    const record = await db.getWorkspaceRecord(tenantId, recordKey);
    return res.json({
      configured: true,
      mode: getPersistenceBackendMode(),
      tenantId,
      data: record.data,
      updatedAt: record.updatedAt,
    });
  });

  app.put(
    '/api/state/:recordKey',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado', 'asistente']),
    async (req: Request, res: Response) => {
      const { recordKey } = req.params;
      if (!ALLOWED_STATE_KEYS.has(recordKey)) {
        return res.status(400).json({ error: 'Clave de persistencia no permitida.' });
      }
      const tenantId = req.auth!.tenant.id;
      await db.upsertWorkspaceRecord(tenantId, recordKey, req.body?.payload);
      return res.json({
        configured: true,
        mode: getPersistenceBackendMode(),
        tenantId,
        savedInCloud: true,
      });
    }
  );

  app.delete(
    '/api/state/:recordKey',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado']),
    async (req: Request, res: Response) => {
      const { recordKey } = req.params;
      if (!ALLOWED_STATE_KEYS.has(recordKey)) {
        return res.status(400).json({ error: 'Clave de persistencia no permitida.' });
      }
      const tenantId = req.auth!.tenant.id;
      const deleted = await db.deleteWorkspaceRecord(tenantId, recordKey);
      return res.json({ configured: true, deletedInCloud: deleted, tenantId });
    }
  );

  // ============================================================================
  // INVENTARIO DE 54 AGENTES Y FUENTES NORMATIVAS OFICIALES
  // ============================================================================
  app.get('/api/agents/governance', async (_req: Request, res: Response) => {
    const [dbHealth, aiHealth] = await Promise.all([db.checkHealth(), getAllProvidersHealth()]);
    const aiHealthy = aiHealth.activeStatus.status === 'ok';
    const summary = getOrchestratorSummary({
      aiHealthy,
      dbPersistent: dbHealth.persistent,
    });
    const verifiedAgents = getVerifiedAgentCatalog({
      aiHealthy,
      dbPersistent: dbHealth.persistent,
    });

    return res.json({
      platform: 'LexIAParaguay',
      summary,
      paraguayProfiles: PARAGUAY_PROFILES,
      agents: verifiedAgents,
      aiProvider: aiHealth,
      databasePersistent: dbHealth.persistent,
    });
  });

  app.get('/api/normative/updates', async (_req: Request, res: Response) => {
    const feed = await getNormativeUpdatesFeed();
    return res.json(feed);
  });

  app.get('/api/normative/sources', async (_req: Request, res: Response) => {
    const sources = await db.listNormativeSources().catch(() => []);
    return res.json({
      curatedCodigosCount: CODIGOS_PARAGUAY.length,
      importedSourcesCount: sources.length,
      importedSources: sources,
    });
  });

  app.post(
    '/api/normative/import',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado']),
    async (req: Request, res: Response) => {
      const parsed = ImportNormativeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Datos inválidos para importación oficial.',
        });
      }
      try {
        const provider = resolveAIProvider();
        const imported = await importOfficialNormativeSource({
          ...parsed.data,
          aiProvider: provider,
        });
        await recordAuditEvent(req.auth!.tenant.id, {
          actor: req.auth!.user.email,
          action: `Importación normativa oficial (${parsed.data.ley} ${parsed.data.numero})`,
          category: 'validacion',
          materia: 'General',
          agentsInvoked: ['#2 Legislation Finder', '#8 Regulatory Updates'],
          sourcesUsed: [parsed.data.url],
          verificationStatus: 'verificado',
          summary: parsed.data.titulo,
        });
        return res.status(201).json(imported);
      } catch (err) {
        return res.status(400).json({
          error: err instanceof Error ? err.message : 'No se pudo importar la fuente oficial.',
        });
      }
    }
  );

  // ============================================================================
  // CHAT JURÍDICO CON STREAMING SSE REAL Y ORQUESTACIÓN (REQUIERE SESIÓN)
  // ============================================================================
  app.post('/api/chat', requireAuth, csrfGuard, aiRateLimiter, async (req: Request, res: Response) => {
    try {
      const parsed = ChatRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Solicitud de chat inválida.' });
      }
      const { messages, materia, mode, documentContext, expedienteContext, expedienteRef } = parsed.data;
      const tenantId = req.auth!.tenant.id;
      const provider = resolveAIProvider();

      const lastUserText =
        [...messages].reverse().find((m) => m.role !== 'ai')?.text ||
        messages[messages.length - 1].text;

      const privateChunks = await retrievePrivateDocChunks({
        tenantId,
        query: lastUserText,
        expedienteRef,
        limit: 4,
        aiProvider: provider,
      });

      const orchestrationPlan = planMultiAgentExecution({
        query: lastUserText,
        materia,
        mode,
        hasDocument: documentContext.trim().length > 0 || privateChunks.length > 0,
        hasExpediente: expedienteContext.trim().length > 0,
        privateChunks,
      });

      const { contextBlock, ragTrace } = await retrieveNormativeContextHybrid({
        query: lastUserText,
        materia,
        aiProvider: provider,
      });

      const privateDocBlock =
        privateChunks.length > 0
          ? `Fragmentos privados recuperados del estudio (tenant aislado; citar como [Archivo · Frag. X]):\n` +
            privateChunks
              .map((c) => `[${c.docName} · Frag. ${c.chunkIndex} · Pág. ~${c.pageEstimate}]: ${c.text}`)
              .join('\n')
          : '';

      const systemParts = [
        SYSTEM_INSTRUCTION_BASE,
        `Fuero / Materia seleccionada: ${materia}.`,
        `Modo de análisis solicitado: ${mode}.`,
        contextBlock,
        `Directiva Orquestador (#151): Intención=${orchestrationPlan.intentLabel} | Perfiles PY=${orchestrationPlan.pyProfiles.map((p) => `${p.code} (${p.cautionNote})`).join(' ; ')}.`,
      ];
      if (privateDocBlock) systemParts.push(privateDocBlock);
      if (expedienteContext.trim()) {
        systemParts.push(`Contexto del expediente activo:\n${expedienteContext.trim().slice(0, 4000)}`);
      }
      if (documentContext.trim()) {
        systemParts.push(`Documento adjunto:\n"""\n${documentContext.trim().slice(0, 10000)}\n"""`);
      }

      const aiRes = await provider.generateText({
        mode,
        systemInstruction: systemParts.join('\n\n'),
        messages,
        tenantId,
        endpoint: '/api/chat',
      });

      if (!aiRes.text) {
        return res.status(502).json({
          error: 'El modelo no devolvió contenido legible para esta consulta.',
          code: 'EMPTY_RESPONSE',
        });
      }

      const citation = buildCitationFromResponse(aiRes.text, materia);
      const verificationReport = verifyLegalResponse({
        responseText: aiRes.text,
        materia,
        retrievedRefs: ragTrace.retrievedRefs,
        privateChunks,
      });

      await recordAuditEvent(tenantId, {
        actor: `${req.auth!.user.email} · /api/chat`,
        action: `Consulta orquestada (${orchestrationPlan.intentLabel})`,
        category: 'consulta_ia',
        materia,
        agentsInvoked: orchestrationPlan.selectedAgents.map((a) => `${a.catalogId} ${a.name}`),
        expedienteRef,
        sourcesUsed: ragTrace.retrievedRefs.map((r) => `${r.ley} ${r.numero}`),
        verificationStatus:
          verificationReport.requiresOfficialVerification.length > 0 ? 'con_advertencias' : 'verificado',
        summary: lastUserText.slice(0, 140),
      });

      return res.json({
        text: aiRes.text,
        citation,
        materia,
        modelUsed: aiRes.modelUsed,
        providerUsed: aiRes.provider,
        ragTrace,
        orchestrationPlan,
        verificationReport,
      });
    } catch (error) {
      const formatted = formatProviderErrorResponse(error);
      return res.status(formatted.statusCode).json(formatted.body);
    }
  });

  app.post(
    '/api/chat/stream',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      const abortController = new AbortController();
      let clientClosed = false;
      let thinkingHeartbeat: ReturnType<typeof setInterval> | null = null;

      const stopThinkingHeartbeat = () => {
        if (thinkingHeartbeat) {
          clearInterval(thinkingHeartbeat);
          thinkingHeartbeat = null;
        }
      };

      res.on('close', () => {
        if (!res.writableFinished) {
          clientClosed = true;
          abortController.abort();
          stopThinkingHeartbeat();
        }
      });

      const sendSse = (event: string, data: unknown) => {
        if (!clientClosed && !res.writableEnded) {
          res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        }
      };

      try {
        const parsed = ChatRequestSchema.safeParse(req.body);
        if (!parsed.success) {
          return res.status(400).json({ error: 'Solicitud de chat inválida.' });
        }
        const { messages, materia, mode, documentContext, expedienteContext, expedienteRef } =
          parsed.data;
        const tenantId = req.auth!.tenant.id;
        const provider = resolveAIProvider();

        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();

        const t0 = Date.now();
        const lastUserText =
          [...messages].reverse().find((m) => m.role !== 'ai')?.text ||
          messages[messages.length - 1].text;

        const privateChunks = await retrievePrivateDocChunks({
          tenantId,
          query: lastUserText,
          expedienteRef,
          limit: 4,
          aiProvider: provider,
        });

        const orchestrationPlan = planMultiAgentExecution({
          query: lastUserText,
          materia,
          mode,
          hasDocument: documentContext.trim().length > 0 || privateChunks.length > 0,
          hasExpediente: expedienteContext.trim().length > 0,
          privateChunks,
        });

        const { complexityLevel, complexityReasons } = assessQueryComplexity({
          query: lastUserText,
          mode,
          documentContext,
          expedienteContext,
          messageCount: messages.length,
        });

        sendSse('status', {
          stage: 'context',
          stepIndex: 1,
          totalSteps: 4,
          progressPct: 14,
          message: `Orquestador #151: ${orchestrationPlan.intentLabel} (${materia})...`,
          detail: `${orchestrationPlan.selectedAgents.length} agentes · Proveedor ${provider.id}`,
          complexityLevel,
          complexityReasons,
          orchestrationPlan,
          elapsedMs: Date.now() - t0,
        });

        const { contextBlock, ragTrace } = await retrieveNormativeContextHybrid({
          query: lastUserText,
          materia,
          aiProvider: provider,
        });
        if (clientClosed) {
          stopThinkingHeartbeat();
          return res.end();
        }

        sendSse('status', {
          stage: 'rag',
          stepIndex: 2,
          totalSteps: 4,
          progressPct: 40,
          message:
            ragTrace.retrievedCount > 0 || privateChunks.length > 0
              ? `${ragTrace.retrievedCount} norma(s) PY y ${privateChunks.length} fragmento(s) privados recuperados`
              : `Contexto base de ${materia} preparado`,
          detail: `Grounding: ${ragTrace.groundingMode} · Aislamiento #155: ${req.auth!.tenant.name}`,
          complexityLevel,
          complexityReasons,
          orchestrationPlan,
          ragTrace,
          elapsedMs: Date.now() - t0,
        });

        const privateDocBlock =
          privateChunks.length > 0
            ? `Fragmentos privados recuperados del estudio:\n` +
              privateChunks
                .map((c) => `[${c.docName} · Frag. ${c.chunkIndex} · Pág. ~${c.pageEstimate}]: ${c.text}`)
                .join('\n')
            : '';

        const systemParts = [
          SYSTEM_INSTRUCTION_BASE,
          `Fuero / Materia seleccionada: ${materia}.`,
          `Modo de análisis solicitado: ${mode}.`,
          contextBlock,
          `Directiva Orquestador (#151): Intención=${orchestrationPlan.intentLabel} | Perfiles PY=${orchestrationPlan.pyProfiles.map((p) => `${p.code} (${p.cautionNote})`).join(' ; ')}.`,
        ];
        if (privateDocBlock) systemParts.push(privateDocBlock);
        if (expedienteContext.trim()) {
          systemParts.push(`Contexto del expediente activo:\n${expedienteContext.trim().slice(0, 4000)}`);
        }
        if (documentContext.trim()) {
          systemParts.push(`Documento adjunto:\n"""\n${documentContext.trim().slice(0, 10000)}\n"""`);
        }

        sendSse('status', {
          stage: 'thinking',
          stepIndex: 3,
          totalSteps: 4,
          progressPct: 56,
          message: `Consultando proveedor IA (${provider.id}) en ${materia}...`,
          detail: 'Verificando vigencia normativa, jerarquía Art. 137 CN y fuentes oficiales',
          complexityLevel,
          complexityReasons,
          ragTrace,
          elapsedMs: Date.now() - t0,
        });

        let heartbeatTick = 0;
        thinkingHeartbeat = setInterval(() => {
          if (clientClosed || res.writableEnded) {
            stopThinkingHeartbeat();
            return;
          }
          heartbeatTick += 1;
          sendSse('status', {
            stage: 'thinking',
            stepIndex: 3,
            totalSteps: 4,
            progressPct: Math.min(72, 56 + heartbeatTick * 4),
            message: 'Contrastando artículos aplicables y fuentes oficiales (BACN / PJ / CSJ)...',
            detail: `Proveedor ${provider.id} · Modo ${mode}`,
            complexityLevel,
            complexityReasons,
            ragTrace,
            elapsedMs: Date.now() - t0,
          });
        }, 1800);

        let fullText = '';
        let usedModel = '';
        let hasStartedStreaming = false;

        for await (const chunk of provider.streamChat({
          mode,
          systemInstruction: systemParts.join('\n\n'),
          messages,
          signal: abortController.signal,
          tenantId,
          endpoint: '/api/chat/stream',
        })) {
          if (clientClosed || res.writableEnded) break;
          usedModel = chunk.modelUsed;
          if (chunk.delta) {
            if (!hasStartedStreaming) {
              hasStartedStreaming = true;
              stopThinkingHeartbeat();
              sendSse('status', {
                stage: 'streaming',
                stepIndex: 4,
                totalSteps: 4,
                progressPct: 78,
                message: 'Redactando respuesta jurídica fundamentada en vivo...',
                detail: `Streaming activo · ${usedModel} (${chunk.provider})`,
                complexityLevel,
                complexityReasons,
                modelUsed: usedModel,
                ragTrace,
                elapsedMs: Date.now() - t0,
              });
            }
            fullText += chunk.delta;
            const charCount = fullText.length;
            const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
            sendSse('chunk', { delta: chunk.delta, charCount, wordCount });
          }
        }

        stopThinkingHeartbeat();
        if (clientClosed) return res.end();

        const trimmed = fullText.trim();
        if (!trimmed) {
          sendSse('error', {
            error: 'El proveedor de IA no devolvió contenido legible para esta consulta.',
            code: 'EMPTY_RESPONSE',
          });
          return res.end();
        }

        const citation = buildCitationFromResponse(trimmed, materia);
        const verificationReport = verifyLegalResponse({
          responseText: trimmed,
          materia,
          retrievedRefs: ragTrace.retrievedRefs,
          privateChunks,
        });

        await recordAuditEvent(tenantId, {
          actor: `${req.auth!.user.email} · /api/chat/stream`,
          action: `Consulta SSE (${orchestrationPlan.intentLabel})`,
          category: 'consulta_ia',
          materia,
          agentsInvoked: orchestrationPlan.selectedAgents.map((a) => `${a.catalogId} ${a.name}`),
          expedienteRef,
          sourcesUsed: ragTrace.retrievedRefs.map((r) => `${r.ley} ${r.numero}`),
          verificationStatus:
            verificationReport.requiresOfficialVerification.length > 0 ? 'con_advertencias' : 'verificado',
          summary: lastUserText.slice(0, 140),
        });

        sendSse('done', {
          text: trimmed,
          citation,
          materia,
          modelUsed: usedModel,
          providerUsed: provider.id,
          complexityLevel,
          complexityReasons,
          ragTrace,
          orchestrationPlan,
          verificationReport,
          charCount: trimmed.length,
          wordCount: trimmed.split(/\s+/).length,
          timingMs: Date.now() - t0,
        });
        return res.end();
      } catch (error) {
        stopThinkingHeartbeat();
        const formatted = formatProviderErrorResponse(error);
        if (!res.headersSent) {
          return res.status(formatted.statusCode).json(formatted.body);
        }
        sendSse('error', formatted.body);
        return res.end();
      }
    }
  );

  // ============================================================================
  // ANÁLISIS Y REDACCIÓN JURÍDICA (REQUIERE SESIÓN)
  // ============================================================================
  app.post(
    '/api/analyze-document',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      try {
        const { documentText, documentName = 'Documento jurídico' } = req.body || {};
        if (typeof documentText !== 'string' || !documentText.trim()) {
          return res.status(400).json({ error: 'Se requiere el texto del documento para analizarlo.' });
        }
        const provider = resolveAIProvider();
        const prompt = `Analiza el siguiente documento jurídico ("${String(documentName).slice(0, 120)}") bajo la legislación vigente de la República del Paraguay.
Reglas:
- Distingue estrictamente entre hechos literales del texto y riesgos jurídicos detectados.
- No inventes fechas, artículos ni cláusulas que no surjan del documento.

Documento:
"""
${documentText.slice(0, 14000)}
"""`;

        const result = await provider.generateJson<Record<string, unknown>>({
          mode: 'AnalisisDocumental',
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          prompt,
          tenantId: req.auth!.tenant.id,
          endpoint: '/api/analyze-document',
          schema: {
            type: 'object',
            properties: {
              resumen: { type: 'string' },
              risks: { type: 'array' },
              dates: { type: 'array' },
              vigencia: { type: 'object' },
              suggestedQuestions: { type: 'array' },
            },
            required: ['resumen', 'risks', 'dates', 'vigencia', 'suggestedQuestions'],
          },
        });
        return res.json(result.data);
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );

  app.post(
    '/api/draft-document',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      try {
        const { docType, materia = 'Laboral', fields = {} } = req.body || {};
        if (!docType || typeof docType !== 'string') {
          return res.status(400).json({ error: 'Se requiere el tipo de documento jurídico.' });
        }
        const provider = resolveAIProvider();
        const serializedFields = JSON.stringify(fields, null, 2).slice(0, 6000);
        const prompt = `Redacta un borrador formal en español forense de la República del Paraguay para el tipo de escrito: "${docType}" (Materia: ${materia}).
Datos proporcionados por el abogado:
${serializedFields}

Reglas obligatorias:
1. NO inventes números de cédula, RUC, matrículas, domicilios, fechas, montos ni hechos que no figuren en los datos.
2. Donde falte un dato obligatorio, coloca exactamente el marcador [COMPLETAR: descripción del dato].
3. Usa la estructura procesal o contractual paraguaya vigente (Encabezado, Objeto, Hechos/Antecedentes, Derecho, Petitorio/Cláusulas).`;

        const aiRes = await provider.generateText({
          mode: 'RedactorForense',
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          prompt,
          tenantId: req.auth!.tenant.id,
          endpoint: '/api/draft-document',
        });

        return res.json({
          draftText: aiRes.text,
          modelUsed: aiRes.modelUsed,
          providerUsed: aiRes.provider,
        });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );

  // ============================================================================
  // LEAD WEBHOOK PÚBLICO (FORMULARIO COMERCIAL / CONTACTO)
  // ============================================================================
  app.post('/api/lead-webhook', (req: Request, res: Response) => {
    const LeadSchema = z.object({
      nombre: z.string().trim().min(2).max(120),
      whatsapp: z.string().trim().min(6).max(40),
      area: z.string().trim().max(80).optional(),
      tipo: z.string().trim().max(80).optional(),
      timestampOficialPy: z.string().trim().max(80).optional(),
    });
    const parsed = LeadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Nombre y WhatsApp válidos son obligatorios.',
      });
    }
    return res.json({
      status: 'success',
      receivedAt: new Date().toISOString(),
      message: 'Consulta registrada correctamente en el servidor de LexIAParaguay.',
    });
  });

  // ============================================================================
  // DOCUMENTOS PRIVADOS, ALMACENAMIENTO SEGURO, OCR LOCAL Y RAG (#101-#104, #110)
  // ============================================================================
  app.get('/api/documents/indexed', requireAuth, async (req: Request, res: Response) => {
    const tenantId = req.auth!.tenant.id;
    return res.json({
      workspaceId: tenantId,
      documents: await listIndexedDocuments(tenantId),
    });
  });

  app.get('/api/documents/jobs/:jobId', requireAuth, async (req: Request, res: Response) => {
    const job = await db.getIngestionJob(req.auth!.tenant.id, req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Trabajo de ingesta no encontrado.' });
    }
    return res.json({ job });
  });

  app.get(
    '/api/documents/indexed/:docId/download',
    requireAuth,
    async (req: Request, res: Response) => {
      const tenantId = req.auth!.tenant.id;
      const meta = await getIndexedDocument(tenantId, req.params.docId);
      if (!meta || !meta.storageKey) {
        return res.status(404).json({ error: 'Archivo privado no encontrado en este estudio.' });
      }
      try {
        const buf = readPrivateBufferFromDisk(tenantId, meta.storageKey);
        if (!buf) {
          return res.status(404).json({ error: 'Archivo físico no encontrado en almacenamiento.' });
        }
        res.setHeader('Content-Type', meta.mimeType || 'application/octet-stream');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${meta.docName.replace(/[^a-zA-Z0-9._-]/g, '_')}"`
        );
        return res.send(buf);
      } catch (err) {
        if (err instanceof DocumentUploadError) {
          return res.status(err.statusCode).json({ error: err.message, code: err.code });
        }
        return res.status(500).json({ error: 'No se pudo descargar el documento.' });
      }
    }
  );

  app.delete(
    '/api/documents/indexed/:docId',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado']),
    async (req: Request, res: Response) => {
      const tenantId = req.auth!.tenant.id;
      const deletedDoc = await deleteIndexedDocument(tenantId, req.params.docId);
      if (deletedDoc?.storageKey) {
        deletePrivateFileFromDisk(tenantId, deletedDoc.storageKey);
      }
      return res.json({ deleted: Boolean(deletedDoc), workspaceId: tenantId });
    }
  );

  app.post(
    '/api/documents/ocr-extract',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado', 'asistente']),
    aiRateLimiter,
    async (req: Request, res: Response) => {
      const tenantId = req.auth!.tenant.id;
      const jobId = `job-${crypto.randomUUID()}`;
      const {
        fileName = 'Documento.pdf',
        mimeType,
        base64Data,
        rawText,
        expedienteRef = 'Sin vincular',
        autoIndex = true,
      } = req.body || {};

      if (!base64Data && (!rawText || typeof rawText !== 'string' || !rawText.trim())) {
        return res.status(400).json({
          error: 'Se requiere un archivo (PDF/imagen en base64) o texto documental para procesar OCR.',
        });
      }

      await db.createIngestionJob({
        id: jobId,
        tenantId,
        fileName: String(fileName).slice(0, 140),
        status: 'recibido',
        pagesProcessed: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      try {
        let buffer: Buffer;
        let declaredMime: string | undefined = typeof mimeType === 'string' ? mimeType : undefined;

        if (typeof base64Data === 'string' && base64Data.trim()) {
          const cleanB64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
          buffer = Buffer.from(cleanB64, 'base64');
        } else {
          buffer = Buffer.from(String(rawText).trim(), 'utf8');
          declaredMime = 'text/plain';
        }

        await db.updateIngestionJob(tenantId, jobId, { status: 'procesando' });

        // Guardar copia binaria en almacenamiento privado (si proviene de archivo o texto) fuera de public/
        const provider = resolveAIProvider();
        const ocrResult = await runLocalOcrAndSemanticExtract(provider, {
          fileName: String(fileName).slice(0, 140),
          buffer,
          declaredMime,
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId,
        });

        const storedFile = savePrivateBufferToDisk({
          tenantId,
          buffer,
          extension: getExtensionForMime(declaredMime || 'application/octet-stream', String(fileName)),
        });

        let indexedMeta = null;
        if (autoIndex && ocrResult.extractedText.trim()) {
          const indexed = await indexPrivateDocument({
            tenantId,
            docName: String(fileName).slice(0, 140),
            docType: ocrResult.classification.docType || 'Documento jurídico',
            expedienteRef: String(expedienteRef),
            mimeType: declaredMime || 'application/octet-stream',
            byteSize: buffer.byteLength,
            storageKey: storedFile.storageKey,
            text: ocrResult.extractedText,
            pages: ocrResult.pages,
            ocrMethod: ocrResult.ocrMethod,
            ocrConfidence: ocrResult.ocrConfidence,
            sha256: ocrResult.sha256,
            summary: ocrResult.summary,
            aiProvider: provider,
          });
          indexedMeta = indexed.meta;
        }

        await db.updateIngestionJob(tenantId, jobId, {
          status: 'completado',
          documentId: indexedMeta?.docId || null,
          ocrMethod: ocrResult.ocrMethod,
          pagesProcessed: ocrResult.pages.length,
        });

        await recordAuditEvent(tenantId, {
          actor: `${req.auth!.user.email} · OCR #101-#104`,
          action: `Procesamiento (${ocrResult.ocrMethod}) de "${String(fileName).slice(0, 60)}"`,
          category: 'ocr_documento',
          materia: ocrResult.classification.fueroProbable || 'Civil',
          agentsInvoked: ['#101 Legal OCR', '#102 Classification', '#103 Extraction', '#104 Summarization'],
          expedienteRef: String(expedienteRef),
          sourcesUsed: indexedMeta ? [`${indexedMeta.docName} (${indexedMeta.chunkCount} fragmentos)`] : [],
          verificationStatus: ocrResult.readableQuality === 'parcial' ? 'con_advertencias' : 'verificado',
          summary: ocrResult.summary.slice(0, 160),
        });

        return res.json({
          ...ocrResult,
          jobId,
          indexedDoc: indexedMeta,
          workspaceId: tenantId,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error procesando documento.';
        await db.updateIngestionJob(tenantId, jobId, {
          status: 'fallido',
          errorMessage: msg.slice(0, 300),
        });
        if (err instanceof DocumentUploadError) {
          return res.status(err.statusCode).json({ error: err.message, code: err.code, jobId });
        }
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json({ ...formatted.body, jobId });
      }
    }
  );

  app.post(
    '/api/documents/qa',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      try {
        const tenantId = req.auth!.tenant.id;
        const { question, expedienteRef, docId } = req.body || {};
        if (typeof question !== 'string' || !question.trim()) {
          return res.status(400).json({ error: 'Se requiere una pregunta para consultar los documentos.' });
        }
        const provider = resolveAIProvider();
        const qaResult = await runPrivateDocumentQA(provider, {
          tenantId,
          question: question.trim(),
          expedienteRef: typeof expedienteRef === 'string' ? expedienteRef : undefined,
          docId: typeof docId === 'string' ? docId : undefined,
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
        });

        await recordAuditEvent(tenantId, {
          actor: `${req.auth!.user.email} · #110 Document QA`,
          action: 'Consulta Q&A sobre documentos privados del estudio',
          category: 'ocr_documento',
          materia: 'Civil',
          agentsInvoked: ['#110 Document Intelligence', '#155 Confidentiality'],
          expedienteRef: typeof expedienteRef === 'string' ? expedienteRef : undefined,
          sourcesUsed: qaResult.citations.map((c) => c.source),
          verificationStatus: qaResult.confidenceLevel === 'insuficiente' ? 'con_advertencias' : 'verificado',
          summary: question.trim().slice(0, 140),
        });

        return res.json({ ...qaResult, workspaceId: tenantId });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );

  app.post(
    '/api/contracts/analyze',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      try {
        const tenantId = req.auth!.tenant.id;
        const {
          documentText,
          documentName = 'Contrato en revisión',
          partyRole = 'Parte asesora',
          expedienteRef,
          sendToHumanReview = false,
        } = req.body || {};

        if (typeof documentText !== 'string' || !documentText.trim()) {
          return res.status(400).json({ error: 'Se requiere el texto del contrato para analizarlo.' });
        }

        const provider = resolveAIProvider();
        const analysis = await runContractAnalysis(provider, {
          documentText,
          documentName: String(documentName),
          partyRole: String(partyRole),
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId,
        });

        let humanReviewItem = null;
        if (sendToHumanReview || analysis.overallRisk === 'alto') {
          humanReviewItem = await createHumanReviewItem(tenantId, {
            title: `Revisión Contractual: ${String(documentName).slice(0, 80)}`,
            docType: analysis.contractType || 'Contrato',
            materia: 'Civil',
            expedienteRef: typeof expedienteRef === 'string' ? expedienteRef : undefined,
            sourceAgent: '#21 Contract Analyzer / #23 Contract Risk',
            riskLevel: analysis.overallRisk === 'alto' ? 'alto' : 'medio',
            contentPreview: `${analysis.objectSummary}\n\nRiesgos detectados (${analysis.riskMatrix.length}): ${analysis.riskMatrix.map((r) => `[${r.severity.toUpperCase()}] ${r.clauseTitle}: ${r.issue}`).join(' | ')}`,
            validationWarnings: analysis.missingClauses,
          });
        }

        await recordAuditEvent(tenantId, {
          actor: `${req.auth!.user.email} · #21/#23 Contratos`,
          action: `Análisis contractual (${analysis.overallRisk}) en "${String(documentName).slice(0, 60)}"`,
          category: 'analisis_contrato',
          materia: 'Civil',
          agentsInvoked: ['#21 Contract Analyzer', '#23 Contract Risk'],
          expedienteRef: typeof expedienteRef === 'string' ? expedienteRef : undefined,
          sourcesUsed: analysis.riskMatrix.map((r) => r.legalBasisPy).slice(0, 5),
          verificationStatus: humanReviewItem ? 'pendiente_revision' : 'verificado',
          summary: analysis.objectSummary.slice(0, 150),
        });

        return res.json({ ...analysis, humanReviewItem });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );

  app.post(
    '/api/cases/analyze',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      try {
        const tenantId = req.auth!.tenant.id;
        const { expediente, focus } = req.body || {};
        if (!expediente || !expediente.caratula) {
          return res.status(400).json({ error: 'Se requieren los datos básicos del expediente.' });
        }

        const provider = resolveAIProvider();
        const privateChunks = await retrievePrivateDocChunks({
          tenantId,
          query: `${expediente.caratula} ${expediente.notasMemoria || ''} ${focus || ''}`,
          expedienteRef: expediente.expediente,
          limit: 6,
          aiProvider: provider,
        });

        const caseResult = await runCaseAnalysis(provider, {
          expediente: {
            expediente: String(expediente.expediente || 'S/N'),
            caratula: String(expediente.caratula),
            juzgado: String(expediente.juzgado || 'A determinar'),
            fuero: String(expediente.fuero || 'Civil'),
            estado: String(expediente.estado || 'En trámite'),
            notasMemoria: String(expediente.notasMemoria || ''),
          },
          privateChunks,
          focus: typeof focus === 'string' ? focus : undefined,
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId,
        });

        await recordAuditEvent(tenantId, {
          actor: `${req.auth!.user.email} · #32/#37/#38 Casos`,
          action: `Diagnóstico estratégico (${expediente.expediente})`,
          category: 'analisis_caso',
          materia: String(expediente.fuero || 'Civil'),
          agentsInvoked: ['#32 Case Analysis', '#38 Timeline', '#106 Evidence Org', '#37 Evidence Analysis'],
          expedienteRef: String(expediente.expediente || ''),
          sourcesUsed: privateChunks.map((c) => `${c.docName} Frag.${c.chunkIndex}`),
          verificationStatus: caseResult.evidenceGaps.length > 0 ? 'con_advertencias' : 'verificado',
          summary: caseResult.executiveDiagnosis.slice(0, 150),
        });

        return res.json({
          ...caseResult,
          privateDocsAnalyzedCount: privateChunks.length,
        });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );

  app.post(
    '/api/documents/validate',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      try {
        const tenantId = req.auth!.tenant.id;
        const {
          draftText,
          docType = 'Escrito Judicial',
          materia = 'Civil',
          expedienteRef,
          submitForHumanReview = false,
        } = req.body || {};

        if (typeof draftText !== 'string' || !draftText.trim()) {
          return res.status(400).json({ error: 'Se requiere el texto del borrador para validar.' });
        }

        const provider = resolveAIProvider();
        const validation = await runDocumentValidation(provider, {
          draftText,
          docType: String(docType),
          materia: String(materia),
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId,
        });

        let humanReviewItem = null;
        if (submitForHumanReview) {
          humanReviewItem = await createHumanReviewItem(tenantId, {
            title: `${String(docType)} (${String(materia)})`,
            docType: String(docType),
            materia: String(materia),
            expedienteRef: typeof expedienteRef === 'string' ? expedienteRef : undefined,
            sourceAgent: '#20 Legal Document Validator / #11 Drafting',
            riskLevel: validation.missingPlaceholders.length > 0 ? 'alto' : 'medio',
            contentPreview: draftText.slice(0, 2200),
            validationWarnings: [
              ...validation.missingPlaceholders.map((m) => `Campo pendiente: ${m}`),
              ...validation.citationAlerts,
            ],
          });
        }

        await recordAuditEvent(tenantId, {
          actor: `${req.auth!.user.email} · #19/#20 Validación`,
          action: `Validación formal (${validation.scorePct}%) en ${String(docType)}`,
          category: 'validacion',
          materia: String(materia),
          agentsInvoked: ['#20 Legal Document Validator', '#19 Legal Style'],
          expedienteRef: typeof expedienteRef === 'string' ? expedienteRef : undefined,
          sourcesUsed: [],
          verificationStatus:
            validation.missingPlaceholders.length > 0 ? 'con_advertencias' : 'verificado',
          summary: `Puntaje ${validation.scorePct}% · Faltantes: ${validation.missingPlaceholders.length}`,
        });

        return res.json({ ...validation, humanReviewItem });
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );

  app.post(
    '/api/intake/triage',
    requireAuth,
    csrfGuard,
    aiRateLimiter,
    async (req: Request, res: Response) => {
      try {
        const tenantId = req.auth!.tenant.id;
        const {
          description,
          clientName = 'Solicitante',
          clientType = 'Persona Física',
        } = req.body || {};

        if (typeof description !== 'string' || !description.trim()) {
          return res.status(400).json({ error: 'Describe el motivo de la consulta para ejecutar el triage.' });
        }

        const provider = resolveAIProvider();
        const triage = await runClientTriage(provider, {
          description,
          clientName: String(clientName),
          clientType: String(clientType),
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          tenantId,
        });

        await recordAuditEvent(tenantId, {
          actor: `${req.auth!.user.email} · #112/#122/#128 Triage`,
          action: `Triage completado (${triage.materiaRecomendada} · Urgencia: ${triage.urgencia})`,
          category: 'triage',
          materia: triage.materiaRecomendada,
          agentsInvoked: ['#112 Client Intake', '#122 Legal Triage', '#128 Document Collection'],
          sourcesUsed: [],
          verificationStatus: triage.urgencia === 'critica_inmediata' ? 'con_advertencias' : 'verificado',
          summary: triage.resumenEstructurado.slice(0, 150),
        });

        return res.json(triage);
      } catch (err) {
        const formatted = formatProviderErrorResponse(err);
        return res.status(formatted.statusCode).json(formatted.body);
      }
    }
  );

  // ============================================================================
  // COMPUERTA DE REVISIÓN HUMANA (#157), BITÁCORA (#158) Y PRIVACIDAD
  // ============================================================================
  app.get('/api/human-review', requireAuth, async (req: Request, res: Response) => {
    const tenantId = req.auth!.tenant.id;
    return res.json({
      workspaceId: tenantId,
      items: await listHumanReviews(tenantId),
    });
  });

  app.post(
    '/api/human-review',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado', 'asistente']),
    async (req: Request, res: Response) => {
      const tenantId = req.auth!.tenant.id;
      const {
        title,
        docType = 'Documento Jurídico',
        materia = 'Civil',
        expedienteRef,
        sourceAgent = '#11 Legal Drafting',
        riskLevel = 'alto',
        contentPreview = '',
        validationWarnings = [],
      } = req.body || {};

      if (!title || typeof title !== 'string') {
        return res.status(400).json({ error: 'Se requiere título del documento para revisión humana.' });
      }

      const item = await createHumanReviewItem(tenantId, {
        title: title.slice(0, 160),
        docType: String(docType),
        materia: String(materia),
        expedienteRef: typeof expedienteRef === 'string' ? expedienteRef : undefined,
        sourceAgent: String(sourceAgent),
        riskLevel: riskLevel === 'medio' ? 'medio' : 'alto',
        contentPreview: String(contentPreview).slice(0, 4000),
        validationWarnings: Array.isArray(validationWarnings) ? validationWarnings.map(String) : [],
      });

      return res.json({ item });
    }
  );

  app.post(
    '/api/human-review/:id/decision',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado']),
    async (req: Request, res: Response) => {
      const tenantId = req.auth!.tenant.id;
      const { status, reviewerName, reviewerMatricula, decisionNotes } = req.body || {};

      if (status !== 'approved' && status !== 'changes_requested' && status !== 'rejected') {
        return res.status(400).json({ error: 'Estado de decisión inválido (approved, changes_requested o rejected).' });
      }
      if (!reviewerName || typeof reviewerName !== 'string' || !reviewerName.trim()) {
        return res.status(400).json({ error: 'Se requiere el nombre del profesional revisor para aprobar o rechazar.' });
      }

      const existing = await getHumanReviewById(tenantId, req.params.id);
      if (!existing) {
        return res.status(404).json({ error: 'Solicitud de revisión no encontrada en este espacio de trabajo.' });
      }

      const updated = await submitHumanReviewDecision(tenantId, req.params.id, {
        status,
        reviewerUserId: req.auth!.user.id,
        reviewerName: reviewerName.trim(),
        reviewerMatricula: typeof reviewerMatricula === 'string' ? reviewerMatricula : undefined,
        decisionNotes: typeof decisionNotes === 'string' ? decisionNotes : undefined,
      });

      return res.json({ item: updated });
    }
  );

  app.get('/api/audit-trail', requireAuth, async (req: Request, res: Response) => {
    const tenantId = req.auth!.tenant.id;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const materia = typeof req.query.materia === 'string' ? req.query.materia : undefined;
    return res.json({
      workspaceId: tenantId,
      entries: await getAuditTrail(tenantId, { category, materia, limit: 100 }),
    });
  });

  app.get('/api/privacy/compliance', requireAuth, async (req: Request, res: Response) => {
    const tenantId = req.auth!.tenant.id;
    return res.json(await getPrivacyOverview(tenantId));
  });

  app.post(
    '/api/privacy/compliance',
    requireAuth,
    csrfGuard,
    requireRole(['owner', 'admin', 'abogado']),
    async (req: Request, res: Response) => {
      const tenantId = req.auth!.tenant.id;
      const { action } = req.body || {};

      if (action === 'generate_policy') {
        const policyDraft = await generatePrivacyPolicyDraft(
          String(req.body?.organizationName || req.auth!.tenant.name || ''),
          tenantId
        );
        const review = await createHumanReviewItem(tenantId, {
          title: `Aviso de Privacidad (${req.body?.organizationName || req.auth!.tenant.name})`,
          docType: 'Aviso / Política de Privacidad',
          materia: 'Constitucional',
          sourceAgent: '#142 Privacy Policy Agent',
          riskLevel: 'medio',
          contentPreview: policyDraft,
          validationWarnings: [
            'Verificar entrada en vigor oficial y reglamentación de la Ley 7593/2025 en BACN / Gaceta Oficial.',
          ],
        });
        return res.json({ policyDraft, humanReviewItem: review });
      }

      if (action === 'report_incident') {
        const { title, severity = 'media', affectedScope, containmentActions, requiresAuthorityAssessment } = req.body || {};
        if (!title || !affectedScope) {
          return res.status(400).json({ error: 'Se requiere título y alcance afectado para registrar un incidente.' });
        }
        const incident = await addBreachIncident(tenantId, {
          title: String(title).slice(0, 140),
          severity: ['baja', 'media', 'alta', 'critica'].includes(severity) ? severity : 'media',
          affectedScope: String(affectedScope).slice(0, 300),
          containmentActions: String(containmentActions || 'Pendiente de contención inicial'),
          requiresAuthorityAssessment: Boolean(requiresAuthorityAssessment),
        });
        return res.json({ incident });
      }

      return res.status(400).json({ error: 'Acción de cumplimiento no soportada.' });
    }
  );

  // Manejador de errores de JSON malformado o no capturados en /api
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError) {
      return res.status(400).json({ error: 'Cuerpo JSON malformado.', code: 'INVALID_JSON' });
    }
    return res.status(500).json({ error: 'Error interno del servidor.', code: 'INTERNAL_ERROR' });
  });

  return app;
}

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const app = createApp();
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LexIAParaguay Server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.LEXIA_NO_LISTEN !== 'true') {
  void startServer();
}
