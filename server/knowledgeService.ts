import crypto from 'crypto';
import { CODIGOS_PARAGUAY } from '../src/data/normativeIndex';
import type { AIProvider } from './aiProvider';
import {
  db,
  type DbDocumentChunk,
  type DbDocumentPage,
  type DbNormativeArticle,
  type DbNormativeSource,
  type DbPrivateDocument,
} from './db';

/**
 * Capa de Conocimiento Dual Persistente:
 * 1) Corpus normativo oficial de la República del Paraguay (curado + importado en PostgreSQL)
 * 2) Índice RAG privado multi-tenant aislado estrictamente por tenantId en servidor
 * 3) Motor híbrido léxico + coseno vectorial real (cuando existen embeddings de Ollama/Gemini)
 */

export type PrivateDocChunk = DbDocumentChunk;
export type IndexedPrivateDocumentMeta = DbPrivateDocument;

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function chunkDocumentText(params: {
  tenantId: string;
  docId: string;
  docName: string;
  docType: string;
  expedienteRef: string;
  text: string;
  sha256?: string | null;
}): PrivateDocChunk[] {
  const clean = params.text.replace(/\r\n/g, '\n').trim();
  if (!clean) return [];

  const maxChunkChars = 1100;
  const overlapChars = 140;
  const chunks: PrivateDocChunk[] = [];
  let cursor = 0;
  let chunkIndex = 1;
  const indexedAt = new Date().toISOString();

  while (cursor < clean.length && chunkIndex <= 150) {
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
        tenantId: params.tenantId,
        docId: params.docId,
        docName: params.docName,
        docType: params.docType,
        expedienteRef: params.expedienteRef || 'Sin vincular',
        pageEstimate: lastPageNum,
        chunkIndex,
        text: slice,
        sha256: params.sha256 || null,
        embedding: null,
        indexedAt,
      });
      chunkIndex += 1;
    }
    if (end >= clean.length) break;
    cursor = Math.max(end - overlapChars, cursor + 300);
  }

  return chunks;
}

export async function indexPrivateDocument(params: {
  tenantId: string;
  docId?: string;
  docName: string;
  docType: string;
  expedienteRef?: string;
  mimeType?: string;
  byteSize?: number;
  storageKey?: string | null;
  text: string;
  pages?: Array<{
    pageNumber: number;
    extractionMethod: 'pdf_native' | 'tesseract_ocr' | 'plain_text';
    confidence?: number | null;
    textContent: string;
  }>;
  ocrMethod?: 'pdf_native' | 'tesseract_ocr' | 'plain_text';
  ocrConfidence?: number | null;
  sha256?: string | null;
  summary?: string | null;
  aiProvider?: AIProvider;
}): Promise<{ meta: IndexedPrivateDocumentMeta; chunks: PrivateDocChunk[]; embeddingMode: 'vector+lexical' | 'lexical-only' }> {
  const tenantId = params.tenantId.trim();
  if (!tenantId) {
    throw new Error('TENANT_SCOPE_REQUIRED');
  }
  const docId = params.docId?.trim() || `pdoc-${crypto.randomUUID()}`;
  const expedienteRef = params.expedienteRef?.trim() || 'Sin vincular';
  const indexedAt = new Date().toISOString();

  const chunks = chunkDocumentText({
    tenantId,
    docId,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    text: params.text,
    sha256: params.sha256,
  });

  // Generar embeddings reales si el proveedor local (ej. Ollama nomic-embed-text) responde
  let embeddedAny = false;
  if (params.aiProvider) {
    for (const chunk of chunks.slice(0, 24)) {
      const vec = await params.aiProvider.embed(chunk.text);
      if (vec) {
        chunk.embedding = vec;
        embeddedAny = true;
      } else {
        break;
      }
    }
  }

  const pagesInput =
    params.pages && params.pages.length > 0
      ? params.pages
      : [
          {
            pageNumber: 1,
            extractionMethod: params.ocrMethod || 'plain_text',
            confidence: params.ocrConfidence ?? null,
            textContent: params.text,
          },
        ];

  const dbPages: DbDocumentPage[] = pagesInput.map((p) => ({
    id: `${docId}-p${p.pageNumber}`,
    tenantId,
    documentId: docId,
    pageNumber: p.pageNumber,
    extractionMethod: p.extractionMethod,
    confidence: p.confidence ?? null,
    textContent: p.textContent,
  }));

  const meta: IndexedPrivateDocumentMeta = {
    docId,
    tenantId,
    docName: params.docName,
    docType: params.docType,
    expedienteRef,
    mimeType: params.mimeType || 'text/plain',
    byteSize: params.byteSize ?? Buffer.byteLength(params.text, 'utf8'),
    storageKey: params.storageKey || null,
    sha256: params.sha256 || null,
    summary: params.summary || null,
    ocrMethod: params.ocrMethod || 'plain_text',
    ocrConfidence: params.ocrConfidence ?? null,
    pageCount: dbPages.length,
    chunkCount: chunks.length,
    charCount: params.text.length,
    indexedAt,
  };

  await db.upsertPrivateDocumentWithChunks({
    document: meta,
    pages: dbPages,
    chunks,
  });

  return {
    meta,
    chunks,
    embeddingMode: embeddedAny ? 'vector+lexical' : 'lexical-only',
  };
}

export async function listIndexedDocuments(tenantId: string): Promise<IndexedPrivateDocumentMeta[]> {
  return db.listPrivateDocuments(tenantId);
}

export async function getIndexedDocument(
  tenantId: string,
  docId: string
): Promise<IndexedPrivateDocumentMeta | null> {
  return db.getPrivateDocumentById(tenantId, docId);
}

export async function deleteIndexedDocument(
  tenantId: string,
  docId: string
): Promise<IndexedPrivateDocumentMeta | null> {
  return db.deletePrivateDocument(tenantId, docId);
}

export async function retrievePrivateDocChunks(params: {
  tenantId: string;
  query: string;
  expedienteRef?: string;
  docId?: string;
  limit?: number;
  aiProvider?: AIProvider;
}): Promise<Array<PrivateDocChunk & { score: number; retrievalMode: 'hybrid-vector+lexical' | 'lexical' }>> {
  // CRÍTICO: el filtro por tenantId ocurre en la consulta DB antes de cualquier ranking/similitud
  const tenantChunks = await db.listTenantDocumentChunks({
    tenantId: params.tenantId,
    expedienteRef: params.expedienteRef,
    docId: params.docId,
  });
  if (tenantChunks.length === 0) return [];

  const tokens = Array.from(
    new Set(normalizeSearchText(params.query).split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 24);

  const hasEmbeddings = tenantChunks.some((c) => Array.isArray(c.embedding) && c.embedding.length > 0);
  const queryEmbedding =
    hasEmbeddings && params.aiProvider ? await params.aiProvider.embed(params.query) : null;

  const scored: Array<
    PrivateDocChunk & { score: number; retrievalMode: 'hybrid-vector+lexical' | 'lexical' }
  > = [];

  for (const chunk of tenantChunks) {
    const hay = normalizeSearchText(`${chunk.docName} ${chunk.text}`);
    let lexicalScore = params.docId ? 5 : 1;
    for (const tok of tokens) {
      if (hay.includes(tok)) {
        lexicalScore += tok.length >= 6 ? 4 : 2;
      }
    }

    let vectorBonus = 0;
    let mode: 'hybrid-vector+lexical' | 'lexical' = 'lexical';
    if (queryEmbedding && Array.isArray(chunk.embedding) && chunk.embedding.length > 0) {
      const sim = cosineSimilarity(queryEmbedding, chunk.embedding);
      if (sim > 0) {
        vectorBonus = Math.round(sim * 25 * 100) / 100;
        mode = 'hybrid-vector+lexical';
      }
    }

    scored.push({
      ...chunk,
      score: lexicalScore + vectorBonus,
      retrievalMode: mode,
    });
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

export interface RetrievedNormativeFragment {
  ley: string;
  numero: string;
  titulo: string;
  estado: string;
  contenido: string;
  url: string;
  sourceType: 'corpus-curado-local' | 'fuente-oficial-importada' | 'vector-local';
  score: number;
}

export interface RagTrace {
  groundingMode: 'hybrid-vector+lexical' | 'hybrid-local-lexical';
  retrievedCount: number;
  retrievedRefs: Array<{ ley: string; numero: string; titulo: string; url: string; sourceType: string }>;
  externalConnectorsPending: string[];
}

export async function retrieveNormativeContextHybrid(params: {
  query: string;
  materia: string;
  aiProvider?: AIProvider;
}): Promise<{ contextBlock: string; ragTrace: RagTrace }> {
  const normQuery = normalizeSearchText(params.query);
  const normMateria = normalizeSearchText(params.materia);
  const tokens = Array.from(
    new Set(normQuery.split(/\s+/).filter((t) => t.length >= 3))
  ).slice(0, 20);

  const candidates: RetrievedNormativeFragment[] = [];

  for (const code of CODIGOS_PARAGUAY) {
    const codeCat = normalizeSearchText(code.categoria);
    const codeName = normalizeSearchText(`${code.ley} ${code.nombre} ${code.descripcion}`);
    const materiaBoost = codeCat === normMateria || codeName.includes(normMateria) ? 6 : 0;

    for (const art of code.articulosClave) {
      const hay = normalizeSearchText(`${art.numero} ${art.titulo} ${art.contenido} ${code.ley}`);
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

  // Combinar con normas oficiales importadas en PostgreSQL / repositorio oficial
  let usedVector = false;
  try {
    const importedArticles = await db.listNormativeArticles();
    const needsEmbedding = importedArticles.some(
      (a) => Array.isArray(a.embedding) && a.embedding.length > 0
    );
    const qVec =
      needsEmbedding && params.aiProvider ? await params.aiProvider.embed(params.query) : null;

    for (const art of importedArticles) {
      const hay = normalizeSearchText(`${art.ley} ${art.numero} ${art.titulo} ${art.contenido}`);
      let score = 1;
      for (const tok of tokens) {
        if (hay.includes(tok)) score += tok.length >= 5 ? 3 : 2;
      }
      if (qVec && Array.isArray(art.embedding) && art.embedding.length > 0) {
        const sim = cosineSimilarity(qVec, art.embedding);
        if (sim > 0.25) {
          score += Math.round(sim * 20);
          usedVector = true;
        }
      }
      if (score >= 4) {
        candidates.push({
          ley: art.ley,
          numero: art.numero,
          titulo: art.titulo,
          estado: art.estado,
          contenido: art.contenido,
          url: art.url,
          sourceType: usedVector ? 'vector-local' : 'fuente-oficial-importada',
          score,
        });
      }
    }
  } catch {
    // No bloquea si la tabla normativa importada aún está vacía
  }

  candidates.sort((a, b) => b.score - a.score);
  const finalFragments = candidates.slice(0, 5);
  const groundingMode: RagTrace['groundingMode'] = usedVector
    ? 'hybrid-vector+lexical'
    : 'hybrid-local-lexical';

  const contextBlock =
    finalFragments.length > 0
      ? `Fragmentos normativos recuperados por el motor RAG (${groundingMode}) para fundamentar la respuesta (no inventes artículos fuera de lo verificado):\n` +
        finalFragments
          .map(
            (f, i) =>
              `[${i + 1}] ${f.ley} · ${f.numero} (${f.titulo}) [${f.estado}]: ${f.contenido} (Fuente: ${f.url})`
          )
          .join('\n')
      : 'Sin coincidencia literal exacta en el corpus verificado para esta consulta; aplica rigor normativo paraguayo general y advierte verificación directa en BACN/PJ/CSJ antes de citar artículos específicos.';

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
      externalConnectorsPending: ['apps.csj.gov.py (acceso autenticado institucional SGT)'],
    },
  };
}

export async function importOfficialNormativeSource(params: {
  sourceName: string;
  url: string;
  docType: string;
  publishedAt?: string;
  version?: string;
  ley: string;
  numero: string;
  titulo: string;
  estado: string;
  contenido: string;
  aiProvider?: AIProvider;
}): Promise<{ source: DbNormativeSource; article: DbNormativeArticle }> {
  const parsedUrl = new URL(params.url);
  const officialHosts = ['bacn.gov.py', 'www.bacn.gov.py', 'gacetaoficial.gov.py', 'www.gacetaoficial.gov.py', 'csj.gov.py', 'www.csj.gov.py', 'pj.gov.py', 'www.pj.gov.py', 'congreso.gov.py', 'www.congreso.gov.py', 'silpy.congreso.gov.py'];
  if (!officialHosts.some((h) => parsedUrl.hostname.toLowerCase() === h)) {
    throw new Error(
      'Solo se permite registrar fuentes de portales oficiales paraguayos (bacn.gov.py, gacetaoficial.gov.py, csj.gov.py, pj.gov.py, congreso.gov.py).'
    );
  }

  const now = new Date().toISOString();
  const sha256 = crypto.createHash('sha256').update(params.contenido, 'utf8').digest('hex');
  const sourceId = `nsrc-${crypto.randomUUID()}`;
  const source: DbNormativeSource = {
    id: sourceId,
    sourceName: params.sourceName.trim(),
    url: parsedUrl.toString(),
    jurisdiction: 'República del Paraguay',
    docType: params.docType.trim(),
    publishedAt: params.publishedAt?.trim() || null,
    consultedAt: now,
    version: (params.version || '1.0').trim(),
    sha256,
    verificationStatus: 'importada_oficial',
    summary: `${params.ley} · ${params.numero}: ${params.titulo}`,
    createdAt: now,
  };

  const embedding = params.aiProvider ? await params.aiProvider.embed(`${params.ley} ${params.numero} ${params.titulo}\n${params.contenido}`) : null;
  const article: DbNormativeArticle = {
    id: `nart-${crypto.randomUUID()}`,
    sourceId,
    ley: params.ley.trim(),
    numero: params.numero.trim(),
    titulo: params.titulo.trim(),
    estado: params.estado.trim(),
    contenido: params.contenido.trim(),
    url: parsedUrl.toString(),
    embedding,
    createdAt: now,
  };

  await db.insertNormativeSourceWithArticles({ source, articles: [article] });
  return { source, article };
}

export async function getNormativeUpdatesFeed() {
  const importedSources = await db.listNormativeSources().catch(() => []);

  const officialSources = [
    {
      name: 'BACN – Leyes Paraguayas',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
      scope: 'Leyes sancionadas, promulgadas y textos consolidados',
      status: 'fuente_oficial_referenciada',
    },
    {
      name: 'Gaceta Oficial de la República del Paraguay',
      url: 'https://gacetaoficial.gov.py',
      scope: 'Publicación oficial de leyes, decretos y fecha de entrada en vigor',
      status: 'fuente_oficial_referenciada',
    },
    {
      name: 'CSJ – Legislación y Acordadas',
      url: 'https://www.csj.gov.py/legislacion/',
      scope: 'Acordadas SGT, calendario judicial y reglamentos internos',
      status: 'fuente_oficial_referenciada',
    },
    {
      name: 'CSJ – Jurisprudencia',
      url: 'https://www.csj.gov.py/jurisprudencia/',
      scope: 'Acuerdos y Sentencias de las Salas Constitucional, Civil y Penal',
      status: 'fuente_oficial_referenciada',
    },
    {
      name: 'Poder Judicial del Paraguay',
      url: 'https://www.pj.gov.py/',
      scope: 'Portal institucional, ingresos judiciales y notificaciones electrónicas',
      status: 'fuente_oficial_referenciada',
    },
  ];

  const curatedWatchlist = [
    {
      norma: 'Ley N° 7593/2025 · Protección de Datos Personales',
      fuero: 'Constitucional / Privacidad (PY-10)',
      estado: 'Requiere verificación de vigencia y reglamentación oficial',
      verificationStatus: 'pendiente_verificacion_externa',
      detalle:
        'Confirmar fecha oficial de entrada en vigor, autoridad de aplicación y plazos de adecuación en BACN y Gaceta Oficial antes de afirmar exigibilidad sancionatoria definitiva.',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Ley N° 7021/2022 · Suministro y Contrataciones Públicas',
      fuero: 'Administrativo (PY-4)',
      estado: 'Incorporada en corpus curado (reemplaza régimen general Ley 2051/03)',
      verificationStatus: 'incorporada_curada',
      detalle:
        'Rige procedimientos de contratación pública y protestas ante la Dirección Nacional de Contrataciones Públicas (DNCP).',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Ley N° 6822/2021 · Servicios de Confianza y Firma Electrónica',
      fuero: 'Notarial / Digital (PY-7)',
      estado: 'Incorporada en corpus curado (actualiza marco de Ley 4017/10)',
      verificationStatus: 'incorporada_curada',
      detalle:
        'Equivalencia probatoria de firma electrónica cualificada emitida por prestadores acreditados ante el MIC.',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Ley N° 6480/2020 · Empresas por Acciones Simplificadas (EAS)',
      fuero: 'Comercial / Societario (PY-1)',
      estado: 'Incorporada en corpus curado',
      verificationStatus: 'incorporada_curada',
      detalle:
        'Tipo societario digital gestionado mediante SUACE / MIC, complementario al régimen societario del Código Civil.',
      url: 'https://www.bacn.gov.py/leyes-paraguayas',
    },
    {
      norma: 'Calendario Judicial CSJ 2026 y Arts. 148-150 CPC',
      fuero: 'Procesal Civil (PY-8)',
      estado: 'Activo en Calculadora Plazos 2026',
      verificationStatus: 'incorporada_curada',
      detalle:
        'Exclusión automática de feria judicial de enero, días inhábiles y feriados nacionales/judiciales en Paraguay.',
      url: 'https://www.csj.gov.py/legislacion/',
    },
  ];

  return {
    checkedAt: new Date().toISOString(),
    liveConnectorStatus: 'corpus_curado_e_importacion_oficial',
    externalLimitationNote:
      'El sistema no ejecuta scraping no autorizado contra portales judiciales ni afirma sincronización automática en vivo sin importación explícita. Se distinguen normas curadas incorporadas, normas oficiales importadas en base de datos y fuentes oficiales para verificación directa.',
    officialSources,
    curatedWatchlist,
    importedSources,
  };
}
