import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileCheck2,
  FileSearch,
  FileSignature,
  FolderArchive,
  MessageSquareText,
  PenTool,
  Printer,
  ScanText,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { buildApiEndpoint, INTEGRATION_CONFIG } from '../../config/integration';
import { getWorkspaceRequestHeaders, isSessionAuthenticated } from '../../services/persistence';
import { DEMO_CONTRACT_TEXT, type CaseRecord, type StoredDocumentRecord } from './workspaceTypes';
import { MATERIAS } from '../../data/legalData';
import { ARCHITECTURAL_MEDIA } from '../../data/institutionalContent';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';

interface DocumentAnalysisResult {
  resumen?: string;
  risks?: Array<{ lvl: string; t: string; d: string; art: string }>;
  dates?: Array<{ label: string; value: string; desc: string }>;
  vigencia?: { label?: string; value?: string; desc?: string };
  suggestedQuestions?: string[];
}

interface OcrExtractResponse {
  extractedText: string;
  classification: { docType: string; fueroProbable: string; confidence: string };
  entities: {
    parties: string[];
    dates: string[];
    expedienteNumbers: string[];
    amountsGs: string[];
    obligations: string[];
  };
  summary: string;
  readableQuality: string;
  ocrMethod?: 'pdf_native' | 'tesseract_ocr' | 'plain_text';
  ocrConfidence?: number | null;
  jobId?: string;
  pages?: Array<{ pageNumber: number; extractionMethod: string; confidence: number | null }>;
  notes: string;
  indexedDoc?: { docId: string; chunkCount: number; docName: string; expedienteRef: string } | null;
}

interface ContractAnalysisResponse {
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
  humanReviewItem?: { id: string; status: string } | null;
}

interface IndexedDocMeta {
  docId: string;
  docName: string;
  docType: string;
  expedienteRef: string;
  ocrMethod?: string;
  pageCount?: number;
  storageKey?: string | null;
  chunkCount: number;
  charCount: number;
  indexedAt: string;
}

interface PrivateDocQAResponse {
  answer: string;
  citations: Array<{ source: string; excerpt: string }>;
  missingInformation: string[];
  confidenceLevel: 'alta' | 'media' | 'insuficiente';
  retrievedChunksCount: number;
}

interface DocumentosViewProps {
  documents: StoredDocumentRecord[];
  onAddDocument: (doc: StoredDocumentRecord) => void;
  expedientes: CaseRecord[];
  onOpenChatWithDocQuery: (query: string, materia: string) => void;
  onBackToHome?: () => void;
}

async function computeSha256Hex(input: ArrayBuffer | string): Promise<string> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return 'No disponible en este navegador';
  }
  const buffer = typeof input === 'string' ? new TextEncoder().encode(input).buffer : input;
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo codificar el archivo.'));
    reader.readAsDataURL(file);
  });
}

export const DocumentosView: React.FC<DocumentosViewProps> = ({
  documents,
  onAddDocument,
  expedientes,
  onOpenChatWithDocQuery,
  onBackToHome,
}) => {
  const [docName, setDocName] = useState('Documento sin título');
  const [docText, setDocText] = useState('');
  const [selectedExpRef, setSelectedExpRef] = useState(expedientes[0]?.expediente || 'Sin vincular');
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [sha256Hash, setSha256Hash] = useState<string>('');

  const [rightTab, setRightTab] = useState<'diagnostico' | 'contrato' | 'qa'>('diagnostico');

  const [analyzing, setAnalyzing] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [contractLoading, setContractLoading] = useState(false);
  const [analyzeSeconds, setAnalyzeSeconds] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [analysisResult, setAnalysisResult] = useState<DocumentAnalysisResult | null>(null);
  const [ocrResult, setOcrResult] = useState<OcrExtractResponse | null>(null);
  const [contractResult, setContractResult] = useState<ContractAnalysisResponse | null>(null);
  const [partyRole, setPartyRole] = useState('Parte revisora / Cliente');

  const [indexedDocs, setIndexedDocs] = useState<IndexedDocMeta[]>([]);
  const [qaQuestion, setQaQuestion] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaResult, setQaResult] = useState<PrivateDocQAResponse | null>(null);

  const loadIndexedDocs = async () => {
    if (!isSessionAuthenticated()) {
      setIndexedDocs([]);
      return;
    }
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.documentsIndexed), {
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(),
      });
      if (res.status === 401) {
        setIndexedDocs([]);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as { documents?: IndexedDocMeta[] };
        setIndexedDocs(Array.isArray(data.documents) ? data.documents : []);
      }
    } catch {
      // Mantiene lista actual
    }
  };

  useEffect(() => {
    void loadIndexedDocs();
  }, []);

  useEffect(() => {
    if (!analyzing && !ocrLoading && !contractLoading && !qaLoading) {
      setAnalyzeSeconds(0);
      return;
    }
    const timer = setInterval(() => setAnalyzeSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [analyzing, ocrLoading, contractLoading, qaLoading]);

  const handleLoadDemoContract = async () => {
    setDocName('Contrato Laboral Demostrativo.txt');
    setDocText(DEMO_CONTRACT_TEXT);
    setFileNotice('Texto demostrativo cargado para probar análisis contractual y extracción.');
    setAnalysisError(null);
    setAnalysisResult(null);
    setContractResult(null);
    const hash = await computeSha256Hex(DEMO_CONTRACT_TEXT);
    setSha256Hash(hash);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDocName(file.name);
    setAnalysisError(null);
    setAnalysisResult(null);
    setContractResult(null);
    setOcrResult(null);

    try {
      const arrayBuf = await file.arrayBuffer();
      const hash = await computeSha256Hex(arrayBuf);
      setSha256Hash(hash);

      const isPdfOrImage =
        file.type === 'application/pdf' ||
        file.type.startsWith('image/') ||
        /\.(pdf|png|jpe?g|webp)$/i.test(file.name);

      if (isPdfOrImage) {
        setOcrLoading(true);
        setFileNotice(
          `Ejecutando OCR Multimodal (#101-#104) sobre "${file.name}" e indexando en RAG privado...`
        );
        const dataUrl = await fileToBase64(file);
        const inferredMime =
          file.type ||
          (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');

        const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.documentsOcrExtract), {
          method: 'POST',
          credentials: 'include',
          headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            fileName: file.name,
            mimeType: inferredMime,
            base64Data: dataUrl,
            expedienteRef: selectedExpRef,
            sha256: hash,
            autoIndex: true,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || `No fue posible ejecutar OCR (HTTP ${res.status}).`);
        }

        const ocr = data as OcrExtractResponse;
        setOcrResult(ocr);
        setDocText((ocr.extractedText || '').slice(0, 22000));
        setFileNotice(
          `OCR completado (${ocr.classification?.docType || 'Documento'} · ${ocr.indexedDoc?.chunkCount || 0} fragmentos indexados).`
        );
        onAddDocument({
          id: `doc-${Date.now()}`,
          nombre: file.name,
          tipo: ocr.classification?.docType || inferredMime,
          expedienteRef: selectedExpRef,
          fechaCarga: new Date().toLocaleDateString('es-PY'),
          sha256: hash,
          contenido: (ocr.extractedText || '').slice(0, 22000),
        });
        void loadIndexedDocs();
        return;
      }

      const decoded = new TextDecoder('utf-8', { fatal: false }).decode(arrayBuf);
      const printableRatio =
        decoded.length > 0
          ? decoded.replace(/[^\x20-\x7E\u00C0-\u024F\n\r\t]/g, '').length / decoded.length
          : 0;

      if (printableRatio > 0.72 && decoded.trim().length > 20) {
        const sliced = decoded.slice(0, 18000);
        setDocText(sliced);
        setFileNotice(`Archivo de texto leído (${Math.round(file.size / 1024)} KB) y SHA-256 calculado.`);
        onAddDocument({
          id: `doc-${Date.now()}`,
          nombre: file.name,
          tipo: file.type || 'Texto / Documento',
          expedienteRef: selectedExpRef,
          fechaCarga: new Date().toLocaleDateString('es-PY'),
          sha256: hash,
          contenido: sliced,
        });
      } else {
        setDocText('');
        setFileNotice(
          `El archivo "${file.name}" no es texto plano. Para archivos escaneados usa formato PDF, PNG o JPG para activar OCR multimodal.`
        );
      }
    } catch (err: unknown) {
      setAnalysisError(err instanceof Error ? err.message : 'Error procesando el archivo.');
      setFileNotice('No se pudo completar la lectura/OCR del archivo seleccionado.');
    } finally {
      setOcrLoading(false);
      e.target.value = '';
    }
  };

  const handleIndexCurrentText = async () => {
    if (!docText.trim()) return;
    setOcrLoading(true);
    setAnalysisError(null);
    try {
      const hash = await computeSha256Hex(docText);
      setSha256Hash(hash);

      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.documentsOcrExtract), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          fileName: docName,
          rawText: docText,
          expedienteRef: selectedExpRef,
          sha256: hash,
          autoIndex: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Error indexando documento (HTTP ${res.status}).`);
      }
      const ocr = data as OcrExtractResponse;
      setOcrResult(ocr);
      setFileNotice(
        `Documento clasificado (${ocr.classification.docType}) e indexado en RAG privado (${ocr.indexedDoc?.chunkCount || 1} fragmentos).`
      );
      onAddDocument({
        id: `doc-${Date.now()}`,
        nombre: docName,
        tipo: ocr.classification.docType || 'Texto indexado',
        expedienteRef: selectedExpRef,
        fechaCarga: new Date().toLocaleDateString('es-PY'),
        sha256: hash,
        contenido: docText,
      });
      void loadIndexedDocs();
    } catch (err: unknown) {
      setAnalysisError(err instanceof Error ? err.message : 'Error al clasificar e indexar.');
    } finally {
      setOcrLoading(false);
    }
  };

  const handleAnalyzeDocument = async () => {
    if (!docText.trim()) {
      setAnalysisError('Ingresa o carga un texto documental legible antes de iniciar el análisis.');
      return;
    }

    setRightTab('diagnostico');
    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const hash = await computeSha256Hex(docText);
      setSha256Hash(hash);

      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.analyzeDocument), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          documentText: docText,
          documentName: docName,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error || `No fue posible analizar el documento (HTTP ${res.status}).`
        );
      }

      setAnalysisResult(data as DocumentAnalysisResult);
    } catch (err: unknown) {
      setAnalysisResult(null);
      setAnalysisError(
        err instanceof Error ? err.message : 'Error ejecutando el análisis documental con IA.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeContract = async () => {
    if (!docText.trim()) {
      setAnalysisError('Carga o pega el texto de un contrato antes de ejecutar la revisión.');
      return;
    }
    setRightTab('contrato');
    setContractLoading(true);
    setAnalysisError(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.contractsAnalyze), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          documentText: docText,
          documentName: docName,
          partyRole,
          expedienteRef: selectedExpRef,
          sendToHumanReview: false,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `No fue posible analizar el contrato (HTTP ${res.status}).`);
      }
      setContractResult(data as ContractAnalysisResponse);
    } catch (err: unknown) {
      setContractResult(null);
      setAnalysisError(err instanceof Error ? err.message : 'Error en análisis contractual.');
    } finally {
      setContractLoading(false);
    }
  };

  const handleRunPrivateQA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim()) return;
    setQaLoading(true);
    setAnalysisError(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.documentsQa), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          question: qaQuestion.trim(),
          expedienteRef: selectedExpRef !== 'Sin vincular' ? selectedExpRef : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `No fue posible ejecutar Q&A (HTTP ${res.status}).`);
      }
      setQaResult(data as PrivateDocQAResponse);
    } catch (err: unknown) {
      setAnalysisError(err instanceof Error ? err.message : 'Error consultando RAG documental.');
    } finally {
      setQaLoading(false);
    }
  };

  const handleDownloadIndexed = async (docId: string, fileName: string) => {
    try {
      const res = await fetch(
        buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.documentsIndexed}/${encodeURIComponent(docId)}/download`),
        {
          method: 'GET',
          credentials: 'include',
          headers: getWorkspaceRequestHeaders(),
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setAnalysisError(data?.error || `No se pudo descargar el documento (HTTP ${res.status}).`);
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || `documento_${docId}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setAnalysisError('Error descargando el archivo privado.');
    }
  };

  const handleDeleteIndexed = async (docId: string) => {
    try {
      await fetch(buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.documentsIndexed}/${encodeURIComponent(docId)}`), {
        method: 'DELETE',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(),
      });
      void loadIndexedDocs();
    } catch {
      // Mantiene estado
    }
  };

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulos 08, 09 y 11 · Motor Documental + OCR + RAG Privado"
        title="Gestor Documental, OCR Multimodal, Contratos y SHA-256"
        description="Digitaliza PDFs o imágenes mediante OCR (#101-#104), audita contratos (#21/#23), consulta fojas indexadas aisladas (#110) y calcula huella SHA-256."
        image={ARCHITECTURAL_MEDIA.arquitecturaTech}
        imageAlt="Arquitectura documental tecnológica de LexIAParaguay"
        onBackToHome={onBackToHome}
      />

      <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-5 items-start">
        {/* Left: Input + OCR + Actions */}
        <div className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="min-w-0">
              <p className="text-xs font-mono-tech uppercase tracking-wider lex-gold-text">
                Archivo en revisión
              </p>
              <h2 className="font-serif-display text-2xl font-semibold mt-0.5 text-[var(--text)] truncate">
                {docName}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer hover:opacity-90 transition">
                <Upload className="w-3.5 h-3.5" />
                <span>{ocrLoading ? `OCR (${analyzeSeconds}s)...` : 'Subir PDF / Imagen / TXT'}</span>
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json,.pdf,.png,.jpg,.jpeg,.webp"
                  onChange={handleFileUpload}
                  disabled={ocrLoading}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => void handleLoadDemoContract()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-2)] transition cursor-pointer"
              >
                <span>Ejemplo demostrativo</span>
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Nombre del documento
              </span>
              <input
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E]"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Vincular a expediente (RAG aislado)
              </span>
              <select
                value={selectedExpRef}
                onChange={(e) => setSelectedExpRef(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
              >
                <option value="Sin vincular">Sin vincular</option>
                {expedientes.map((exp) => (
                  <option key={exp.id} value={exp.expediente}>
                    {exp.expediente} · {exp.fuero}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {fileNotice && (
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-2)]">
              {fileNotice}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)] mb-1.5">
              Texto extraído / Contenido del contrato, resolución o escrito
            </label>
            <textarea
              rows={11}
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              placeholder="Sube un PDF o imagen escaneada para activar OCR Multimodal (#101), o pega aquí el texto del contrato / escrito..."
              className="w-full p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] outline-none text-xs sm:text-sm leading-relaxed text-[var(--text)]"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void handleAnalyzeDocument()}
              disabled={analyzing || !docText.trim()}
              className="px-3.5 py-2.5 min-h-[42px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
            >
              <FileSearch className="w-3.5 h-3.5 shrink-0" />
              <span>{analyzing ? `Analizando (${analyzeSeconds}s)` : 'Riesgos IA'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleAnalyzeContract()}
              disabled={contractLoading || !docText.trim()}
              className="px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[#D6B25E]/60 bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition cursor-pointer disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 lex-gold-text" />
              <span>
                {contractLoading ? `Revisando (${analyzeSeconds}s)` : 'Contrato (#21/#23)'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleIndexCurrentText()}
              disabled={ocrLoading || !docText.trim()}
              className="px-3.5 py-2.5 min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-2)] transition cursor-pointer disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
            >
              <ScanText className="w-3.5 h-3.5 shrink-0" />
              <span>{ocrLoading ? 'Indexando...' : 'Clasificar e Indexar RAG'}</span>
            </button>
          </div>
        </div>

        {/* Right: Tabbed Multi-Agent Output + SHA-256 + Folder */}
        <div className="space-y-4">
          <div className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'diagnostico', label: 'OCR y Diagnóstico' },
                  { id: 'contrato', label: 'Contratos (#21/#23)' },
                  { id: 'qa', label: `Q&A RAG (${indexedDocs.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setRightTab(t.id as typeof rightTab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      rightTab === t.id
                        ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F]'
                        : 'bg-[var(--surface-2)] text-[var(--text-2)] hover:text-[var(--text)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {analysisError && (
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">No se pudo completar la operación</div>
                  <p className="mt-1 leading-relaxed">{analysisError}</p>
                </div>
              </div>
            )}

            {/* TAB 1: OCR + Diagnóstico general */}
            {rightTab === 'diagnostico' && (
              <div className="space-y-4">
                {ocrResult && (
                  <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--text)]">
                        Extracción OCR y Entidades (#101-#104)
                      </span>
                      <span className="font-mono-tech text-[11px] lex-gold-text">
                        {ocrResult.classification.docType} · {ocrResult.classification.fueroProbable}
                        {ocrResult.ocrMethod ? ` · ${ocrResult.ocrMethod}` : ''}
                      </span>
                    </div>
                    {ocrResult.jobId && (
                      <div className="font-mono-tech text-[10.5px] text-[var(--text-3)]">
                        Job ingesta: {ocrResult.jobId}
                        {ocrResult.pages ? ` · ${ocrResult.pages.length} pág.` : ''}
                      </div>
                    )}
                    <p className="text-[var(--text-2)] leading-relaxed">{ocrResult.summary}</p>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                      <div>
                        <span className="font-semibold text-[var(--text)]">Partes: </span>
                        <span className="text-[var(--text-2)]">
                          {ocrResult.entities.parties.join(', ') || 'No detectadas'}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold text-[var(--text)]">Fechas/Montos: </span>
                        <span className="text-[var(--text-2)]">
                          {[...ocrResult.entities.dates, ...ocrResult.entities.amountsGs].join(', ') ||
                            'No detectados'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {!analysisResult && !ocrResult && !analysisError && (
                  <p className="text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
                    Sube un PDF/imagen escaneada o pega un texto y ejecuta «Riesgos IA», «Contrato (#21/#23)» o «Clasificar e Indexar RAG».
                  </p>
                )}

                {analysisResult && (
                  <div className="space-y-3">
                    {analysisResult.resumen && (
                      <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs leading-relaxed text-[var(--text)]">
                        <span className="font-semibold block mb-1">Resumen del documento:</span>
                        {analysisResult.resumen}
                      </div>
                    )}

                    {analysisResult.risks && analysisResult.risks.length > 0 && (
                      <div className="space-y-2">
                        {analysisResult.risks.map((risk, idx) => (
                          <div
                            key={`${risk.t}-${idx}`}
                            className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[var(--text)]">{risk.t}</span>
                              <span className="font-mono-tech text-[10.5px] lex-gold-text uppercase font-semibold">
                                {risk.lvl}
                              </span>
                            </div>
                            <p className="text-[var(--text-2)] leading-relaxed">{risk.d}</p>
                            {risk.art && (
                              <div className="font-mono-tech text-[11px] text-[var(--text-3)]">
                                {risk.art}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {analysisResult.suggestedQuestions && analysisResult.suggestedQuestions.length > 0 && (
                      <div className="space-y-1.5">
                        {analysisResult.suggestedQuestions.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => onOpenChatWithDocQuery(q, 'Civil')}
                            className="w-full text-left text-xs px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] text-[var(--text)] transition cursor-pointer"
                          >
                            ↳ {q}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: Análisis Contractual (#21 / #23) */}
            {rightTab === 'contrato' && (
              <div className="space-y-3 text-xs">
                <label className="block">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                    Rol de tu cliente en el contrato
                  </span>
                  <input
                    value={partyRole}
                    onChange={(e) => setPartyRole(e.target.value)}
                    className="mt-1 w-full h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                  />
                </label>

                {!contractResult ? (
                  <p className="text-[var(--text-2)] leading-relaxed">
                    Presiona «Contrato (#21/#23)» para extraer partes, vigencia/renovación automática, fechas de preaviso, matriz de obligaciones, riesgos bajo CC/CT y cláusulas faltantes.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text)]">
                          {contractResult.contractType}
                        </span>
                        <span className="font-mono-tech uppercase font-semibold lex-gold-text">
                          Riesgo {contractResult.overallRisk}
                        </span>
                      </div>
                      <p className="text-[var(--text-2)]">{contractResult.objectSummary}</p>
                      <div className="text-[11px] text-[var(--text-3)]">
                        Vigencia: {contractResult.termAndRenewal.duration} · Renovación automática:{' '}
                        {contractResult.termAndRenewal.autoRenewalDetected ? 'Sí detectada' : 'No'} ·{' '}
                        {contractResult.termAndRenewal.noticeDeadlineNote}
                      </div>
                      {contractResult.humanReviewItem && (
                        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 pt-1">
                          Compuerta #157 activada: enviado automáticamente a cola de Revisión Humana ({contractResult.humanReviewItem.id}).
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {contractResult.riskMatrix.map((rm, idx) => (
                        <div
                          key={`${rm.clauseTitle}-${idx}`}
                          className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[var(--text)]">{rm.clauseTitle}</span>
                            <span className="font-mono-tech uppercase text-[10.5px] lex-gold-text">
                              {rm.severity}
                            </span>
                          </div>
                          <p className="text-[var(--text-2)]">{rm.issue}</p>
                          <div className="text-[11px] text-[var(--text-3)]">
                            Base PY: {rm.legalBasisPy} · Sugerencia: {rm.recommendation}
                          </div>
                        </div>
                      ))}
                    </div>

                    {contractResult.missingClauses.length > 0 && (
                      <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[11px] text-[var(--text-2)]">
                        <strong className="text-[var(--text)]">Cláusulas faltantes recomendadas: </strong>
                        {contractResult.missingClauses.join(' · ')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Document Intelligence Q&A (#110) */}
            {rightTab === 'qa' && (
              <div className="space-y-3 text-xs">
                <form onSubmit={handleRunPrivateQA} className="flex gap-2">
                  <input
                    value={qaQuestion}
                    onChange={(e) => setQaQuestion(e.target.value)}
                    placeholder="Pregunta sobre los documentos indexados de este estudio..."
                    className="flex-1 h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={qaLoading || !qaQuestion.trim()}
                    className="h-10 px-3.5 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>{qaLoading ? 'Consultando...' : 'Preguntar'}</span>
                  </button>
                </form>

                {qaResult && (
                  <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono-tech text-[var(--text-3)]">
                      <span>Fragmentos recuperados: {qaResult.retrievedChunksCount}</span>
                      <span className="lex-gold-text uppercase">Confianza {qaResult.confidenceLevel}</span>
                    </div>
                    <p className="text-[var(--text)] leading-relaxed whitespace-pre-line">
                      {qaResult.answer}
                    </p>
                    {qaResult.citations.length > 0 && (
                      <div className="space-y-1 pt-2 border-t border-[var(--border)]">
                        {qaResult.citations.map((c, idx) => (
                          <div key={idx} className="text-[11px] text-[var(--text-2)]">
                            <span className="font-mono-tech lex-gold-text">[{c.source}]</span> {c.excerpt}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  <div className="text-[11px] font-semibold text-[var(--text-3)] uppercase">
                    Índice RAG Privado Aislado ({indexedDocs.length})
                  </div>
                  {indexedDocs.length === 0 ? (
                    <p className="text-[var(--text-3)]">
                      Sube un PDF/imagen o presiona «Clasificar e Indexar RAG» para poblar la base privada.
                    </p>
                  ) : (
                    indexedDocs.map((d) => (
                      <div
                        key={d.docId}
                        className="p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--text)] truncate">{d.docName}</div>
                          <div className="text-[10.5px] font-mono-tech text-[var(--text-3)]">
                            {d.expedienteRef} · {d.chunkCount} fragmentos · {d.docType}
                            {d.ocrMethod ? ` · ${d.ocrMethod}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {d.storageKey && (
                            <button
                              type="button"
                              onClick={() => void handleDownloadIndexed(d.docId, d.docName)}
                              aria-label="Descargar archivo privado"
                              title="Descargar archivo original"
                              className="text-[var(--text-3)] hover:text-[#2F5FFF] dark:hover:text-[#E7C878] p-1 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteIndexed(d.docId)}
                            aria-label="Eliminar del índice RAG"
                            className="text-[var(--text-3)] hover:text-red-500 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Módulo 11: Integridad SHA-256 */}
          <div className="lex-card rounded-[24px] p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <FileSignature className="w-4 h-4 lex-gold-text" />
              <h3 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                Integridad SHA-256 y Servicios de Confianza (Ley 6822/21)
              </h3>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
              <div className="text-[10.5px] uppercase tracking-wider text-[var(--text-3)] font-semibold mb-1">
                Huella SHA-256 calculada en navegador
              </div>
              <div className="font-mono-tech text-[11px] break-all text-[var(--text)]">
                {sha256Hash || 'Carga o escribe un documento para calcular su huella SHA-256.'}
              </div>
            </div>
          </div>

          {/* Gestor Documental Local */}
          <div className="lex-card rounded-[24px] p-5 space-y-2.5">
            <h3 className="font-serif-display text-lg font-semibold flex items-center gap-2 text-[var(--text)]">
              <FolderArchive className="w-4 h-4 lex-gold-text" />
              <span>Documentos en carpeta ({documents.length})</span>
            </h3>
            {documents.length === 0 ? (
              <p className="text-xs text-[var(--text-3)]">
                Aún no guardaste documentos en este espacio de trabajo.
              </p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setDocName(doc.nombre);
                      setDocText(doc.contenido);
                      setSha256Hash(doc.sha256 || '');
                    }}
                    className="w-full text-left p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate text-[var(--text)]">
                        {doc.nombre}
                      </div>
                      <div className="text-[11px] text-[var(--text-3)]">
                        {doc.expedienteRef} · {doc.fechaCarga}
                      </div>
                    </div>
                    <FileCheck2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export interface RedactorDraftFields {
  docType: string;
  materia: string;
  abogado: string;
  matricula: string;
  actor: string;
  demandado: string;
  juzgado: string;
  domicilio: string;
  hechos: string;
  montoGs: string;
}

interface RedactorViewProps {
  fields: RedactorDraftFields;
  onChangeFields: (next: RedactorDraftFields) => void;
  onSendCaseToChat: (query: string, materia: string) => void;
  onBackToHome?: () => void;
}

interface DocumentValidationResponse {
  scorePct: number;
  status: 'apto_para_revision_humana' | 'requiere_completar_campos' | 'observaciones_criticas';
  missingPlaceholders: string[];
  formalChecklist: Array<{ item: string; passed: boolean; note: string }>;
  styleSuggestions: string[];
  citationAlerts: string[];
  humanReviewItem?: { id: string; status: string } | null;
}

const DOC_TYPES = [
  'Demanda Laboral por Despido',
  'Contestación de Demanda',
  'Recurso de Reposición y Apelación en Subsidio',
  'Escrito Judicial / Solicitud General',
  'Contrato Privado Civil / Comercial',
  'Informe o Dictamen Jurídico',
  'Notificación / Intimación Extrajudicial',
];

export const RedactorView: React.FC<RedactorViewProps> = ({
  fields,
  onChangeFields,
  onSendCaseToChat,
  onBackToHome,
}) => {
  const [aiDraftText, setAiDraftText] = useState<string>('');
  const [drafting, setDrafting] = useState(false);
  const [validating, setValidating] = useState(false);
  const [draftSeconds, setDraftSeconds] = useState(0);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [validationResult, setValidationResult] = useState<DocumentValidationResponse | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState<
    'none' | 'pending_review' | 'approved' | 'changes_requested' | 'rejected'
  >('none');
  const [reviewerName, setReviewerName] = useState(fields.abogado || '');
  const [reviewerMatricula, setReviewerMatricula] = useState(fields.matricula || '');
  const [reviewMsg, setReviewMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!drafting && !validating) {
      setDraftSeconds(0);
      return;
    }
    const timer = setInterval(() => setDraftSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [drafting, validating]);

  const valOrPlaceholder = (v: string, placeholder: string) =>
    v.trim() ? v.trim() : `[COMPLETAR: ${placeholder}]`;

  const formattedMonto = fields.montoGs.trim()
    ? `${new Intl.NumberFormat('es-PY').format(Number(fields.montoGs.replace(/\D/g, '') || 0))} Gs.`
    : '[COMPLETAR: Monto en Guaraníes]';

  const structuredPreview =
    aiDraftText ||
    `${valOrPlaceholder(fields.abogado, 'Nombre del Abogado/a')} · Mat. CSJ: ${valOrPlaceholder(fields.matricula, 'N° Matrícula')}
Domicilio Procesal: ${valOrPlaceholder(fields.domicilio, 'Dirección procesal en Paraguay')}

${valOrPlaceholder(fields.juzgado, 'Juzgado / Autoridad / Destinatario competente')}

TIPO DE DOCUMENTO: ${fields.docType.toUpperCase()} (${fields.materia})

PARTE ACTORA / SOLICITANTE: ${valOrPlaceholder(fields.actor, 'Nombre completo y CI/RUC')}
PARTE DEMANDADA / CONTRAPARTE: ${valOrPlaceholder(fields.demandado, 'Nombre / Razón social y domicilio')}

I. HECHOS Y ANTECEDENTES:
${valOrPlaceholder(fields.hechos, 'Relato cronológico de los hechos y elementos probatorios')}. Monto de referencia: ${formattedMonto}.

II. DERECHO:
Fundo el presente escrito en las disposiciones vigentes de la República del Paraguay aplicables al fuero ${fields.materia}, sujeto a verificación profesional del texto normativo en BACN / CSJ.

III. PETITORIO / CLÁUSULAS FINALES:
1) Tener por presentado el escrito en el carácter invocado y por constituido el domicilio procesal.
2) Imprimir el trámite de ley correspondiente conforme al estado de la causa.
3) Oportunamente resolver conforme a derecho.`;

  const handleAssistDraftWithAI = async () => {
    setDrafting(true);
    setDraftError(null);
    setValidationResult(null);
    setReviewStatus('none');
    setReviewId(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.draftDocument), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          docType: fields.docType,
          materia: fields.materia,
          fields,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `No se pudo generar el borrador (HTTP ${res.status}).`);
      }
      if (data.draftText) {
        setAiDraftText(data.draftText);
      }
    } catch (err: unknown) {
      setDraftError(
        err instanceof Error ? err.message : 'Error generando asistencia de redacción.'
      );
    } finally {
      setDrafting(false);
    }
  };

  const handleValidateDraft = async (submitForHumanReview: boolean) => {
    setValidating(true);
    setDraftError(null);
    setReviewMsg(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.documentsValidate), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          draftText: structuredPreview,
          docType: fields.docType,
          materia: fields.materia,
          submitForHumanReview,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Error validando borrador (HTTP ${res.status}).`);
      }
      const val = data as DocumentValidationResponse;
      setValidationResult(val);
      if (val.humanReviewItem) {
        setReviewId(val.humanReviewItem.id);
        setReviewStatus('pending_review');
        setReviewMsg('Enviado a Compuerta de Revisión Humana (#157). Requiere aprobación expresa antes de marcar versión final.');
      }
    } catch (err: unknown) {
      setDraftError(err instanceof Error ? err.message : 'Error ejecutando validador formal.');
    } finally {
      setValidating(false);
    }
  };

  const handleApproveReviewInline = async () => {
    if (!reviewId) return;
    if (!reviewerName.trim()) {
      setReviewMsg('Ingresa el nombre del profesional revisor para aprobar.');
      return;
    }
    try {
      const res = await fetch(
        buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.humanReview}/${reviewId}/decision`),
        {
          method: 'POST',
          credentials: 'include',
          headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            status: 'approved',
            reviewerName: reviewerName.trim(),
            reviewerMatricula: reviewerMatricula.trim(),
            decisionNotes: 'Aprobación expresa desde Redactor Forense PY (#157).',
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'No se pudo registrar la aprobación.');
      }
      setReviewStatus('approved');
      setReviewMsg(`Aprobado por ${reviewerName.trim()}. Versión final habilitada para exportación oficial.`);
    } catch (err: unknown) {
      setReviewMsg(err instanceof Error ? err.message : 'Error aprobando documento.');
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(structuredPreview).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = (finalApproved = false) => {
    const headerNote = finalApproved
      ? `[APROBADO POR REVISIÓN HUMANA #157 · ${reviewerName || 'Profesional'}]\n\n`
      : `[BORRADOR SUJETO A REVISIÓN HUMANA OBLIGATORIA]\n\n`;
    const blob = new Blob([headerNote + structuredPreview], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fields.docType.replace(/\s+/g, '_')}${finalApproved ? '_APROBADO' : '_BORRADOR'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulo 04 · Redactor Jurídico, Validador (#19/#20) y Compuerta Humana (#157)"
        title="Borrador Forense y Escritos Judiciales PY"
        description="Estructuración asistida de demandas, recursos, dictámenes y contratos con validación formal paraguaya y revisión humana previa obligatoria."
        image={ARCHITECTURAL_MEDIA.palacioJusticia}
        imageAlt="Palacio de Justicia de Asunción, República del Paraguay"
        onBackToHome={onBackToHome}
      />

      <div className="grid lg:grid-cols-[0.95fr_1.15fr] gap-5 items-start">
        <div className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
              Datos del Escrito
            </h2>
            {aiDraftText && (
              <button
                type="button"
                onClick={() => setAiDraftText('')}
                className="text-xs underline text-[var(--text-2)] cursor-pointer"
              >
                Volver a plantilla base
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Tipo de documento
              </span>
              <select
                value={fields.docType}
                onChange={(e) => onChangeFields({ ...fields, docType: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
              >
                {DOC_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Materia
              </span>
              <select
                value={fields.materia}
                onChange={(e) => onChangeFields({ ...fields, materia: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
              >
                {MATERIAS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Abogado/a patrocinante
              </span>
              <input
                value={fields.abogado}
                onChange={(e) => onChangeFields({ ...fields, abogado: e.target.value })}
                placeholder="[COMPLETAR: Nombre profesional]"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Matrícula CSJ
              </span>
              <input
                value={fields.matricula}
                onChange={(e) => onChangeFields({ ...fields, matricula: e.target.value })}
                placeholder="[COMPLETAR: N° Matrícula]"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] font-mono-tech outline-none"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Actor / Solicitante
              </span>
              <input
                value={fields.actor}
                onChange={(e) => onChangeFields({ ...fields, actor: e.target.value })}
                placeholder="[COMPLETAR: Parte actora]"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Demandado / Contraparte
              </span>
              <input
                value={fields.demandado}
                onChange={(e) => onChangeFields({ ...fields, demandado: e.target.value })}
                placeholder="[COMPLETAR: Contraparte]"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Juzgado / Destinatario
              </span>
              <input
                value={fields.juzgado}
                onChange={(e) => onChangeFields({ ...fields, juzgado: e.target.value })}
                placeholder="Ej: Juzgado de Primera Instancia..."
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
                Monto de referencia (Gs.)
              </span>
              <input
                inputMode="numeric"
                value={fields.montoGs}
                onChange={(e) =>
                  onChangeFields({ ...fields, montoGs: e.target.value.replace(/\D/g, '') })
                }
                placeholder="Opcional en Guaraníes"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] font-mono-tech outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
              Domicilio procesal
            </span>
            <input
              value={fields.domicilio}
              onChange={(e) => onChangeFields({ ...fields, domicilio: e.target.value })}
              placeholder="[COMPLETAR: Domicilio procesal dentro del radio urbano]"
              className="mt-1 w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-3)]">
              Hechos y fundamentos particulares
            </span>
            <textarea
              rows={4}
              value={fields.hechos}
              onChange={(e) => onChangeFields({ ...fields, hechos: e.target.value })}
              placeholder="Describe los hechos concretos del caso. Cualquier dato omitido quedará marcado como [COMPLETAR: ...] sin inventar identificaciones."
              className="mt-1 w-full p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none leading-relaxed"
            />
          </label>

          {draftError && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 text-xs text-amber-900 dark:text-amber-100">
              {draftError}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleAssistDraftWithAI()}
              disabled={drafting}
              className="flex-1 min-w-[170px] h-11 px-4 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>
                {drafting
                  ? `Estructurando (${draftSeconds}s)...`
                  : 'Asistir redacción con LEXIA AI'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleValidateDraft(false)}
              disabled={validating}
              className="h-11 px-4 rounded-xl border border-[#D6B25E]/60 bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition cursor-pointer inline-flex items-center gap-1.5"
            >
              <ClipboardCheck className="w-3.5 h-3.5 lex-gold-text" />
              <span>{validating ? 'Validando...' : 'Validar (#19/#20)'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSendCaseToChat(
                  `Revisa la estrategia y fundamentos jurídicos paraguayos para un escrito de tipo "${fields.docType}" en materia ${fields.materia}. Hechos: ${fields.hechos || 'A detallar'}.`,
                  fields.materia
                )
              }
              className="h-11 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-2)] transition cursor-pointer"
            >
              Consultar en Chat
            </button>
          </div>
        </div>

        {/* Right: A4 Preview + Validator + Mandatory Human Review Gate */}
        <div className="space-y-4">
          <div className="lex-card rounded-[24px] overflow-hidden flex flex-col">
            <div className="p-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-2)]">
              <span className="font-mono-tech text-xs font-medium text-[var(--text-2)]">
                Vista previa A4 · Formato Forense PY
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? 'Copiado' : 'Copiar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTxt(false)}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Borrador .txt</span>
                </button>
                <button
                  type="button"
                  disabled={reviewStatus !== 'approved'}
                  onClick={() => handleDownloadTxt(true)}
                  title="Habilitado únicamente tras aprobación expresa en Compuerta Humana #157"
                  className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Exportar Final Aprobado</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto max-h-[420px] bg-[var(--surface-2)]">
              <div className="bg-white text-[#0F172A] rounded-2xl border border-[#E2E8F0] p-6 shadow-sm text-[13px] leading-[1.7] whitespace-pre-line font-sans-body">
                {structuredPreview}
              </div>
            </div>
          </div>

          {/* Compuerta de Revisión Humana #157 + Resultado Validación #19/#20 */}
          <div className="lex-card rounded-[24px] p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 lex-gold-text" />
                <span className="font-serif-display text-base font-semibold text-[var(--text)]">
                  Control Formal (#19/#20) y Compuerta Humana (#157)
                </span>
              </div>
              <button
                type="button"
                onClick={() => void handleValidateDraft(true)}
                disabled={validating}
                className="px-3.5 py-2 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer hover:opacity-90"
              >
                Enviar a Revisión Humana (#157)
              </button>
            </div>

            {validationResult && (
              <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text)]">
                    Puntaje estructural: {validationResult.scorePct}%
                  </span>
                  <span className="font-mono-tech lex-gold-text">
                    {validationResult.missingPlaceholders.length} campos [COMPLETAR]
                  </span>
                </div>
                <div className="grid sm:grid-cols-2 gap-1.5">
                  {validationResult.formalChecklist.map((chk) => (
                    <div key={chk.item} className="text-[11px] text-[var(--text-2)]">
                      {chk.passed ? '✓' : '⚠'} <strong className="text-[var(--text)]">{chk.item}:</strong> {chk.note}
                    </div>
                  ))}
                </div>
                {validationResult.styleSuggestions.length > 0 && (
                  <div className="text-[11px] text-[var(--text-2)] pt-1 border-t border-[var(--border)]">
                    <strong className="text-[var(--text)]">Estilo (#19): </strong>
                    {validationResult.styleSuggestions.join(' · ')}
                  </div>
                )}
              </div>
            )}

            {reviewId && (
              <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--text)]">
                    Estado Compuerta #157 ({reviewId}):
                  </span>
                  <span
                    className={`font-mono-tech uppercase font-semibold ${
                      reviewStatus === 'approved'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {reviewStatus}
                  </span>
                </div>
                {reviewStatus !== 'approved' && (
                  <div className="grid sm:grid-cols-[1fr_140px_auto] gap-2">
                    <input
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      placeholder="Nombre del abogado/a revisor *"
                      className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] outline-none"
                    />
                    <input
                      value={reviewerMatricula}
                      onChange={(e) => setReviewerMatricula(e.target.value)}
                      placeholder="Matrícula CSJ"
                      className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] font-mono-tech outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleApproveReviewInline()}
                      className="h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Aprobar firma humana
                    </button>
                  </div>
                )}
              </div>
            )}

            {reviewMsg && <p className="text-[11px] text-[var(--text-2)]">{reviewMsg}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
