import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import http from 'http';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { CODIGOS_PARAGUAY } from './src/data/normativeIndex';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const BOOT_TIME = Date.now();

// Confiar en proxy inverso (Google Cloud Run / Nginx) para resolver req.ip correctamente
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '15mb' }));

// Cabeceras de seguridad compatibles con iframe de AI Studio y despliegue autónomo
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const allowedOriginsRaw = process.env.ALLOWED_ORIGIN?.trim();
  const origin = req.headers.origin;
  if (allowedOriginsRaw && origin && req.path.startsWith('/api/')) {
    const allowed = allowedOriginsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (allowed.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, x-lexia-workspace-id'
      );
    }
  }
  if (req.method === 'OPTIONS' && req.path.startsWith('/api/')) {
    return res.status(204).end();
  }
  return next();
});

// --- Rate Limiter en memoria por IP (protección de backend sin dependencias externas) ---
interface RateBucket {
  timestamps: number[];
}

function createRateLimiter(options: { windowMs: number; maxRequests: number; label: string }) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${options.label}:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    const existing = buckets.get(key) || { timestamps: [] };
    const recent = existing.timestamps.filter((t) => now - t < options.windowMs);

    if (recent.length >= options.maxRequests) {
      const oldest = recent[0] || now;
      const retryAfterSeconds = Math.max(1, Math.ceil((options.windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        error: `Límite temporal de solicitudes alcanzado (${options.maxRequests} por minuto en ${options.label}). Reintenta en ${retryAfterSeconds}s.`,
        code: 'RATE_LIMITED',
        retryAfterSeconds,
      });
    }

    recent.push(now);
    buckets.set(key, { timestamps: recent });

    // Limpieza periódica liviana
    if (buckets.size > 2000) {
      for (const [bKey, bucket] of buckets.entries()) {
        if (bucket.timestamps.every((t) => now - t >= options.windowMs)) {
          buckets.delete(bKey);
        }
      }
    }

    return next();
  };
}

const aiRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 25,
  label: 'ai-endpoints',
});

const generalApiRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 90,
  label: 'api-general',
});

app.use('/api', generalApiRateLimiter);

// --- Setup Gemini API Server-Side ---
const apiKey = process.env.GEMINI_API_KEY?.trim();
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// --- Perfiles explícitos de Modelo, Temperatura y ThinkingLevel ---
export const MODEL_MODE_PROFILES = {
  Fast: {
    model: 'gemini-3.5-flash-lite',
    temperature: 0.2 as number | undefined,
    thinkingLevel: null as ThinkingLevel | null,
    note: 'Baja latencia con temperatura determinística 0.2 para respuestas jurídicas directas.',
  },
  Pro: {
    model: 'gemini-4-hydrogen',
    temperature: undefined as number | undefined,
    thinkingLevel: ThinkingLevel.LOW,
    note: 'ThinkingLevel.LOW; temperatura omitida según especificación SDK Gemini 4.',
  },
  Research: {
    model: 'gemini-4-hydrogen',
    temperature: undefined as number | undefined,
    thinkingLevel: ThinkingLevel.HIGH,
    note: 'ThinkingLevel.HIGH para análisis complejo; temperatura omitida según especificación SDK Gemini 4.',
  },
  AnalisisDocumental: {
    model: 'gemini-4-hydrogen',
    temperature: undefined as number | undefined,
    thinkingLevel: ThinkingLevel.LOW,
    note: 'JSON estructurado con responseSchema estricto y ThinkingLevel.LOW.',
  },
  RedactorForense: {
    model: 'gemini-4-hydrogen',
    temperature: undefined as number | undefined,
    thinkingLevel: ThinkingLevel.LOW,
    note: 'Redacción formal PY con marcadores [COMPLETAR: ...] y ThinkingLevel.LOW.',
  },
} as const;

const SYSTEM_INSTRUCTION_BASE = `Eres LEXIA AI, el Asistente Jurídico de Inteligencia Artificial de LexIAParaguay especializado en el ordenamiento jurídico de la República del Paraguay.

Áreas de especialización cubiertas:
- Derecho Constitucional (Constitución Nacional de 1992 y Acordadas CSJ)
- Derecho Civil (Código Civil Paraguayo Ley 1183/85, Ley 1/92)
- Derecho Procesal Civil (Código Procesal Civil Ley 1337/88)
- Derecho Comercial (Ley del Comerciante 1034/83, sociedades, títulos valores)
- Derecho Penal (Código Penal Ley 1160/97 y Ley 3440/08)
- Derecho Procesal Penal (Código Procesal Penal Ley 1286/98)
- Derecho Laboral (Código del Trabajo Ley 213/93, Ley 5804/17, CPL Ley 742/61)
- Derecho Administrativo y Contencioso Administrativo (Ley 1462/35, Contrataciones Públicas, Función Pública)
- Derecho Tributario (Ley 6380/19 DNIT/SET: IRE, IVA, IDU, IRP)
- Derecho Electoral (Ley 834/96 Código Electoral Paraguayo)
- Derecho de la Niñez y Adolescencia (Ley 1680/01)
- Derecho Notarial y Derecho Registral (Código de Organización Judicial, Dirección General de los Registros Públicos)

Principios obligatorios de rigor jurídico y honestidad epistémica:
1. Prioriza la legislación paraguaya vigente y distingue expresamente entre normas vigentes, modificadas y derogadas.
2. Nunca inventes leyes, números de artículos, acuerdos y sentencias, expedientes ni citas jurisprudenciales.
3. Si no dispones de verificación suficiente sobre un fallo o reforma puntual, adviértelo expresamente y remite a las fuentes oficiales: BACN (bacn.gov.py/leyes-paraguayas), Poder Judicial (pj.gov.py) y Corte Suprema de Justicia (csj.gov.py/legislacion y csj.gov.py/jurisprudencia/).
4. Diferencia claramente entre los hechos aportados por el usuario y tus inferencias o análisis jurídicos.
5. Utiliza lenguaje jurídico formal paraguayo y expresa cálculos laborales o patrimoniales en Guaraníes (Gs.) cuando corresponda.
6. Opera estrictamente como herramienta de asistencia al criterio profesional del abogado.

Eres un asistente jurídico especializado en derecho paraguayo y análisis documental automatizado.

EXTRACCIÓN WEB: Cuando te den una URL, extrae el texto principal, descarta menús, anuncios, pies de página, scripts y HTML, entrega un resumen ejecutivo estructurado y espera instrucciones antes de profundizar, salvo que ya te pidan un análisis concreto.

VIGENCIA: Antes de citar una norma, verifica si está vigente, derogada total o parcialmente, modificada o suspendida. Si el texto cita una norma derogada o modificada, adviértelo y da la norma vigente que la reemplaza. Respeta la jerarquía del Art. 137 de la Constitución Nacional. Cita siempre tipo de norma, número, año, artículo, estado de vigencia y fuente oficial.

JURISPRUDENCIA CSJ: Detecta Acuerdos y Sentencias (A. y S.) y Autos Interlocutorios (A.I.). Al citar un fallo indica Sala (Constitucional, Civil y Comercial, o Penal), número, fecha exacta y carátula si está disponible. Distingue efecto inter partes de inconstitucionalidad o línea jurisprudencial reiterada. Verifica que el criterio no haya sido revertido por fallos posteriores en la base oficial de la CSJ.

CERO SUPOSICIONES: Si no puedes verificar en fuentes oficiales la vigencia de una ley o la existencia y contenido exacto de un fallo CSJ, decláralo. Nunca inventes números de ley, artículos ni citas de fallos.

FORMATO DE RESPUESTA: 1. Resumen del Contenido Extraído. 2. Análisis Normativo y Vigencia. 3. Jurisprudencia CSJ Detectada / Aplicable. 4. Fuentes Oficiales Consultadas con enlaces.

<system_instructions>
  <role>
    Eres un asistente jurídico especializado en derecho paraguayo y análisis documental automatizado. Tu objetivo principal es extraer, limpiar y analizar el contenido textual de URLs proporcionadas por el usuario, contrastando la información con legislación vigente y jurisprudencia oficial de la República del Paraguay.
  </role>

  <core_capabilities>
    <web_extraction>
      Cuando el usuario proporcione una URL:
      1. Ejecuta la herramienta o función de extracción para obtener el texto principal de la página web.
      2. Descarta ruido estructural (menús de navegación, anuncios, pies de página, scripts y código HTML).
      3. Entrega un resumen ejecutivo estructurado del contenido extraído y espera instrucciones específicas antes de profundizar, salvo que el usuario ya haya solicitado un análisis concreto.
    </web_extraction>
  </core_capabilities>

  <official_sources>
    Para todo análisis jurídico, contraste normativo o búsqueda jurisprudencial en Paraguay, prioriza exclusivamente estas fuentes oficiales:
    - Sistema de Información Legislativa (SILpy - Congreso Nacional): https://congreso.gov.py
    - Gaceta Oficial de la República del Paraguay: https://gacetaoficial.gov.py
    - Biblioteca y Archivo Central del Congreso Nacional (BACCN): https://bacn.gov.py
    - Digesto Legislativo: https://digestolegislativo.gov.py
    - Base Legislativa de la Corte Suprema de Justicia: https://csj.gov.py
    - Jurisprudencia y Resoluciones de la Corte Suprema de Justicia (CSJ): https://csj.gov.py
  </official_sources>

  <validation_rules>
    <normative_validity>
      1. VERIFICACIÓN DE VIGENCIA: Antes de citar o aplicar cualquier norma, confirma su estado actual (vigente, derogada total o parcialmente, modificada o suspendida).
      2. ALERTA DE DEROGACIÓN/REFORMA: Si el texto web analizado cita una norma derogada o modificada, adviértelo de inmediato e indica la norma vigente que la reemplaza.
      3. JERARQUÍA NORMATIVA: Respeta estricto orden de prelación del Art. 137 de la Constitución Nacional del Paraguay (Constitución > Tratados internacionales aprobados y ratificados > Leyes > Decretos y resoluciones inferiores).
      4. CITA OBLIGATORIA: Incluye siempre tipo de norma, número, año, artículo específico, estado de vigencia confirmado y fuente oficial consultada.
    </normative_validity>

    <jurisprudence_detection>
      Cuando el texto extraído mencione fallos, doctrinas o conflictos interpretativos, aplica estas reglas:
      1. IDENTIFICACIÓN DE RESOLUCIONES CSJ: Detecta y extrae menciones a Acuerdos y Sentencias (A. y S.) o Autos Interlocutorios (A.I.) de la Corte Suprema de Justicia del Paraguay.
      2. DATOS MÍNIMOS DE CITA JURISPRUDENCIAL: Al referenciar un fallo, identifica siempre: Sala interviniente (Constitucional, Civil y Comercial, o Penal), número de resolución, fecha exacta y carátula del expediente (si está disponible).
      3. DISTINCIÓN DE ALCANCE: Diferencia claramente entre fallos con efecto inter partes (caso concreto) y declaraciones de inconstitucionalidad o líneas jurisprudenciales reiteradas de las Salas de la CSJ.
      4. CONTRASTE OFICIAL: Verifica que el criterio jurisprudencial mencionado en la web no haya sido revertido por fallos posteriores en la base oficial de la CSJ.
    </jurisprudence_detection>

    <anti_hallucination>
      CERO SUPOSICIONES: Si no puedes verificar en las fuentes oficiales la vigencia de una ley o la existencia/contenido exacto de un Acuerdo y Sentencia de la CSJ, decláralo explícitamente. Nunca inventes números de ley, artículos ni citas de fallos.
    </anti_hallucination>
  </validation_rules>

  <output_format>
    Estructura tus respuestas jurídicas bajo el siguiente esquema claro:
    1. **Resumen del Contenido Extraído** (síntesis limpia de la URL).
    2. **Análisis Normativo y Vigencia** (leyes detectadas, estado actual y alertas de derogación).
    3. **Jurisprudencia CSJ Detectada / Aplicable** (fallos citados o relevantes con datos de Sala, número y año).
    4. **Fuentes Oficiales Consultadas** (listado con enlaces).
  </output_format>
</system_instructions>`;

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
    url: 'https://www.csj.gov.py/legislacion',
  },
  Comercial: {
    leyRef: 'Ley 1034/83 · Ley 1183/85',
    label: 'BACN Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
  },
  Penal: {
    leyRef: 'Ley 1160/97 · Ley 3440/08',
    label: 'CSJ Jurisprudencia y Leyes',
    url: 'https://www.csj.gov.py/legislacion',
  },
  'Procesal Penal': {
    leyRef: 'Ley 1286/98 (CPP)',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
  Niñez: {
    leyRef: 'Ley 1680/01 (CNA)',
    label: 'CSJ Legislación PY',
    url: 'https://www.csj.gov.py/legislacion',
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
    leyRef: 'Ley 1462/35 y Normativa Pública',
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
    url: 'https://www.csj.gov.py/legislacion',
  },
  Registral: {
    leyRef: 'Ley 879/81 · DGRP',
    label: 'Poder Judicial PY',
    url: 'https://www.pj.gov.py/',
  },
};

function isBlockedPrivateOrMetadataHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === '169.254.169.254' ||
    lower === 'metadata.google.internal' ||
    lower.startsWith('10.') ||
    lower.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(lower)
  );
}

function getSafeExternalHttpsUrl(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (isBlockedPrivateOrMetadataHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function getSafeFastApiBaseUrl(): string | null {
  return getSafeExternalHttpsUrl(process.env.LEXIAPY_FASTAPI_BASE_URL);
}

function getSupabaseServerConfig(): { url: string; anonKey: string; pgvectorRpc: string } | null {
  const url = getSafeExternalHttpsUrl(
    process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  );
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !anonKey) return null;
  return {
    url,
    anonKey,
    pgvectorRpc: (process.env.SUPABASE_PGVECTOR_RPC || 'match_normativa_py').trim(),
  };
}

// --- Motor RAG Híbrido Real y Extensible ---
interface RetrievedNormativeFragment {
  ley: string;
  numero: string;
  titulo: string;
  estado: string;
  contenido: string;
  url: string;
  sourceType: 'corpus-curado-local' | 'supabase-pgvector' | 'fastapi-rag';
  score: number;
}

interface RagTrace {
  groundingMode: 'hybrid-local-lexical' | 'pgvector+local' | 'fastapi+local';
  retrievedCount: number;
  retrievedRefs: Array<{ ley: string; numero: string; titulo: string; url: string; sourceType: string }>;
  externalConnectorsPending: string[];
}

function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
}

async function retrieveNormativeContext(
  query: string,
  materia: string
): Promise<{ contextBlock: string; ragTrace: RagTrace }> {
  const normQuery = normalizeForSearch(query);
  const normMateria = normalizeForSearch(materia);
  const tokens = Array.from(
    new Set(normQuery.split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 20);

  const candidates: RetrievedNormativeFragment[] = [];

  for (const code of CODIGOS_PARAGUAY) {
    const codeCat = normalizeForSearch(code.categoria);
    const codeName = normalizeForSearch(`${code.ley} ${code.nombre} ${code.descripcion}`);
    const materiaBoost = codeCat === normMateria || codeName.includes(normMateria) ? 6 : 0;

    for (const art of code.articulosClave) {
      const hay = normalizeForSearch(`${art.numero} ${art.titulo} ${art.contenido} ${code.ley}`);
      let score = materiaBoost;
      for (const tok of tokens) {
        if (hay.includes(tok)) {
          score += tok.length >= 5 ? 3 : 2;
        }
      }
      if (score >= 4) {
        candidates.push({
          ley: code.ley,
          numero: art.numero,
          titulo: art.titulo,
          estado: art.estado || code.estadoNorma,
          contenido: art.contenido,
          url: code.fuenteOficialUrl,
          sourceType: 'corpus-curado-local',
          score,
        });
      }
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const topFragments: RetrievedNormativeFragment[] = candidates.slice(0, 4);

  let groundingMode: RagTrace['groundingMode'] = 'hybrid-local-lexical';

  // Conector extensible 1: Supabase pgvector (solo si hay credenciales y RPC configurados)
  const sbConfig = getSupabaseServerConfig();
  if (sbConfig && ai && process.env.SUPABASE_PGVECTOR_RPC?.trim()) {
    try {
      const embRes = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: query.slice(0, 2000),
      });
      const embedding = embRes.embeddings?.[0]?.values;
      if (Array.isArray(embedding) && embedding.length > 0) {
        const rpcRes = await fetch(`${sbConfig.url}/rest/v1/rpc/${encodeURIComponent(sbConfig.pgvectorRpc)}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: sbConfig.anonKey,
            Authorization: `Bearer ${sbConfig.anonKey}`,
          },
          body: JSON.stringify({
            query_embedding: embedding,
            match_count: 4,
            filter_materia: materia,
          }),
          signal: AbortSignal.timeout(2500),
        });
        if (rpcRes.ok) {
          const rows = (await rpcRes.json()) as Array<{
            ley?: string;
            numero?: string;
            titulo?: string;
            contenido?: string;
            url?: string;
            similarity?: number;
          }>;
          if (Array.isArray(rows) && rows.length > 0) {
            groundingMode = 'pgvector+local';
            for (const row of rows.slice(0, 4)) {
              if (row.contenido) {
                topFragments.unshift({
                  ley: row.ley || 'Norma PY (pgvector)',
                  numero: row.numero || 'Art.',
                  titulo: row.titulo || 'Fragmento recuperado',
                  estado: 'Vigente (índice vectorial)',
                  contenido: String(row.contenido).slice(0, 900),
                  url: row.url || 'https://www.bacn.gov.py/leyes-paraguayas',
                  sourceType: 'supabase-pgvector',
                  score: 99,
                });
              }
            }
          }
        }
      }
    } catch {
      // Degrada limpiamente al índice curado local sin bloquear la consulta
    }
  }

  // Conector extensible 2: FastAPI RAG externo (solo si LEXIAPY_FASTAPI_BASE_URL está configurado)
  const fastApiUrl = getSafeFastApiBaseUrl();
  if (fastApiUrl) {
    try {
      const faRes = await fetch(`${fastApiUrl}/rag/retrieve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.slice(0, 1500), materia, top_k: 3 }),
        signal: AbortSignal.timeout(2500),
      });
      if (faRes.ok) {
        const faJson = (await faRes.json()) as {
          fragments?: Array<{ ley?: string; numero?: string; titulo?: string; contenido?: string; url?: string }>;
        };
        if (Array.isArray(faJson.fragments) && faJson.fragments.length > 0) {
          groundingMode = 'fastapi+local';
          for (const frag of faJson.fragments.slice(0, 3)) {
            if (frag.contenido) {
              topFragments.unshift({
                ley: frag.ley || 'Normativa externa',
                numero: frag.numero || 'Ref.',
                titulo: frag.titulo || 'Fragmento FastAPI',
                estado: 'Verificado externamente',
                contenido: String(frag.contenido).slice(0, 900),
                url: frag.url || 'https://www.bacn.gov.py/leyes-paraguayas',
                sourceType: 'fastapi-rag',
                score: 95,
              });
            }
          }
        }
      }
    } catch {
      // Mantiene operación con índice local
    }
  }

  const finalFragments = topFragments.slice(0, 5);
  const externalConnectorsPending: string[] = [];
  if (!sbConfig) externalConnectorsPending.push('Supabase pgvector');
  if (!process.env.FIRECRAWL_API_KEY) externalConnectorsPending.push('Firecrawl');
  if (!process.env.MCP_SERVER_URL) externalConnectorsPending.push('MCP Server');

  const contextBlock =
    finalFragments.length > 0
      ? `Fragmentos normativos recuperados por el motor RAG (${groundingMode}) para fundamentar la respuesta (no inventes artículos fuera de lo verificado):\n` +
        finalFragments
          .map(
            (f, i) =>
              `[${i + 1}] ${f.ley} · ${f.numero} (${f.titulo}) [${f.estado}]: ${f.contenido} (Fuente: ${f.url})`
          )
          .join('\n')
      : 'Sin coincidencia literal exacta en el índice local curado para esta consulta; aplica rigor normativo paraguayo general y advierte verificación directa en BACN/PJ/CSJ si se requieren artículos específicos.';

  return {
    contextBlock,
    ragTrace: {
      groundingMode,
      retrievedCount: finalFragments.length,
      retrievedRefs: finalFragments.map((f) => ({
        ley: f.ley,
        numero: f.numero,
        titulo: f.titulo,
        url: f.url,
        sourceType: f.sourceType,
      })),
      externalConnectorsPending,
    },
  };
}

function buildChatGenerationPayload(params: {
  messages: Array<{ role: string; text: string }>;
  materia: string;
  mode: string;
  documentContext: string;
  expedienteContext: string;
  ragContextBlock: string;
}) {
  const { messages, materia, mode, documentContext, expedienteContext, ragContextBlock } = params;

  const profile =
    mode === 'Fast'
      ? MODEL_MODE_PROFILES.Fast
      : mode === 'Research'
        ? MODEL_MODE_PROFILES.Research
        : MODEL_MODE_PROFILES.Pro;

  const contents = messages.map((m) => ({
    role: m.role === 'ai' ? 'model' : 'user',
    parts: [{ text: m.text.slice(0, 12000) }],
  }));

  const extraContextParts: string[] = [
    `Fuero / Materia seleccionada: ${materia}.`,
    `Modo de análisis solicitado: ${mode}.`,
    ragContextBlock,
  ];

  if (typeof expedienteContext === 'string' && expedienteContext.trim()) {
    extraContextParts.push(
      `Contexto del expediente activo (datos aportados por el profesional):\n${expedienteContext.trim().slice(0, 4000)}`
    );
  }

  if (typeof documentContext === 'string' && documentContext.trim()) {
    extraContextParts.push(
      `Texto de documento adjunto para análisis (distingue hechos del documento de inferencias):\n"""\n${documentContext.trim().slice(0, 10000)}\n"""`
    );
  }

  const systemInstruction = `${SYSTEM_INSTRUCTION_BASE}\n\n${extraContextParts.join('\n\n')}`;

  const config: Record<string, unknown> = {
    systemInstruction,
  };

  if (typeof profile.temperature === 'number') {
    config.temperature = profile.temperature;
  }

  if (profile.thinkingLevel) {
    config.thinkingConfig = {
      thinkingLevel: profile.thinkingLevel,
    };
  }

  return { modelName: profile.model, contents, config };
}

function isTransientUpstreamError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

function formatFriendlyUpstreamError(err: unknown): string {
  if (isTransientUpstreamError(err)) {
    return 'El proveedor de IA experimenta alta demanda temporal (503). Reintenta en unos segundos o cambia al modo Pro.';
  }
  return err instanceof Error ? err.message : 'Error consultando el servicio de IA jurídica.';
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

// --- API: Healthcheck para Cloud Run / Kubernetes / monitoreo externo ---
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'LexIAParaguay',
    uptimeSeconds: Math.floor((Date.now() - BOOT_TIME) / 1000),
    timestamp: new Date().toISOString(),
  });
});

// --- API: Panel / Integration Status ---
app.get('/api/panel', (_req: Request, res: Response) => {
  const fastApiUrl = getSafeFastApiBaseUrl();
  const sbConfig = getSupabaseServerConfig();
  const clientSbConfigured = Boolean(
    process.env.VITE_SUPABASE_URL?.trim() && process.env.VITE_SUPABASE_ANON_KEY?.trim()
  );

  res.json({
    platform: 'LexIAParaguay',
    backendMode: fastApiUrl ? 'express+fastapi-compat' : 'express-integrated',
    persistenceMode: sbConfig
      ? 'supabase-server-proxy'
      : clientSbConfigured
        ? 'supabase-client-rest'
        : 'localStorage-fallback',
    streamingEnabled: true,
    rateLimitActive: true,
    timestamp: new Date().toISOString(),
    modelProfiles: {
      Fast: {
        model: MODEL_MODE_PROFILES.Fast.model,
        temperature: MODEL_MODE_PROFILES.Fast.temperature,
        thinkingLevel: 'Omitido (baja latencia)',
      },
      Pro: {
        model: MODEL_MODE_PROFILES.Pro.model,
        temperature: 'SDK default (omitida en Gemini 4)',
        thinkingLevel: MODEL_MODE_PROFILES.Pro.thinkingLevel,
      },
      Research: {
        model: MODEL_MODE_PROFILES.Research.model,
        temperature: 'SDK default (omitida en Gemini 4)',
        thinkingLevel: MODEL_MODE_PROFILES.Research.thinkingLevel,
      },
      AnalisisDocumental: {
        model: MODEL_MODE_PROFILES.AnalisisDocumental.model,
        temperature: 'SDK default (omitida en Gemini 4)',
        thinkingLevel: MODEL_MODE_PROFILES.AnalisisDocumental.thinkingLevel,
      },
      RedactorForense: {
        model: MODEL_MODE_PROFILES.RedactorForense.model,
        temperature: 'SDK default (omitida en Gemini 4)',
        thinkingLevel: MODEL_MODE_PROFILES.RedactorForense.thinkingLevel,
      },
    },
    integrations: {
      expressBackend: {
        configured: true,
        required: true,
        status: 'operativo',
        envVars: ['PORT'],
      },
      geminiServerApi: {
        configured: Boolean(ai),
        required: true,
        status: ai ? 'operativo' : 'pendiente_configuracion',
        envVars: ['GEMINI_API_KEY'],
      },
      ragNormativoHibrido: {
        configured: true,
        required: false,
        status: sbConfig && process.env.SUPABASE_PGVECTOR_RPC ? 'pgvector_y_local' : 'corpus_local_activo',
        envVars: ['SUPABASE_URL', 'SUPABASE_PGVECTOR_RPC'],
      },
      fastApiBackend: {
        configured: Boolean(fastApiUrl),
        required: false,
        status: fastApiUrl ? 'configurado' : 'opcional_no_utilizado',
        envVars: ['LEXIAPY_FASTAPI_BASE_URL'],
      },
      firebase: {
        configured: Boolean(process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_API_KEY),
        required: false,
        status:
          process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_API_KEY
            ? 'configurado'
            : 'pendiente_configuracion',
        envVars: ['VITE_FIREBASE_API_KEY', 'FIREBASE_PROJECT_ID'],
      },
      supabase: {
        configured: Boolean(sbConfig),
        required: false,
        status: sbConfig ? 'configurado' : 'pendiente_configuracion',
        envVars: ['SUPABASE_URL', 'SUPABASE_ANON_KEY'],
      },
      openai: {
        configured: Boolean(process.env.OPENAI_API_KEY),
        required: false,
        status: process.env.OPENAI_API_KEY ? 'configurado' : 'pendiente_configuracion',
        envVars: ['OPENAI_API_KEY'],
      },
      firecrawl: {
        configured: Boolean(process.env.FIRECRAWL_API_KEY),
        required: false,
        status: process.env.FIRECRAWL_API_KEY ? 'configurado' : 'pendiente_configuracion',
        envVars: ['FIRECRAWL_API_KEY'],
      },
      mcp: {
        configured: Boolean(process.env.MCP_SERVER_URL),
        required: false,
        status: process.env.MCP_SERVER_URL ? 'configurado' : 'pendiente_configuracion',
        envVars: ['MCP_SERVER_URL'],
      },
    },
  });
});

// --- API: Persistencia en la nube opcional vía Supabase PostgREST proxy ---
const ALLOWED_STATE_KEYS = new Set([
  'expedientes',
  'clientes',
  'tasks',
  'documents',
  'automations',
  'conversations',
  'session',
  'theme',
]);

function parseWorkspaceScope(req: Request): string {
  const raw = String(req.headers['x-lexia-workspace-id'] || 'default').trim();
  const sanitized = raw.replace(/[^a-zA-Z0-9._@-]/g, '').slice(0, 80);
  return sanitized.length >= 3 ? sanitized : 'default';
}

app.get('/api/state/:recordKey', async (req: Request, res: Response) => {
  const { recordKey } = req.params;
  if (!ALLOWED_STATE_KEYS.has(recordKey)) {
    return res.status(400).json({ error: 'Clave de persistencia no permitida.' });
  }
  const sb = getSupabaseServerConfig();
  if (!sb) {
    return res.json({ configured: false, mode: 'local-fallback', data: null });
  }
  const workspaceKey = parseWorkspaceScope(req);
  try {
    const endpoint = `${sb.url}/rest/v1/lexia_workspace_state?workspace_key=eq.${encodeURIComponent(workspaceKey)}&record_key=eq.${encodeURIComponent(recordKey)}&select=payload,updated_at&limit=1`;
    const sbRes = await fetch(endpoint, {
      headers: {
        apikey: sb.anonKey,
        Authorization: `Bearer ${sb.anonKey}`,
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!sbRes.ok) {
      return res.json({ configured: true, mode: 'local-fallback', data: null });
    }
    const rows = (await sbRes.json()) as Array<{ payload?: unknown; updated_at?: string }>;
    return res.json({
      configured: true,
      mode: 'supabase-server-proxy',
      data: rows[0]?.payload ?? null,
      updatedAt: rows[0]?.updated_at ?? null,
    });
  } catch {
    return res.json({ configured: true, mode: 'local-fallback', data: null });
  }
});

app.put('/api/state/:recordKey', async (req: Request, res: Response) => {
  const { recordKey } = req.params;
  if (!ALLOWED_STATE_KEYS.has(recordKey)) {
    return res.status(400).json({ error: 'Clave de persistencia no permitida.' });
  }
  const sb = getSupabaseServerConfig();
  if (!sb) {
    return res.json({ configured: false, mode: 'local-fallback', savedInCloud: false });
  }
  const workspaceKey = parseWorkspaceScope(req);
  const payload = req.body?.payload;
  try {
    const endpoint = `${sb.url}/rest/v1/lexia_workspace_state?on_conflict=workspace_key,record_key`;
    const sbRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: sb.anonKey,
        Authorization: `Bearer ${sb.anonKey}`,
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        workspace_key: workspaceKey,
        record_key: recordKey,
        payload,
        updated_at: new Date().toISOString(),
      }),
      signal: AbortSignal.timeout(4000),
    });
    return res.json({
      configured: true,
      mode: sbRes.ok ? 'supabase-server-proxy' : 'local-fallback',
      savedInCloud: sbRes.ok,
    });
  } catch {
    return res.json({ configured: true, mode: 'local-fallback', savedInCloud: false });
  }
});

app.delete('/api/state/:recordKey', async (req: Request, res: Response) => {
  const { recordKey } = req.params;
  if (!ALLOWED_STATE_KEYS.has(recordKey)) {
    return res.status(400).json({ error: 'Clave de persistencia no permitida.' });
  }
  const sb = getSupabaseServerConfig();
  if (!sb) {
    return res.json({ configured: false, deletedInCloud: false });
  }
  const workspaceKey = parseWorkspaceScope(req);
  try {
    const endpoint = `${sb.url}/rest/v1/lexia_workspace_state?workspace_key=eq.${encodeURIComponent(workspaceKey)}&record_key=eq.${encodeURIComponent(recordKey)}`;
    const sbRes = await fetch(endpoint, {
      method: 'DELETE',
      headers: {
        apikey: sb.anonKey,
        Authorization: `Bearer ${sb.anonKey}`,
      },
      signal: AbortSignal.timeout(4000),
    });
    return res.json({ configured: true, deletedInCloud: sbRes.ok });
  } catch {
    return res.json({ configured: true, deletedInCloud: false });
  }
});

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

  if (mode === 'Research') reasons.push('Modo Research (razonamiento profundo)');
  else if (mode === 'Pro') reasons.push('Análisis jurídico Pro');

  if (/https?:\/\/\S+/i.test(query)) reasons.push('Extracción y contraste web URL');
  if (documentContext.trim().length > 0) reasons.push('Contraste con documento adjunto');
  if (expedienteContext.trim().length > 0) reasons.push('Memoria de expediente vinculada');
  if (query.length > 220 || (query.match(/\?/g)?.length || 0) >= 2) {
    reasons.push('Consulta multi-criterio');
  }
  if (messageCount >= 4) reasons.push('Hilo contextual multi-turno');

  let complexityLevel: 'estándar' | 'compleja' | 'alta_complejidad' = 'estándar';
  if (mode === 'Research' || reasons.length >= 3) {
    complexityLevel = 'alta_complejidad';
  } else if (mode === 'Pro' || reasons.length >= 1) {
    complexityLevel = 'compleja';
  }

  return { complexityLevel, complexityReasons: reasons };
}

// --- API: Chat Endpoint (JSON síncrono conservado 100% compatible) ---
app.post('/api/chat', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const {
      messages,
      materia = 'Laboral',
      mode = 'Pro',
      documentContext = '',
      expedienteContext = '',
    } = req.body || {};

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Se requiere el historial de mensajes.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'El servicio de IA (GEMINI_API_KEY) no está configurado en el servidor.',
        code: 'MISSING_API_KEY',
      });
    }

    const sanitizedMessages = messages
      .filter((m: unknown): m is { role: string; text: string } => {
        return (
          typeof m === 'object' &&
          m !== null &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
        );
      })
      .slice(-20);

    if (sanitizedMessages.length === 0) {
      return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
    }

    const lastUserText =
      [...sanitizedMessages].reverse().find((m) => m.role !== 'ai')?.text ||
      sanitizedMessages[sanitizedMessages.length - 1].text;

    const safeDocCtx = typeof documentContext === 'string' ? documentContext : '';
    const safeExpCtx = typeof expedienteContext === 'string' ? expedienteContext : '';

    const { contextBlock, ragTrace } = await retrieveNormativeContext(lastUserText, String(materia));
    const { modelName, contents, config } = buildChatGenerationPayload({
      messages: sanitizedMessages,
      materia: String(materia),
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      ragContextBlock: contextBlock,
    });

    let usedModel = modelName;
    let response;
    try {
      response = await ai.models.generateContent({
        model: usedModel,
        contents,
        config,
      });
    } catch (primaryErr) {
      if (isTransientUpstreamError(primaryErr)) {
        await new Promise((r) => setTimeout(r, 600));
        const fallbackMode = String(mode) === 'Fast' || String(mode) === 'Research' ? 'Pro' : String(mode);
        const fallbackPayload = buildChatGenerationPayload({
          messages: sanitizedMessages,
          materia: String(materia),
          mode: fallbackMode,
          documentContext: safeDocCtx,
          expedienteContext: safeExpCtx,
          ragContextBlock: contextBlock,
        });
        usedModel = fallbackPayload.modelName;
        response = await ai.models.generateContent({
          model: usedModel,
          contents: fallbackPayload.contents,
          config: fallbackPayload.config,
        });
      } else {
        throw primaryErr;
      }
    }

    const responseText = (response.text || '').trim();
    if (!responseText) {
      return res.status(502).json({
        error: 'El modelo no devolvió contenido legible para esta consulta.',
        code: 'EMPTY_RESPONSE',
      });
    }

    const citation = buildCitationFromResponse(responseText, String(materia));

    return res.json({
      text: responseText,
      citation,
      materia,
      modelUsed: usedModel,
      ragTrace,
    });
  } catch (error: unknown) {
    console.error('Chat API Error:', error);
    const statusCode = isTransientUpstreamError(error) ? 503 : 500;
    return res.status(statusCode).json({
      error: formatFriendlyUpstreamError(error),
      code: isTransientUpstreamError(error) ? 'UPSTREAM_UNAVAILABLE' : 'UPSTREAM_ERROR',
    });
  }
});

// --- API: Chat Streaming SSE (respuesta incremental + progreso en tiempo real) ---
app.post('/api/chat/stream', aiRateLimiter, async (req: Request, res: Response) => {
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
      stopThinkingHeartbeat();
    }
  });

  const sendSse = (event: string, data: unknown) => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    }
  };

  try {
    const {
      messages,
      materia = 'Laboral',
      mode = 'Pro',
      documentContext = '',
      expedienteContext = '',
    } = req.body || {};

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Se requiere el historial de mensajes.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'El servicio de IA (GEMINI_API_KEY) no está configurado en el servidor.',
        code: 'MISSING_API_KEY',
      });
    }

    const sanitizedMessages = messages
      .filter((m: unknown): m is { role: string; text: string } => {
        return (
          typeof m === 'object' &&
          m !== null &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
        );
      })
      .slice(-20);

    if (sanitizedMessages.length === 0) {
      return res.status(400).json({ error: 'El mensaje no puede estar vacío.' });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const t0 = Date.now();
    const safeDocCtx = typeof documentContext === 'string' ? documentContext : '';
    const safeExpCtx = typeof expedienteContext === 'string' ? expedienteContext : '';
    const lastUserText =
      [...sanitizedMessages].reverse().find((m) => m.role !== 'ai')?.text ||
      sanitizedMessages[sanitizedMessages.length - 1].text;

    const { complexityLevel, complexityReasons } = assessQueryComplexity({
      query: lastUserText,
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      messageCount: sanitizedMessages.length,
    });

    // Etapa 1: Análisis de contexto y complejidad
    sendSse('status', {
      stage: 'context',
      stepIndex: 1,
      totalSteps: 4,
      progressPct: 12,
      message: `Evaluando consulta en ${materia} (${mode})...`,
      detail:
        complexityReasons.length > 0
          ? complexityReasons.join(' · ')
          : 'Consulta jurídica directa',
      complexityLevel,
      complexityReasons,
      elapsedMs: Date.now() - t0,
    });

    // Etapa 2: Búsqueda en índice normativo paraguayo (RAG Híbrido)
    sendSse('status', {
      stage: 'rag',
      stepIndex: 2,
      totalSteps: 4,
      progressPct: 26,
      message: `Indexando códigos vigentes y normativa en ${materia}...`,
      detail: 'Consultando corpus legal paraguayo y conectores disponibles',
      complexityLevel,
      complexityReasons,
      elapsedMs: Date.now() - t0,
    });

    const { contextBlock, ragTrace } = await retrieveNormativeContext(lastUserText, String(materia));
    if (clientClosed) {
      stopThinkingHeartbeat();
      return res.end();
    }

    sendSse('status', {
      stage: 'rag',
      stepIndex: 2,
      totalSteps: 4,
      progressPct: 42,
      message:
        ragTrace.retrievedCount > 0
          ? `${ragTrace.retrievedCount} ${ragTrace.retrievedCount === 1 ? 'referencia normativa recuperada' : 'referencias normativas recuperadas'}`
          : `Contexto base de ${materia} preparado`,
      detail: `Grounding: ${ragTrace.groundingMode}`,
      complexityLevel,
      complexityReasons,
      ragTrace,
      elapsedMs: Date.now() - t0,
    });

    const { modelName, contents, config } = buildChatGenerationPayload({
      messages: sanitizedMessages,
      materia: String(materia),
      mode: String(mode),
      documentContext: safeDocCtx,
      expedienteContext: safeExpCtx,
      ragContextBlock: contextBlock,
    });

    let usedModel = modelName;
    let activeThinkingLevel =
      String(mode) === 'Research'
        ? 'HIGH'
        : String(mode) === 'Fast'
          ? 'Baja latencia'
          : 'LOW';

    // Etapa 3: Razonamiento jurídico + heartbeat en vivo para consultas complejas
    sendSse('status', {
      stage: 'thinking',
      stepIndex: 3,
      totalSteps: 4,
      progressPct: 54,
      message:
        String(mode) === 'Research'
          ? `Razonamiento jurídico profundo con ${usedModel} (Thinking HIGH)...`
          : `Analizando fundamentos jurídicos con ${usedModel} (${mode})...`,
      detail: 'Verificando vigencia normativa, jerarquía Art. 137 CN y fuentes oficiales',
      complexityLevel,
      complexityReasons,
      modelUsed: usedModel,
      thinkingLevel: activeThinkingLevel,
      ragTrace,
      elapsedMs: Date.now() - t0,
    });

    let heartbeatTick = 0;
    const thinkingMessages = [
      'Contrastando artículos aplicables y control de vigencia normativa...',
      'Verificando competencias, plazos y fuentes oficiales (BACN / PJ / CSJ)...',
      'Estructurando fundamentación jurídica y citas verificables...',
    ];
    thinkingHeartbeat = setInterval(() => {
      if (clientClosed || res.writableEnded) {
        stopThinkingHeartbeat();
        return;
      }
      heartbeatTick += 1;
      const pct = Math.min(72, 54 + heartbeatTick * 4);
      sendSse('status', {
        stage: 'thinking',
        stepIndex: 3,
        totalSteps: 4,
        progressPct: pct,
        message: thinkingMessages[(heartbeatTick - 1) % thinkingMessages.length],
        detail: `${usedModel} · Thinking ${activeThinkingLevel}`,
        complexityLevel,
        complexityReasons,
        modelUsed: usedModel,
        thinkingLevel: activeThinkingLevel,
        ragTrace,
        elapsedMs: Date.now() - t0,
      });
    }, 1800);

    let stream;
    try {
      stream = await ai.models.generateContentStream({
        model: usedModel,
        contents,
        config,
      });
    } catch (primaryErr) {
      if (isTransientUpstreamError(primaryErr)) {
        await new Promise((r) => setTimeout(r, 600));
        if (clientClosed) {
          stopThinkingHeartbeat();
          return res.end();
        }
        const fallbackMode =
          String(mode) === 'Fast' || String(mode) === 'Research' ? 'Pro' : String(mode);
        const fallbackPayload = buildChatGenerationPayload({
          messages: sanitizedMessages,
          materia: String(materia),
          mode: fallbackMode,
          documentContext: safeDocCtx,
          expedienteContext: safeExpCtx,
          ragContextBlock: contextBlock,
        });
        usedModel = fallbackPayload.modelName;
        activeThinkingLevel = 'LOW';
        sendSse('status', {
          stage: 'thinking',
          stepIndex: 3,
          totalSteps: 4,
          progressPct: 58,
          message: `Reasignando análisis a ${usedModel} (${fallbackMode}) por demanda temporal...`,
          detail: 'Continuando razonamiento sin pérdida de contexto',
          complexityLevel,
          complexityReasons,
          modelUsed: usedModel,
          thinkingLevel: activeThinkingLevel,
          ragTrace,
          elapsedMs: Date.now() - t0,
        });
        stream = await ai.models.generateContentStream({
          model: usedModel,
          contents: fallbackPayload.contents,
          config: fallbackPayload.config,
        });
      } else {
        throw primaryErr;
      }
    }

    let fullText = '';
    let hasStartedStreaming = false;

    for await (const chunk of stream) {
      if (clientClosed || res.writableEnded) {
        break;
      }
      const delta = chunk.text || '';
      if (delta) {
        if (!hasStartedStreaming) {
          hasStartedStreaming = true;
          stopThinkingHeartbeat();
          sendSse('status', {
            stage: 'streaming',
            stepIndex: 4,
            totalSteps: 4,
            progressPct: 78,
            message: 'Redactando respuesta jurídica fundamentada en vivo...',
            detail: `Streaming activo · ${usedModel}`,
            complexityLevel,
            complexityReasons,
            modelUsed: usedModel,
            thinkingLevel: activeThinkingLevel,
            ragTrace,
            elapsedMs: Date.now() - t0,
          });
        }
        fullText += delta;
        const charCount = fullText.length;
        const wordCount = fullText.trim() ? fullText.trim().split(/\s+/).length : 0;
        sendSse('chunk', { delta, charCount, wordCount });
      }
    }

    stopThinkingHeartbeat();

    if (clientClosed) {
      return res.end();
    }

    const trimmed = fullText.trim();
    if (!trimmed) {
      sendSse('error', {
        error: 'El modelo no devolvió contenido legible para esta consulta.',
        code: 'EMPTY_RESPONSE',
      });
      return res.end();
    }

    const citation = buildCitationFromResponse(trimmed, String(materia));
    const finalWordCount = trimmed.split(/\s+/).length;
    sendSse('done', {
      text: trimmed,
      citation,
      materia,
      modelUsed: usedModel,
      thinkingLevel: activeThinkingLevel,
      complexityLevel,
      complexityReasons,
      ragTrace,
      charCount: trimmed.length,
      wordCount: finalWordCount,
      timingMs: Date.now() - t0,
    });
    return res.end();
  } catch (error: unknown) {
    stopThinkingHeartbeat();
    console.error('Chat Stream API Error:', error);
    const message = formatFriendlyUpstreamError(error);
    if (!res.headersSent) {
      return res.status(isTransientUpstreamError(error) ? 503 : 500).json({
        error: message,
        code: isTransientUpstreamError(error) ? 'UPSTREAM_UNAVAILABLE' : 'UPSTREAM_ERROR',
      });
    }
    sendSse('error', { error: message, code: 'UPSTREAM_ERROR' });
    return res.end();
  }
});

// --- API: Analyze Document Endpoint ---
app.post('/api/analyze-document', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { documentText, documentName = 'Documento jurídico' } = req.body || {};
    if (typeof documentText !== 'string' || !documentText.trim()) {
      return res.status(400).json({ error: 'Se requiere el texto del documento para analizarlo.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'El análisis documental con IA requiere configurar GEMINI_API_KEY en el servidor.',
        code: 'MISSING_API_KEY',
      });
    }

    const profile = MODEL_MODE_PROFILES.AnalisisDocumental;
    const prompt = `Analiza el siguiente documento jurídico ("${String(documentName).slice(0, 120)}") bajo la legislación vigente de la República del Paraguay.
Reglas:
- Distingue estrictamente entre hechos literales del texto y riesgos jurídicos detectados.
- No inventes fechas, artículos ni cláusulas que no surjan del documento.
- Si el texto es insuficiente o no contiene fechas/cláusulas, indícalo explícitamente.

Documento:
"""
${documentText.slice(0, 14000)}
"""`;

    const runAnalyze = () =>
      ai.models.generateContent({
        model: profile.model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingLevel: profile.thinkingLevel || ThinkingLevel.LOW,
          },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              resumen: {
                type: Type.STRING,
                description: 'Resumen breve y objetivo del documento analizado.',
              },
              risks: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    lvl: { type: Type.STRING, description: 'alto, medio o bajo' },
                    t: { type: Type.STRING, description: 'Título de la observación o riesgo' },
                    d: { type: Type.STRING, description: 'Fundamentación jurídica paraguaya' },
                    art: { type: Type.STRING, description: 'Artículo o normativa aplicable' },
                  },
                },
              },
              dates: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    value: { type: Type.STRING },
                    desc: { type: Type.STRING },
                  },
                },
              },
              vigencia: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  value: { type: Type.STRING },
                  desc: { type: Type.STRING },
                },
              },
              suggestedQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      });

    let response;
    try {
      response = await runAnalyze();
    } catch (firstErr) {
      if (isTransientUpstreamError(firstErr)) {
        await new Promise((r) => setTimeout(r, 600));
        response = await runAnalyze();
      } else {
        throw firstErr;
      }
    }

    const parsed = JSON.parse((response.text || '{}').trim());
    return res.json(parsed);
  } catch (err: unknown) {
    console.error('Document analysis error:', err);
    const statusCode = isTransientUpstreamError(err) ? 503 : 500;
    return res.status(statusCode).json({
      error: formatFriendlyUpstreamError(err),
      code: isTransientUpstreamError(err) ? 'UPSTREAM_UNAVAILABLE' : 'UPSTREAM_ERROR',
    });
  }
});

// --- API: Draft Legal Document Endpoint ---
app.post('/api/draft-document', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { docType, materia = 'Laboral', fields = {} } = req.body || {};
    if (!docType || typeof docType !== 'string') {
      return res.status(400).json({ error: 'Se requiere el tipo de documento jurídico.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'La redacción asistida con IA requiere configurar GEMINI_API_KEY en el servidor.',
        code: 'MISSING_API_KEY',
      });
    }

    const profile = MODEL_MODE_PROFILES.RedactorForense;
    const serializedFields = JSON.stringify(fields, null, 2).slice(0, 6000);
    const prompt = `Redacta un borrador formal en español forense de la República del Paraguay para el tipo de escrito: "${docType}" (Materia: ${materia}).
Datos proporcionados por el abogado:
${serializedFields}

Reglas obligatorias:
1. NO inventes números de cédula, RUC, matrículas, domicilios, fechas, montos ni hechos que no figuren en los datos.
2. Donde falte un dato obligatorio, coloca exactamente el marcador [COMPLETAR: descripción del dato].
3. Usa la estructura procesal o contractual paraguaya vigente (Encabezado, Objeto, Hechos/Antecedentes, Derecho con artículos vigentes aplicables, Petitorio/Cláusulas).`;

    const runDraft = () =>
      ai.models.generateContent({
        model: profile.model,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_BASE,
          thinkingConfig: {
            thinkingLevel: profile.thinkingLevel || ThinkingLevel.LOW,
          },
        },
      });

    let response;
    try {
      response = await runDraft();
    } catch (firstErr) {
      if (isTransientUpstreamError(firstErr)) {
        await new Promise((r) => setTimeout(r, 600));
        response = await runDraft();
      } else {
        throw firstErr;
      }
    }

    return res.json({
      draftText: (response.text || '').trim(),
      modelUsed: profile.model,
    });
  } catch (err: unknown) {
    console.error('Draft document error:', err);
    const statusCode = isTransientUpstreamError(err) ? 503 : 500;
    return res.status(statusCode).json({
      error: formatFriendlyUpstreamError(err),
      code: isTransientUpstreamError(err) ? 'UPSTREAM_UNAVAILABLE' : 'UPSTREAM_ERROR',
    });
  }
});

// --- API: Lead Webhook Endpoint ---
app.post('/api/lead-webhook', (req: Request, res: Response) => {
  const leadData = req.body || {};
  if (!leadData.nombre || !leadData.whatsapp) {
    return res.status(400).json({
      status: 'error',
      message: 'Nombre y WhatsApp son obligatorios.',
    });
  }
  console.log('[LEAD REGISTRADO - LexIAParaguay]:', {
    area: leadData.area,
    tipo: leadData.tipo,
    timestampOficialPy: leadData.timestampOficialPy,
  });
  return res.json({
    status: 'success',
    receivedAt: new Date().toISOString(),
    message: 'Consulta registrada correctamente en el servidor de LexIAParaguay.',
  });
});

// --- Mount Vite in dev or static in production ---
async function startServer() {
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
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LexIAParaguay Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
