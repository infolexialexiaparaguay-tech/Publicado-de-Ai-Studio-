import { CODIGOS_PARAGUAY } from '../src/data/normativeIndex';
import { sanitizeWorkspaceId } from './auditAndStore';

/**
 * Capa de Conocimiento Dual:
 * 1) Corpus normativo público de la República del Paraguay (BACN / CSJ / PJ)
 * 2) Índice RAG privado de documentos del estudio aislado por workspaceId (#155, #110)
 * 3) Monitor de novedades normativas paraguayas (#8 / PY-10)
 */

export interface PrivateDocChunk {
  chunkId: string;
  docId: string;
  docName: string;
  docType: string;
  expedienteRef: string;
  pageEstimate: number;
  chunkIndex: number;
  text: string;
  sha256?: string;
  indexedAt: string;
}

export interface IndexedPrivateDocumentMeta {
  docId: string;
  workspaceId: string;
  docName: string;
  docType: string;
  expedienteRef: string;
  sha256?: string;
  chunkCount: number;
  charCount: number;
  indexedAt: string;
  summary?: string;
}

interface WorkspacePrivateKnowledge {
  documents: Map<string, IndexedPrivateDocumentMeta>;
  chunks: PrivateDocChunk[];
}

const privateKnowledgeByWorkspace = new Map<string, WorkspacePrivateKnowledge>();

function getWorkspaceKnowledge(workspaceId: string): WorkspacePrivateKnowledge {
  const scope = sanitizeWorkspaceId(workspaceId);
  const existing = privateKnowledgeByWorkspace.get(scope);
  if (existing) return existing;
  const fresh: WorkspacePrivateKnowledge = {
    documents: new Map(),
    chunks: [],
  };
  privateKnowledgeByWorkspace.set(scope, fresh);
  return fresh;
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
}

export function chunkDocumentText(params: {
  docId: string;
  docName: string;
  docType: string;
  expedienteRef: string;
  text: string;
  sha256?: string;
}): PrivateDocChunk[] {
  const clean = params.text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];

  // Detectar marcadores explícitos de página si provienen de OCR (e.g. [Página 2])
  const maxChunkChars = 1100;
  const overlapChars = 140;
  const chunks: PrivateDocChunk[] = [];
  let cursor = 0;
  let chunkIndex = 1;

  while (cursor < clean.length && chunkIndex <= 80) {
    let end = Math.min(clean.length, cursor + maxChunkChars);
    if (end < clean.length) {
      const nextBreak = clean.lastIndexOf('\n', end);
      if (nextBreak > cursor + 450) {
        end = nextBreak;
      }
    }
    const slice = clean.slice(cursor, end).trim();
    if (slice) {
      const pageMatches = clean.slice(0, end).match(/\[(?:P[aá]g(?:ina)?\.?)\s*(\d+)\]/gi);
      const lastPageNum =
        pageMatches && pageMatches.length > 0
          ? Number(pageMatches[pageMatches.length - 1].replace(/\D/g, '')) || 1
          : Math.max(1, Math.ceil((cursor + 1) / 2600));

      chunks.push({
        chunkId: `${params.docId}-c${chunkIndex}`,
        docId: params.docId,
        docName: params.docName,
        docType: params.docType,
        expedienteRef: params.expedienteRef || 'Sin vincular',
        pageEstimate: lastPageNum,
        chunkIndex,
        text: slice,
        sha256: params.sha256,
        indexedAt: new Date().toISOString(),
      });
      chunkIndex += 1;
    }
    if (end >= clean.length) break;
    cursor = Math.max(end - overlapChars, cursor + 300);
  }

  return chunks;
}

export function indexPrivateDocument(params: {
  workspaceId: string;
  docId?: string;
  docName: string;
  docType: string;
  expedienteRef?: string;
  text: string;
  sha256?: string;
  summary?: string;
}): { meta: IndexedPrivateDocumentMeta; chunks: PrivateDocChunk[] } {
  const scope = sanitizeWorkspaceId(params.workspaceId);
  const store = getWorkspaceKnowledge(scope);
  const docId =
    params.docId?.trim() ||
    `pdoc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const expedienteRef = params.expedienteRef?.trim() || 'Sin vincular';

  // Reemplazar versión anterior si existe mismo docId
  store.chunks = store.chunks.filter((c) => c.docId !== docId);

  const chunks = chunkDocumentText({
    docId,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    text: params.text,
    sha256: params.sha256,
  });

  store.chunks.push(...chunks);

  const meta: IndexedPrivateDocumentMeta = {
    docId,
    workspaceId: scope,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    sha256: params.sha256,
    chunkCount: chunks.length,
    charCount: params.text.length,
    indexedAt: new Date().toISOString(),
    summary: params.summary,
  };
  store.documents.set(docId, meta);

  // Limitar memoria por workspace a 400 fragmentos recientes
  if (store.chunks.length > 400) {
    store.chunks = store.chunks.slice(-400);
  }

  return { meta, chunks };
}

export function listIndexedDocuments(workspaceId: string): IndexedPrivateDocumentMeta[] {
  const scope = sanitizeWorkspaceId(workspaceId);
  const store = getWorkspaceKnowledge(scope);
  return Array.from(store.documents.values()).sort((a, b) =>
    b.indexedAt.localeCompare(a.indexedAt)
  );
}

export function deleteIndexedDocument(workspaceId: string, docId: string): boolean {
  const scope = sanitizeWorkspaceId(workspaceId);
  const store = getWorkspaceKnowledge(scope);
  const existed = store.documents.delete(docId);
  store.chunks = store.chunks.filter((c) => c.docId !== docId);
  return existed;
}

export function retrievePrivateDocChunks(params: {
  workspaceId: string;
  query: string;
  expedienteRef?: string;
  docId?: string;
  limit?: number;
}): Array<PrivateDocChunk & { score: number }> {
  const scope = sanitizeWorkspaceId(params.workspaceId);
  const store = getWorkspaceKnowledge(scope);
  if (store.chunks.length === 0) return [];

  const tokens = Array.from(
    new Set(normalizeSearchText(params.query).split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 24);

  const targetExp = params.expedienteRef?.trim().toLowerCase();
  const targetDocId = params.docId?.trim();

  const scored: Array<PrivateDocChunk & { score: number }> = [];

  for (const chunk of store.chunks) {
    if (targetDocId && chunk.docId !== targetDocId) continue;
    if (
      targetExp &&
      targetExp !== 'sin vincular' &&
      chunk.expedienteRef.toLowerCase() !== targetExp
    ) {
      continue;
    }

    const hay = normalizeSearchText(`${chunk.docName} ${chunk.text}`);
    let score = targetDocId ? 5 : 1;
    for (const tok of tokens) {
      if (hay.includes(tok)) {
        score += tok.length >= 6 ? 4 : 2;
      }
    }
    scored.push({ ...chunk, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, params.limit || 6);
}

export function findKnownLawReferencesInCorpus(): Set<string> {
  const known = new Set<string>();
  for (const code of CODIGOS_PARAGUAY) {
    known.add(code.ley.toLowerCase());
    const numMatch = code.ley.match(/(\d+\/\d+)/);
    if (numMatch) known.add(numMatch[1].toLowerCase());
    for (const art of code.articulosClave) {
      const m = art.numero.match(/\d+/g);
      if (m) {
        for (const n of m) known.add(`art ${n}`);
      }
    }
  }
  return known;
}

export async function getNormativeUpdatesFeed() {
  const hasFirecrawl = Boolean(process.env.FIRECRAWL_API_KEY?.trim());
  const hasMcp = Boolean(process.env.MCP_SERVER_URL?.trim());
  const liveConnectorStatus = hasFirecrawl
    ? 'firecrawl_configurado'
    : hasMcp
      ? 'mcp_configurado'
      : 'pendiente_firecrawl_o_mcp';

  const officialSources = [
    {
      name: 'BACN – Leyes Paraguayas',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
      scope: 'Leyes sancionadas, promulgadas y textos consolidados',
    },
    {
      name: 'Gaceta Oficial de la República del Paraguay',
      url: 'https://gacetaoficial.gov.py',
      scope: 'Publicación oficial de leyes, decretos y fecha de entrada en vigor',
    },
    {
      name: 'CSJ – Legislación y Acordadas',
      url: 'https://www.csj.gov.py/legislacion',
      scope: 'Acordadas SGT, calendario judicial y reglamentos internos',
    },
    {
      name: 'CSJ – Jurisprudencia',
      url: 'https://www.csj.gov.py/jurisprudencia/',
      scope: 'Acuerdos y Sentencias de las Salas Constitucional, Civil y Penal',
    },
  ];

  const curatedWatchlist = [
    {
      norma: 'Ley N° 7593/2025 · Protección de Datos Personales',
      fuero: 'Constitucional / Privacidad (PY-10)',
      estado: 'Requiere verificación de vigencia y reglamentación oficial',
      detalle:
        'Verificar fecha oficial de entrada en vigor, autoridad de aplicación y plazos de adecuación en BACN y Gaceta Oficial antes de invocar régimen sancionatorio definitivo.',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Ley N° 7021/2022 · Suministro y Contrataciones Públicas',
      fuero: 'Administrativo (PY-4)',
      estado: 'Vigente (reemplaza régimen general Ley 2051/03)',
      detalle:
        'Rige procedimientos de contratación pública y protestas ante la Dirección Nacional de Contrataciones Públicas (DNCP).',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Ley N° 6822/2021 · Servicios de Confianza y Firma Electrónica',
      fuero: 'Notarial / Digital (PY-7)',
      estado: 'Vigente (actualiza marco de Ley 4017/10)',
      detalle:
        'Equivalencia probatoria de firma electrónica cualificada emitida por prestadores acreditados ante el MIC.',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Ley N° 6480/2020 · Empresas por Acciones Simplificadas (EAS)',
      fuero: 'Comercial / Societario (PY-1)',
      estado: 'Vigente',
      detalle:
        'Tipo societario digital gestionado mediante SUACE / MIC, complementario al régimen societario del Código Civil.',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Calendario Judicial CSJ 2026 y Arts. 148-150 CPC',
      fuero: 'Procesal Civil (PY-8)',
      estado: 'Activo en Calculadora Plazos 2026',
      detalle:
        'Exclusión automática de feria judicial de enero, días inhábiles y feriados nacionales/judiciales en Paraguay.',
      url: 'https://www.csj.gov.py/legislacion',
    },
  ];

  return {
    checkedAt: new Date().toISOString(),
    liveConnectorStatus,
    externalLimitationNote:
      liveConnectorStatus === 'pendiente_firecrawl_o_mcp'
        ? 'Monitoreo automático en vivo de Gaceta Oficial y CSJ requiere configurar FIRECRAWL_API_KEY o MCP_SERVER_URL. Se muestran fuentes oficiales verificables y lista prioritaria PY-10.'
        : 'Conector externo configurado para verificación complementaria.',
    officialSources,
    curatedWatchlist,
  };
}
