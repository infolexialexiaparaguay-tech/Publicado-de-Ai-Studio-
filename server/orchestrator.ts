import type { AIProvider } from './aiProvider';
import {
  AGENT_CATALOG_54,
  detectParaguayProfiles,
  getAgentsVerificationSummary,
  type ParaguayProfileSpec,
} from './agentsRegistry';
import {
  findKnownLawReferencesInCorpus,
  retrievePrivateDocChunks,
  type PrivateDocChunk,
} from './knowledgeService';
import {
  extractDeterministicLegalEntities,
  extractDocumentTextLocally,
} from './ocrService';

/**
 * Orquestador Jurídico Maestro (#151), Verificación Post-Respuesta (#9, #152, #153, #154)
 * y Motores Especializados desacoplados mediante AIProvider (Ollama local prioritario / Gemini opcional).
 */

export type LegalIntentType =
  | 'legal_research'
  | 'legislation_lookup'
  | 'jurisprudence_lookup'
  | 'document_qa'
  | 'case_analysis'
  | 'contract_review'
  | 'draft_validation'
  | 'deadline_calc';

export interface OrchestrationPlan {
  intent: LegalIntentType;
  intentLabel: string;
  materia: string;
  mode: string;
  riskLevel: 'bajo' | 'medio' | 'alto';
  humanReviewRecommended: boolean;
  pyProfiles: ParaguayProfileSpec[];
  selectedAgents: Array<{ catalogId: string; name: string; role: string }>;
  privateChunksUsed: number;
}

export interface VerificationReport {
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

export function planMultiAgentExecution(params: {
  query: string;
  materia: string;
  mode: string;
  hasDocument: boolean;
  hasExpediente: boolean;
  privateChunks: PrivateDocChunk[];
}): OrchestrationPlan {
  const q = params.query.toLowerCase();
  const pyProfiles = detectParaguayProfiles(params.materia, params.query);

  let intent: LegalIntentType = 'legal_research';
  let intentLabel = 'Investigación jurídica integral PY';

  if (/(acuerdo y sentencia|a\.?\s*y\s*s\.?|jurisprudencia|sala constitucional|sala civil|sala penal|precedente)/.test(q)) {
    intent = 'jurisprudence_lookup';
    intentLabel = 'Búsqueda y análisis de jurisprudencia CSJ';
  } else if (/(contrato|cl[aá]usula|penalidad|renovaci[oó]n|rescisi[oó]n)/.test(q) && params.hasDocument) {
    intent = 'contract_review';
    intentLabel = 'Revisión contractual y matriz de riesgos';
  } else if (params.privateChunks.length > 0 && /(documento|archivo|seg[uú]n el|foja|cl[aá]usula|expediente)/.test(q)) {
    intent = 'document_qa';
    intentLabel = 'Q&A fundamentado en documentos privados del estudio';
  } else if (/(redacta|borrador|demanda|contesta|recurso|escrito|petitorio)/.test(q)) {
    intent = 'draft_validation';
    intentLabel = 'Estructuración y validación formal de escrito PY';
  } else if (/(estrategia|prueba|cronolog[ií]a|audiencia|caso|expediente)/.test(q) && params.hasExpediente) {
    intent = 'case_analysis';
    intentLabel = 'Análisis estratégico de expediente y prueba';
  } else if (/(plazo|feriado|art\.?\s*148|art\.?\s*149|art\.?\s*150|d[ií]as h[aá]biles)/.test(q)) {
    intent = 'deadline_calc';
    intentLabel = 'Cómputo procesal y vigencia CPC';
  } else if (/(ley\s+\d+|art[ií]culo|vigencia|derogad|c[oó]digo)/.test(q)) {
    intent = 'legislation_lookup';
    intentLabel = 'Localización e interpretación de legislación vigente';
  }

  const selectedAgents: OrchestrationPlan['selectedAgents'] = [
    { catalogId: '#151', name: 'Master Legal Orchestrator', role: 'Enrutamiento de intención y fuero PY' },
    { catalogId: '#2', name: 'Legislation Finder Agent', role: 'Recuperación RAG en códigos PY' },
  ];

  if (intent === 'jurisprudence_lookup') {
    selectedAgents.push({ catalogId: '#3', name: 'Jurisprudence Search Agent', role: 'Control de fallos CSJ y efecto inter partes' });
  } else if (intent === 'document_qa') {
    selectedAgents.push({ catalogId: '#110', name: 'Document Intelligence Agent', role: 'Recuperación por fragmentos privados' });
  } else if (intent === 'contract_review') {
    selectedAgents.push({ catalogId: '#21', name: 'Contract Analyzer Agent', role: 'Cláusulas y obligaciones' });
    selectedAgents.push({ catalogId: '#23', name: 'Contract Risk Agent', role: 'Detección de nulidades CC/CT' });
  } else if (intent === 'case_analysis') {
    selectedAgents.push({ catalogId: '#32', name: 'Case Analysis Agent', role: 'Hechos, pretensiones y estrategia' });
  } else {
    selectedAgents.push({ catalogId: '#1', name: 'Legal Research Agent', role: 'Análisis jurídico multi-fuero' });
    selectedAgents.push({ catalogId: '#6', name: 'Normative Interpretation Agent', role: 'Jerarquía Art. 137 CN y vigencia' });
  }

  selectedAgents.push(
    { catalogId: '#9', name: 'Legal Citation Agent', role: 'Auditoría de citas legales' },
    { catalogId: '#154', name: 'Source Verification Agent', role: 'Contraste con BACN/CSJ/corpus' },
    { catalogId: '#153', name: 'Hallucination Detection Agent', role: 'Detección de referencias sin respaldo' },
    { catalogId: '#152', name: 'Quality Control Agent', role: 'Checklist epistémico y profesional' }
  );

  const highRiskKeywords = /(demanda|contestaci|apelaci|recurso|intimaci|contrato|inconstitucional|medida cautelar|prescripci|penal|despido)/;
  const riskLevel: OrchestrationPlan['riskLevel'] =
    intent === 'draft_validation' || intent === 'contract_review' || highRiskKeywords.test(q)
      ? 'alto'
      : params.mode === 'Research' || params.hasExpediente
        ? 'medio'
        : 'bajo';

  return {
    intent,
    intentLabel,
    materia: params.materia,
    mode: params.mode,
    riskLevel,
    humanReviewRecommended: riskLevel === 'alto',
    pyProfiles,
    selectedAgents,
    privateChunksUsed: params.privateChunks.length,
  };
}

export function verifyLegalResponse(params: {
  responseText: string;
  materia: string;
  retrievedRefs: Array<{ ley: string; numero: string; titulo: string; url: string }>;
  privateChunks: PrivateDocChunk[];
}): VerificationReport {
  const text = params.responseText;
  const lowerText = text.toLowerCase();
  const knownCorpusLaws = findKnownLawReferencesInCorpus();

  const lawMatches = Array.from(
    new Set(text.match(/(?:Ley\s*(?:N[°º]\s*)?\d+\/\d{2,4}|Constituci[oó]n\s+Nacional)/gi) || [])
  ).slice(0, 12);
  const artMatches = Array.from(
    new Set(text.match(/Art(?:[íi]culo|\.)?\s*\d{1,4}/gi) || [])
  ).slice(0, 12);

  const citationsDetected = [...lawMatches, ...artMatches];
  const retrievedNormalized = params.retrievedRefs
    .map((r) => `${r.ley} ${r.numero} ${r.titulo}`.toLowerCase())
    .join(' | ');

  const verifiedInRetrievedContext: string[] = [];
  const requiresOfficialVerification: string[] = [];

  for (const cite of lawMatches) {
    const cNorm = cite.toLowerCase();
    const numMatch = cNorm.match(/(\d+\/\d+)/);
    const inRetrieved =
      retrievedNormalized.includes(cNorm) ||
      (numMatch ? retrievedNormalized.includes(numMatch[1]) : false);
    const inKnownCorpus =
      knownCorpusLaws.has(cNorm) ||
      (numMatch ? knownCorpusLaws.has(numMatch[1]) : false);

    if (inRetrieved || inKnownCorpus) {
      verifiedInRetrievedContext.push(cite);
    } else {
      requiresOfficialVerification.push(cite);
    }
  }

  for (const art of artMatches) {
    const num = art.replace(/\D/g, '');
    if (retrievedNormalized.includes(num) || knownCorpusLaws.has(`art ${num}`)) {
      verifiedInRetrievedContext.push(art);
    } else {
      requiresOfficialVerification.push(art);
    }
  }

  const mentionsRuling = /(acuerdo y sentencia|a\.?\s*y\s*s\.?|a\.?\s*i\.?\s*n[°º]?)/i.test(text);
  const explicitlyFlagsUncertainty =
    /(no puedo verificar|verificar en|fuente oficial|bacn|csj\.gov\.py|pj\.gov\.py|no consta|sujeto a verificaci)/i.test(
      lowerText
    );

  if (mentionsRuling && !explicitlyFlagsUncertainty) {
    requiresOfficialVerification.push('Jurisprudencia CSJ citada (requiere contraste en csj.gov.py/jurisprudencia)');
  }

  const hallucinationRisk: VerificationReport['hallucinationRisk'] =
    requiresOfficialVerification.length >= 4
      ? 'alto'
      : requiresOfficialVerification.length >= 1
        ? 'medio'
        : 'bajo';

  const officialSourceReferenced =
    /(bacn\.gov\.py|csj\.gov\.py|pj\.gov\.py|gacetaoficial\.gov\.py)/i.test(lowerText) ||
    params.retrievedRefs.length > 0;

  return {
    citationsDetected,
    verifiedInRetrievedContext: Array.from(new Set(verifiedInRetrievedContext)),
    requiresOfficialVerification: Array.from(new Set(requiresOfficialVerification)),
    privateDocRefsUsed: Array.from(
      new Set(params.privateChunks.map((c) => `${c.docName} · Frag. ${c.chunkIndex} (Pág. ~${c.pageEstimate})`))
    ),
    hallucinationRisk,
    qualityChecks: {
      officialSourceReferenced,
      epistemicDistinctionPresent:
        /(hechos|an[aá]lisis|interpretaci|norma|vigente|fuente|verific)/i.test(lowerText),
      noInventedRulingFlag: !mentionsRuling || explicitlyFlagsUncertainty,
      professionalCautionIncluded:
        explicitlyFlagsUncertainty || params.retrievedRefs.length > 0,
    },
    epistemicSummary: {
      fuentesOficiales: params.retrievedRefs.map((r) => `${r.ley} ${r.numero} (${r.url})`),
      documentosPrivados: params.privateChunks.map(
        (c) => `${c.docName} [Frag. ${c.chunkIndex}]`
      ),
      notaIntegridad:
        requiresOfficialVerification.length > 0
          ? `Se detectaron ${requiresOfficialVerification.length} referencia(s) no incluidas textualmente en los fragmentos recuperados; contrastar en BACN / CSJ antes de presentar.`
          : 'Todas las referencias principales coinciden con el corpus verificado o contienen remisión explícita a fuentes oficiales.',
    },
  };
}

// --- 1) Extracción Local PDF/Tesseract + Clasificación/Resumen IA opcional (#101-#104) ---
export interface OcrExtractResult {
  extractedText: string;
  classification: {
    docType: string;
    fueroProbable: string;
    confidence: string;
  };
  entities: {
    parties: string[];
    dates: string[];
    expedienteNumbers: string[];
    amountsGs: string[];
    obligations: string[];
  };
  summary: string;
  readableQuality: 'alta' | 'media' | 'parcial';
  ocrMethod: 'pdf_native' | 'tesseract_ocr' | 'plain_text';
  ocrConfidence: number | null;
  pages: Array<{
    pageNumber: number;
    extractionMethod: 'pdf_native' | 'tesseract_ocr' | 'plain_text';
    confidence: number | null;
    textContent: string;
  }>;
  notes: string;
  sha256: string;
}

export async function runLocalOcrAndSemanticExtract(
  provider: AIProvider | null,
  params: {
    fileName: string;
    buffer: Buffer;
    declaredMime?: string;
    systemInstruction: string;
    tenantId?: string;
  }
): Promise<OcrExtractResult> {
  // Paso 1: Extracción real en servidor (pdf-parse v2 para PDFs digitales, Tesseract para imágenes/escaneos, UTF-8 para texto)
  const localOut = await extractDocumentTextLocally({
    buffer: params.buffer,
    fileName: params.fileName,
    declaredMime: params.declaredMime,
  });

  const detEntities = extractDeterministicLegalEntities(localOut.extractedText);

  const fallbackClassification = {
    docType:
      localOut.detectedMimeType === 'application/pdf'
        ? 'Documento PDF procesado'
        : localOut.detectedMimeType.startsWith('image/')
          ? 'Documento escaneado (OCR Tesseract)'
          : 'Documento de texto',
    fueroProbable: 'General',
    confidence: `extracción_${localOut.ocrMethod}`,
  };

  let classification = fallbackClassification;
  let entities = detEntities;
  let summary = localOut.notes;
  let extraNotes = localOut.notes;

  // Paso 2: Si el proveedor IA configurado está disponible, enriquecer clasificación/entidades/resumen sin alterar el texto fiel extraído
  if (provider) {
    try {
      const semantic = await provider.generateJson<{
        classification: OcrExtractResult['classification'];
        entities: OcrExtractResult['entities'];
        summary: string;
        notes: string;
      }>({
        mode: 'AnalisisDocumental',
        tenantId: params.tenantId,
        endpoint: '/api/documents/ocr-extract',
        systemInstruction: params.systemInstruction,
        prompt: `Clasifica y resume objetivamente el texto ya extraído de "${params.fileName.slice(0, 120)}" bajo Derecho Paraguayo.
Reglas:
- Extrae exclusivamente partes, fechas, expedientes, montos en Gs. y obligaciones que consten literalmente en el texto.
- NO inventes datos faltantes.

Texto extraído:
"""
${localOut.extractedText.slice(0, 16000)}
"""`,
        schema: {
          type: 'object',
          properties: {
            classification: {
              type: 'object',
              properties: {
                docType: { type: 'string' },
                fueroProbable: { type: 'string' },
                confidence: { type: 'string' },
              },
              required: ['docType', 'fueroProbable', 'confidence'],
            },
            entities: {
              type: 'object',
              properties: {
                parties: { type: 'array', items: { type: 'string' } },
                dates: { type: 'array', items: { type: 'string' } },
                expedienteNumbers: { type: 'array', items: { type: 'string' } },
                amountsGs: { type: 'array', items: { type: 'string' } },
                obligations: { type: 'array', items: { type: 'string' } },
              },
              required: ['parties', 'dates', 'expedienteNumbers', 'amountsGs', 'obligations'],
            },
            summary: { type: 'string' },
            notes: { type: 'string' },
          },
          required: ['classification', 'entities', 'summary', 'notes'],
        },
      });
      if (semantic.data.classification) classification = semantic.data.classification;
      if (semantic.data.entities) entities = semantic.data.entities;
      if (semantic.data.summary) summary = semantic.data.summary;
      if (semantic.data.notes) extraNotes = `${localOut.notes} · ${semantic.data.notes}`;
    } catch {
      // Mantiene extracción determinística local real aun si Ollama/IA no está activo
      extraNotes = `${localOut.notes} (Clasificación semántica IA omitida: proveedor IA no disponible; entidades detectadas de forma determinística).`;
    }
  }

  return {
    extractedText: localOut.extractedText,
    classification,
    entities,
    summary,
    readableQuality: localOut.readableQuality,
    ocrMethod: localOut.ocrMethod,
    ocrConfidence: localOut.ocrConfidence,
    pages: localOut.pages,
    notes: extraNotes,
    sha256: localOut.sha256,
  };
}

// --- 2) Document Intelligence Q&A aislado sobre RAG privado (#110) ---
export interface PrivateDocQAResult {
  answer: string;
  citations: Array<{ source: string; excerpt: string }>;
  missingInformation: string[];
  confidenceLevel: 'alta' | 'media' | 'insuficiente';
}

export async function runPrivateDocumentQA(
  provider: AIProvider,
  params: {
    tenantId: string;
    question: string;
    expedienteRef?: string;
    docId?: string;
    systemInstruction: string;
  }
): Promise<PrivateDocQAResult & { retrievedChunksCount: number; retrievalMode: string }> {
  const chunks = await retrievePrivateDocChunks({
    tenantId: params.tenantId,
    query: params.question,
    expedienteRef: params.expedienteRef,
    docId: params.docId,
    limit: 6,
    aiProvider: provider,
  });

  if (chunks.length === 0) {
    return {
      answer:
        'No existen fragmentos indexados en este espacio organizacional para responder con respaldo documental. Sube o indexa primero un documento en Documentos y SHA-256.',
      citations: [],
      missingInformation: ['Sin documentos indexados en el alcance seleccionado.'],
      confidenceLevel: 'insuficiente',
      retrievedChunksCount: 0,
      retrievalMode: 'empty',
    };
  }

  const contextStr = chunks
    .map(
      (c) =>
        `[Fuente: ${c.docName} | Exp: ${c.expedienteRef} | Frag. ${c.chunkIndex} | Pág. ~${c.pageEstimate}]\n${c.text}`
    )
    .join('\n\n---\n\n');

  const prompt = `Responde la pregunta jurídica exclusivamente con base en los fragmentos privados del estudio proporcionados abajo.
Pregunta: ${params.question}

Reglas:
- Cada afirmación fáctica debe citar exactamente [NombreArchivo | Frag. X | Pág. ~Y].
- Si un dato no aparece en los fragmentos, indícalo en missingInformation y NO lo supongas.

Fragmentos privados del estudio (organización aislada):
${contextStr}`;

  const result = await provider.generateJson<PrivateDocQAResult>({
    mode: 'AnalisisDocumental',
    tenantId: params.tenantId,
    endpoint: '/api/documents/qa',
    systemInstruction: params.systemInstruction,
    prompt,
    schema: {
      type: 'object',
      properties: {
        answer: { type: 'string' },
        citations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              source: { type: 'string' },
              excerpt: { type: 'string' },
            },
            required: ['source', 'excerpt'],
          },
        },
        missingInformation: { type: 'array', items: { type: 'string' } },
        confidenceLevel: { type: 'string', enum: ['alta', 'media', 'insuficiente'] },
      },
      required: ['answer', 'citations', 'missingInformation', 'confidenceLevel'],
    },
  });

  return {
    ...result.data,
    retrievedChunksCount: chunks.length,
    retrievalMode: chunks[0]?.retrievalMode || 'lexical',
  };
}

// --- 3) Analizador Contractual Especializado & Riesgos (#21, #23) ---
export interface ContractAnalysisResult {
  contractType: string;
  parties: string[];
  objectSummary: string;
  termAndRenewal: {
    duration: string;
    autoRenewalDetected: boolean;
    noticeDeadlineNote: string;
    criticalDates: string[];
  };
  obligationsMatrix: Array<{ party: string; obligation: string; triggerOrDeadline: string }>;
  riskMatrix: Array<{
    clauseTitle: string;
    severity: 'alto' | 'medio' | 'bajo';
    issue: string;
    legalBasisPy: string;
    recommendation: string;
  }>;
  missingClauses: string[];
  overallRisk: 'alto' | 'medio' | 'bajo';
  requiresHumanReview: boolean;
}

export async function runContractAnalysis(
  provider: AIProvider,
  params: {
    documentText: string;
    documentName: string;
    partyRole?: string;
    systemInstruction: string;
    tenantId?: string;
  }
): Promise<ContractAnalysisResult> {
  const prompt = `Ejecuta los agentes #21 Contract Analyzer y #23 Contract Risk sobre el documento "${params.documentName.slice(0, 120)}" bajo legislación de la República del Paraguay (Código Civil Ley 1183/85, Código del Trabajo Ley 213/93, Ley 1034/83, Ley 6822/21 según corresponda).
Rol del cliente que revisa: ${params.partyRole || 'Parte interesada / Asesoría legal'}.

Reglas:
- Distingue cláusulas literalmente pactadas de riesgos interpretativos.
- Detecta cláusulas lesivas o nulas (p. ej. renuncia anticipada de derechos laborales irrenunciables, multas desproporcionadas Art. 671 CC, prórrogas automáticas tácitas sin límite).
- Señala cláusulas faltantes críticas (jurisdicción/competencia Asunción, domicilio especial, confidencialidad, rescisión).

Texto del contrato:
"""
${params.documentText.slice(0, 16000)}
"""`;

  const res = await provider.generateJson<ContractAnalysisResult>({
    mode: 'AnalisisDocumental',
    tenantId: params.tenantId,
    endpoint: '/api/contracts/analyze',
    systemInstruction: params.systemInstruction,
    prompt,
    schema: {
      type: 'object',
      properties: {
        contractType: { type: 'string' },
        parties: { type: 'array', items: { type: 'string' } },
        objectSummary: { type: 'string' },
        termAndRenewal: {
          type: 'object',
          properties: {
            duration: { type: 'string' },
            autoRenewalDetected: { type: 'boolean' },
            noticeDeadlineNote: { type: 'string' },
            criticalDates: { type: 'array', items: { type: 'string' } },
          },
          required: ['duration', 'autoRenewalDetected', 'noticeDeadlineNote', 'criticalDates'],
        },
        obligationsMatrix: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              party: { type: 'string' },
              obligation: { type: 'string' },
              triggerOrDeadline: { type: 'string' },
            },
            required: ['party', 'obligation', 'triggerOrDeadline'],
          },
        },
        riskMatrix: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              clauseTitle: { type: 'string' },
              severity: { type: 'string', enum: ['alto', 'medio', 'bajo'] },
              issue: { type: 'string' },
              legalBasisPy: { type: 'string' },
              recommendation: { type: 'string' },
            },
            required: ['clauseTitle', 'severity', 'issue', 'legalBasisPy', 'recommendation'],
          },
        },
        missingClauses: { type: 'array', items: { type: 'string' } },
        overallRisk: { type: 'string', enum: ['alto', 'medio', 'bajo'] },
        requiresHumanReview: { type: 'boolean' },
      },
      required: [
        'contractType',
        'parties',
        'objectSummary',
        'termAndRenewal',
        'obligationsMatrix',
        'riskMatrix',
        'missingClauses',
        'overallRisk',
        'requiresHumanReview',
      ],
    },
  });

  return res.data;
}

// --- 4) Análisis Integral de Caso + Cronología + Evidencia (#32, #38, #106, #37) ---
export interface CaseAnalysisResult {
  executiveDiagnosis: string;
  claimsAndDefenses: {
    claims: string[];
    possibleDefenses: string[];
    applicableNormsPy: string[];
  };
  timeline: Array<{ dateOrStage: string; event: string; source: string }>;
  evidenceMatrix: Array<{
    fact: string;
    evidenceItem: string;
    status: 'acreditado' | 'parcial' | 'faltante';
    proceduralNote: string;
  }>;
  evidenceGaps: string[];
  hearingChecklist: string[];
  suggestedTasks: Array<{ title: string; urgency: 'alta' | 'media' | 'baja' }>;
}

export async function runCaseAnalysis(
  provider: AIProvider,
  params: {
    expediente: {
      expediente: string;
      caratula: string;
      juzgado: string;
      fuero: string;
      estado: string;
      notasMemoria: string;
    };
    privateChunks: PrivateDocChunk[];
    focus?: string;
    systemInstruction: string;
    tenantId?: string;
  }
): Promise<CaseAnalysisResult> {
  const docsBlock =
    params.privateChunks.length > 0
      ? params.privateChunks
          .map((c) => `[${c.docName} · Frag. ${c.chunkIndex}]: ${c.text}`)
          .join('\n\n')
      : 'Sin piezas documentales indexadas todavía en este expediente.';

  const prompt = `Ejecuta los agentes #32 Case Analysis, #38 Procedural Timeline, #106 Evidence Organization y #37 Evidence Analysis para el expediente paraguayo:
- Expediente: ${params.expediente.expediente}
- Carátula: ${params.expediente.caratula}
- Juzgado: ${params.expediente.juzgado}
- Fuero: ${params.expediente.fuero}
- Estado: ${params.expediente.estado}
- Notas de memoria: ${params.expediente.notasMemoria}
${params.focus ? `- Enfoque solicitado por el abogado: ${params.focus}` : ''}

Piezas documentales privadas indexadas:
${docsBlock}

Reglas:
- NO inventes fechas, pruebas ni actuaciones inexistentes. Si falta prueba documental, decláralo en evidenceGaps y marca status "faltante".
- Propón tareas accionables concretas (sin crear fechas ficticias).`;

  const res = await provider.generateJson<CaseAnalysisResult>({
    mode: 'AnalisisDocumental',
    tenantId: params.tenantId,
    endpoint: '/api/cases/analyze',
    systemInstruction: params.systemInstruction,
    prompt,
    schema: {
      type: 'object',
      properties: {
        executiveDiagnosis: { type: 'string' },
        claimsAndDefenses: {
          type: 'object',
          properties: {
            claims: { type: 'array', items: { type: 'string' } },
            possibleDefenses: { type: 'array', items: { type: 'string' } },
            applicableNormsPy: { type: 'array', items: { type: 'string' } },
          },
          required: ['claims', 'possibleDefenses', 'applicableNormsPy'],
        },
        timeline: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              dateOrStage: { type: 'string' },
              event: { type: 'string' },
              source: { type: 'string' },
            },
            required: ['dateOrStage', 'event', 'source'],
          },
        },
        evidenceMatrix: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              fact: { type: 'string' },
              evidenceItem: { type: 'string' },
              status: { type: 'string', enum: ['acreditado', 'parcial', 'faltante'] },
              proceduralNote: { type: 'string' },
            },
            required: ['fact', 'evidenceItem', 'status', 'proceduralNote'],
          },
        },
        evidenceGaps: { type: 'array', items: { type: 'string' } },
        hearingChecklist: { type: 'array', items: { type: 'string' } },
        suggestedTasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              urgency: { type: 'string', enum: ['alta', 'media', 'baja'] },
            },
            required: ['title', 'urgency'],
          },
        },
      },
      required: [
        'executiveDiagnosis',
        'claimsAndDefenses',
        'timeline',
        'evidenceMatrix',
        'evidenceGaps',
        'hearingChecklist',
        'suggestedTasks',
      ],
    },
  });

  return res.data;
}

// --- 5) Validación Formal y Estilo Forense PY (#19, #20) ---
export interface DocumentValidationResult {
  scorePct: number;
  status: 'apto_para_revision_humana' | 'requiere_completar_campos' | 'observaciones_criticas';
  missingPlaceholders: string[];
  formalChecklist: Array<{ item: string; passed: boolean; note: string }>;
  styleSuggestions: string[];
  citationAlerts: string[];
}

export async function runDocumentValidation(
  provider: AIProvider | null,
  params: {
    draftText: string;
    docType: string;
    materia: string;
    systemInstruction: string;
    tenantId?: string;
  }
): Promise<DocumentValidationResult> {
  const placeholders = Array.from(
    new Set(params.draftText.match(/\[COMPLETAR:[^\]]+\]/gi) || [])
  );
  const hasEncabezado = /(abogado|matr[ií]cula|juzgado|objeto|se[ñn]or juez|contrato)/i.test(
    params.draftText
  );
  const hasHechos = /(hechos|antecedentes|primera|objeto)/i.test(params.draftText);
  const hasDerecho = /(derecho|ley\s+\d+|c[oó]digo|constituci[oó]n|art\.?)/i.test(
    params.draftText
  );
  const hasPetitorio = /(petitorio|por tanto|cl[aá]usula|solicito|dign[eé]|resolver)/i.test(
    params.draftText
  );

  const deterministicChecklist = [
    {
      item: 'Identificación profesional y autoridad/destinatario',
      passed: hasEncabezado,
      note: hasEncabezado ? 'Presente en encabezado.' : 'Agregar autoridad, juzgado o comparecientes.',
    },
    {
      item: 'Sección fáctica / antecedentes u objeto',
      passed: hasHechos,
      note: hasHechos ? 'Estructura fáctica detectada.' : 'Incorporar relato cronológico de hechos u objeto.',
    },
    {
      item: 'Fundamentación normativa paraguaya',
      passed: hasDerecho,
      note: hasDerecho ? 'Citas legales detectadas (verificar vigencia).' : 'Falta citar base normativa PY aplicable.',
    },
    {
      item: 'Petitorio o cláusulas finales congruentes',
      passed: hasPetitorio,
      note: hasPetitorio ? 'Cierre formal presente.' : 'Incluir petitorio expreso o cláusula de cierre.',
    },
    {
      item: 'Sin campos pendientes [COMPLETAR: ...]',
      passed: placeholders.length === 0,
      note:
        placeholders.length === 0
          ? 'Todos los campos completados.'
          : `Faltan ${placeholders.length} campo(s) por completar antes de presentación.`,
    },
  ];

  const basePassedCount = deterministicChecklist.filter((c) => c.passed).length;
  let scorePct = Math.round((basePassedCount / deterministicChecklist.length) * 100);
  let styleSuggestions: string[] = [];
  let citationAlerts: string[] = [];

  if (provider) {
    try {
      const llmAudit = await provider.generateJson<{
        styleSuggestions: string[];
        citationAlerts: string[];
      }>({
        mode: 'RedactorForense',
        tenantId: params.tenantId,
        endpoint: '/api/documents/validate',
        systemInstruction: params.systemInstruction,
        prompt: `Revisa brevemente como agente #19 Legal Style y #20 Validator el siguiente borrador "${params.docType}" (${params.materia}) en Paraguay. Señala mejoras puntuales de estilo forense y posibles alertas de citas normativas a confirmar en BACN/CSJ:\n\n${params.draftText.slice(0, 9000)}`,
        schema: {
          type: 'object',
          properties: {
            styleSuggestions: { type: 'array', items: { type: 'string' } },
            citationAlerts: { type: 'array', items: { type: 'string' } },
          },
          required: ['styleSuggestions', 'citationAlerts'],
        },
      });
      styleSuggestions = llmAudit.data.styleSuggestions || [];
      citationAlerts = llmAudit.data.citationAlerts || [];
    } catch {
      styleSuggestions = ['Verificar concordancia entre hechos narrados y petitorio final en lenguaje forense paraguayo.'];
      citationAlerts = ['Contrastar artículos citados en BACN (bacn.gov.py) antes de firmar.'];
    }
  } else {
    styleSuggestions = ['Validación estructural determinística completada (revisión de estilo IA opcional).'];
    citationAlerts = ['Contrastar artículos citados en BACN (bacn.gov.py) antes de firmar.'];
  }

  if (citationAlerts.length > 0 && scorePct > 85) {
    scorePct = 85;
  }

  const status: DocumentValidationResult['status'] =
    placeholders.length > 0
      ? 'requiere_completar_campos'
      : basePassedCount < 4
        ? 'observaciones_criticas'
        : 'apto_para_revision_humana';

  return {
    scorePct,
    status,
    missingPlaceholders: placeholders,
    formalChecklist: deterministicChecklist,
    styleSuggestions,
    citationAlerts,
  };
}

// --- 6) Client Intake, Triage y Document Collection Checklist (#112, #122, #128) ---
export interface ClientTriageResult {
  materiaRecomendada: string;
  subEspecialidadPy: string;
  urgencia: 'critica_inmediata' | 'alta' | 'media' | 'ordinaria';
  justificacionUrgencia: string;
  conflictoOAtencionHumana: string;
  resumenEstructurado: string;
  documentChecklist: Array<{ documento: string; obligatorio: boolean; motivo: string }>;
  suggestedTasks: Array<{ titulo: string; plazoSugerido: string }>;
}

export async function runClientTriage(
  provider: AIProvider,
  params: {
    description: string;
    clientName: string;
    clientType: string;
    systemInstruction: string;
    tenantId?: string;
  }
): Promise<ClientTriageResult> {
  const prompt = `Ejecuta los agentes #112 Client Intake, #122 Legal Triage y #128 Document Collection para un nuevo asunto en Paraguay:
- Solicitante: ${params.clientName} (${params.clientType})
- Relato inicial: ${params.description.slice(0, 5000)}

Reglas:
- Clasifica en una de las 14 materias de LexIAParaguay (Laboral, Civil, Procesal Civil, Comercial, Penal, Procesal Penal, Constitucional, Administrativo, Contencioso Administrativo, Tributario, Electoral, Niñez, Notarial, Registral).
- Evalúa urgencia procesal (plazos perentorios, medidas cautelares, audiencias próximas, prescripción).
- Genera lista realista de documentos que el cliente debe aportar en Paraguay.
- NO inventes fechas ni montos.`;

  const res = await provider.generateJson<ClientTriageResult>({
    mode: 'AnalisisDocumental',
    tenantId: params.tenantId,
    endpoint: '/api/intake/triage',
    systemInstruction: params.systemInstruction,
    prompt,
    schema: {
      type: 'object',
      properties: {
        materiaRecomendada: { type: 'string' },
        subEspecialidadPy: { type: 'string' },
        urgencia: { type: 'string', enum: ['critica_inmediata', 'alta', 'media', 'ordinaria'] },
        justificacionUrgencia: { type: 'string' },
        conflictoOAtencionHumana: { type: 'string' },
        resumenEstructurado: { type: 'string' },
        documentChecklist: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              documento: { type: 'string' },
              obligatorio: { type: 'boolean' },
              motivo: { type: 'string' },
            },
            required: ['documento', 'obligatorio', 'motivo'],
          },
        },
        suggestedTasks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              titulo: { type: 'string' },
              plazoSugerido: { type: 'string' },
            },
            required: ['titulo', 'plazoSugerido'],
          },
        },
      },
      required: [
        'materiaRecomendada',
        'subEspecialidadPy',
        'urgencia',
        'justificacionUrgencia',
        'conflictoOAtencionHumana',
        'resumenEstructurado',
        'documentChecklist',
        'suggestedTasks',
      ],
    },
  });

  return res.data;
}

export function getOrchestratorSummary(options?: {
  aiHealthy?: boolean;
  dbPersistent?: boolean;
}) {
  return getAgentsVerificationSummary(options);
}
