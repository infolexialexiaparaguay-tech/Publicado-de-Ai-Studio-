import React, { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  Download,
  FileCheck2,
  FileSearch,
  FileSignature,
  FolderArchive,
  PenTool,
  Printer,
  Sparkles,
  Upload,
} from 'lucide-react';
import { buildApiEndpoint, INTEGRATION_CONFIG } from '../../config/integration';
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
  const buffer =
    typeof input === 'string' ? new TextEncoder().encode(input).buffer : input;
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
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
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<DocumentAnalysisResult | null>(null);
  const [sha256Hash, setSha256Hash] = useState<string>('');

  const handleLoadDemoContract = async () => {
    setDocName('Contrato Laboral Demostrativo.txt');
    setDocText(DEMO_CONTRACT_TEXT);
    setFileNotice('Texto demostrativo cargado explícitamente para pruebas de análisis.');
    setAnalysisError(null);
    setAnalysisResult(null);
    const hash = await computeSha256Hex(DEMO_CONTRACT_TEXT);
    setSha256Hash(hash);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setDocName(file.name);
    setAnalysisError(null);
    setAnalysisResult(null);

    try {
      const arrayBuf = await file.arrayBuffer();
      const hash = await computeSha256Hex(arrayBuf);
      setSha256Hash(hash);

      const decoded = new TextDecoder('utf-8', { fatal: false }).decode(arrayBuf);
      const printableRatio =
        decoded.length > 0
          ? decoded.replace(/[^\x20-\x7E\u00C0-\u024F\n\r\t]/g, '').length / decoded.length
          : 0;

      if (printableRatio > 0.72 && decoded.trim().length > 20) {
        setDocText(decoded.slice(0, 14000));
        setFileNotice(`Archivo leído correctamente (${Math.round(file.size / 1024)} KB).`);
        onAddDocument({
          id: `doc-${Date.now()}`,
          nombre: file.name,
          tipo: file.type || 'Texto / Documento',
          expedienteRef: selectedExpRef,
          fechaCarga: new Date().toLocaleDateString('es-PY'),
          sha256: hash,
          contenido: decoded.slice(0, 14000),
        });
      } else {
        setDocText('');
        setFileNotice(
          `El archivo "${file.name}" es un binario comprimido (PDF/DOCX). Su huella SHA-256 fue calculada; para analizar el contenido jurídico pega abajo el texto extraído del documento.`
        );
        onAddDocument({
          id: `doc-${Date.now()}`,
          nombre: file.name,
          tipo: file.type || 'Binario PDF/DOCX',
          expedienteRef: selectedExpRef,
          fechaCarga: new Date().toLocaleDateString('es-PY'),
          sha256: hash,
          contenido: '',
        });
      }
    } catch {
      setFileNotice('No se pudo leer el archivo seleccionado en el navegador.');
    }
  };

  const handleAnalyzeDocument = async () => {
    if (!docText.trim()) {
      setAnalysisError('Ingresa o carga un texto documental legible antes de iniciar el análisis.');
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      const hash = await computeSha256Hex(docText);
      setSha256Hash(hash);

      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.analyzeDocument), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulos 08, 09 y 11 · Motor Documental"
        title="Gestor Documental, Visor IA y Huella SHA-256"
        description="Carga contratos o piezas procesales, detecta cláusulas sensibles conforme al Derecho paraguayo y verifica la integridad criptográfica SHA-256."
        image={ARCHITECTURAL_MEDIA.arquitecturaTech}
        imageAlt="Arquitectura documental tecnológica de LexIAParaguay"
        onBackToHome={onBackToHome}
      />

      <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-5">
        {/* Left: Ingesta y Visor Documental */}
        <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] dark:border-[#292D33] pb-4">
            <div>
              <p className="text-xs font-mono-tech uppercase tracking-wider text-[#667085] dark:text-[#949CA6]">
                Archivo en revisión
              </p>
              <h2 className="font-serif-display text-2xl font-semibold mt-0.5">{docName}</h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold cursor-pointer hover:opacity-90 transition">
                <Upload className="w-3.5 h-3.5" />
                <span>Subir archivo</span>
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json,.pdf,.doc,.docx"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={() => void handleLoadDemoContract()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs font-medium hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition cursor-pointer"
              >
                <span>Cargar ejemplo demostrativo</span>
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Nombre del documento
              </span>
              <input
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Vincular a expediente
              </span>
              <select
                value={selectedExpRef}
                onChange={(e) => setSelectedExpRef(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none cursor-pointer"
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
            <div className="p-3 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs text-[#475467] dark:text-[#C0C5CC]">
              {fileNotice}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6] mb-1.5">
              Contenido del contrato, resolución o escrito a analizar
            </label>
            <textarea
              rows={12}
              value={docText}
              onChange={(e) => setDocText(e.target.value)}
              placeholder="Sube un archivo de texto (.txt, .md) o pega aquí las cláusulas del contrato o pieza procesal para su análisis jurídico real con LEXIA AI..."
              className="w-full p-3.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] focus:bg-white dark:focus:bg-[#111318] focus:border-[#0A1F3D] dark:focus:border-[#C0C5CC] outline-none text-xs sm:text-sm leading-relaxed text-[#111318] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleAnalyzeDocument()}
              disabled={analyzing || !docText.trim()}
              className="px-5 py-2.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold hover:opacity-90 transition cursor-pointer disabled:opacity-40 inline-flex items-center gap-2"
            >
              <FileSearch className="w-4 h-4" />
              <span>
                {analyzing ? 'Analizando con LEXIA AI...' : 'Analizar riesgos y vigencia con IA'}
              </span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (!docText.trim()) return;
                const hash = await computeSha256Hex(docText);
                setSha256Hash(hash);
                onAddDocument({
                  id: `doc-${Date.now()}`,
                  nombre: docName,
                  tipo: 'Texto indexado',
                  expedienteRef: selectedExpRef,
                  fechaCarga: new Date().toLocaleDateString('es-PY'),
                  sha256: hash,
                  contenido: docText,
                });
                setFileNotice('Documento guardado en el repositorio local con huella SHA-256.');
              }}
              disabled={!docText.trim()}
              className="px-4 py-2.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-xs font-medium hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition cursor-pointer disabled:opacity-40"
            >
              Guardar en Gestor Local
            </button>
          </div>
        </div>

        {/* Right: Results + Integrity SHA-256 */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6 space-y-4">
            <h3 className="font-serif-display text-xl font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0A1F3D] dark:text-[#C0C5CC]" />
              <span>Diagnóstico Jurídico Documental</span>
            </h3>

            {analysisError && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 text-xs text-amber-900 dark:text-amber-100 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">No se pudo completar el análisis automático</div>
                  <p className="mt-1 leading-relaxed">{analysisError}</p>
                </div>
              </div>
            )}

            {!analysisResult && !analysisError && (
              <p className="text-xs sm:text-sm text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                Carga un texto documental o presiona «Cargar ejemplo demostrativo» y luego ejecuta
                «Analizar riesgos y vigencia con IA». Los resultados provienen únicamente del análisis
                del texto ingresado, sin cláusulas simuladas.
              </p>
            )}

            {analysisResult && (
              <div className="space-y-4">
                {analysisResult.resumen && (
                  <div className="p-3.5 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs leading-relaxed">
                    <span className="font-semibold block mb-1">Resumen del documento:</span>
                    {analysisResult.resumen}
                  </div>
                )}

                {analysisResult.risks && analysisResult.risks.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-semibold">Observaciones y riesgos detectados</div>
                    {analysisResult.risks.map((risk, idx) => (
                      <div
                        key={`${risk.t}-${idx}`}
                        className="p-3.5 rounded-xl bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{risk.t}</span>
                          <span className="font-mono-tech text-[10.5px] text-[#0A1F3D] dark:text-white uppercase font-semibold">
                            {risk.lvl}
                          </span>
                        </div>
                        <p className="text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
                          {risk.d}
                        </p>
                        {risk.art && (
                          <div className="font-mono-tech text-[11px] text-[#667085] dark:text-[#949CA6]">
                            {risk.art}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {analysisResult.suggestedQuestions && analysisResult.suggestedQuestions.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold">Preguntas sugeridas para profundizar</div>
                    {analysisResult.suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => onOpenChatWithDocQuery(q, 'Civil')}
                        className="w-full text-left text-xs px-3 py-2 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition cursor-pointer"
                      >
                        ↳ {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Módulo 11: Integridad SHA-256 */}
          <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <FileSignature className="w-4 h-4 text-[#0A1F3D] dark:text-[#C0C5CC]" />
              <h3 className="font-serif-display text-lg font-semibold">
                Integridad SHA-256 y Validación Electrónica
              </h3>
            </div>
            <p className="text-xs text-[#475467] dark:text-[#C0C5CC] leading-relaxed">
              Calcula la huella criptográfica SHA-256 real en tu navegador. La firma electrónica
              cualificada en Paraguay (Ley 4017/10 y Ley 6822/21) requiere proveedor certificador autorizado.
            </p>
            <div className="p-3 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33]">
              <div className="text-[11px] uppercase tracking-wider text-[#667085] dark:text-[#949CA6] font-semibold mb-1">
                Huella SHA-256 calculada
              </div>
              <div className="font-mono-tech text-[11px] break-all text-[#111318] dark:text-white">
                {sha256Hash || 'Carga o escribe un documento para calcular su huella SHA-256.'}
              </div>
            </div>
          </div>

          {/* Gestor Documental Local */}
          <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 space-y-3">
            <h3 className="font-serif-display text-lg font-semibold flex items-center gap-2">
              <FolderArchive className="w-4 h-4" />
              <span>Documentos en carpeta ({documents.length})</span>
            </h3>
            {documents.length === 0 ? (
              <p className="text-xs text-[#667085] dark:text-[#949CA6]">
                Aún no guardaste documentos en esta sesión local.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {documents.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setDocName(doc.nombre);
                      setDocText(doc.contenido);
                      setSha256Hash(doc.sha256 || '');
                    }}
                    className="w-full text-left p-2.5 rounded-lg bg-[#F6F7F9] dark:bg-[#181B22] border border-[#E4E7EC] dark:border-[#292D33] hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{doc.nombre}</div>
                      <div className="text-[11px] text-[#667085] dark:text-[#949CA6]">
                        {doc.expedienteRef} · {doc.fechaCarga}
                      </div>
                    </div>
                    <FileCheck2 className="w-4 h-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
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
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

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
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.draftDocument), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

  const handleCopy = () => {
    navigator.clipboard?.writeText(structuredPreview);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([structuredPreview], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fields.docType.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulo 04 · Redactor Jurídico Inteligente"
        title="Borrador Forense y Escritos Judiciales PY"
        description="Estructuración asistida de demandas, recursos, dictámenes y contratos adaptados a las formalidades de la práctica forense paraguaya."
        image={ARCHITECTURAL_MEDIA.palacioJusticia}
        imageAlt="Palacio de Justicia de Asunción, República del Paraguay"
        onBackToHome={onBackToHome}
      />

      <div className="grid lg:grid-cols-[0.95fr_1.15fr] gap-5">
        {/* Left: Form */}
        <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E7EC] dark:border-[#292D33] pb-3">
            <h2 className="font-serif-display text-2xl font-semibold">Datos del Escrito</h2>
            {aiDraftText && (
              <button
                type="button"
                onClick={() => setAiDraftText('')}
                className="text-xs underline text-[#475467] dark:text-[#C0C5CC] cursor-pointer"
              >
                Volver a plantilla base
              </button>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Tipo de documento
              </span>
              <select
                value={fields.docType}
                onChange={(e) => onChangeFields({ ...fields, docType: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none cursor-pointer"
              >
                {DOC_TYPES.map((dt) => (
                  <option key={dt} value={dt}>
                    {dt}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Materia
              </span>
              <select
                value={fields.materia}
                onChange={(e) => onChangeFields({ ...fields, materia: e.target.value })}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none cursor-pointer"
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
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Abogado/a patrocinante
              </span>
              <input
                value={fields.abogado}
                onChange={(e) => onChangeFields({ ...fields, abogado: e.target.value })}
                placeholder="[COMPLETAR: Nombre profesional]"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Matrícula CSJ
              </span>
              <input
                value={fields.matricula}
                onChange={(e) => onChangeFields({ ...fields, matricula: e.target.value })}
                placeholder="[COMPLETAR: N° Matrícula]"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white font-mono-tech outline-none"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Actor / Solicitante
              </span>
              <input
                value={fields.actor}
                onChange={(e) => onChangeFields({ ...fields, actor: e.target.value })}
                placeholder="[COMPLETAR: Parte actora]"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Demandado / Contraparte
              </span>
              <input
                value={fields.demandado}
                onChange={(e) => onChangeFields({ ...fields, demandado: e.target.value })}
                placeholder="[COMPLETAR: Contraparte]"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Juzgado / Destinatario
              </span>
              <input
                value={fields.juzgado}
                onChange={(e) => onChangeFields({ ...fields, juzgado: e.target.value })}
                placeholder="Ej: Juzgado de Primera Instancia..."
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
                Monto de referencia (Gs.)
              </span>
              <input
                inputMode="numeric"
                value={fields.montoGs}
                onChange={(e) =>
                  onChangeFields({ ...fields, montoGs: e.target.value.replace(/\D/g, '') })
                }
                placeholder="Opcional en Guaraníes"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white font-mono-tech outline-none"
              />
            </label>
          </div>

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
              Domicilio procesal
            </span>
            <input
              value={fields.domicilio}
              onChange={(e) => onChangeFields({ ...fields, domicilio: e.target.value })}
              placeholder="[COMPLETAR: Domicilio procesal dentro del radio urbano]"
              className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none"
            />
          </label>

          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] dark:text-[#949CA6]">
              Hechos y fundamentos particulares
            </span>
            <textarea
              rows={4}
              value={fields.hechos}
              onChange={(e) => onChangeFields({ ...fields, hechos: e.target.value })}
              placeholder="Describe los hechos concretos del caso. Cualquier dato omitido quedará marcado como [COMPLETAR: ...] sin inventar identificaciones."
              className="mt-1 w-full p-3 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-[#F6F7F9] dark:bg-[#181B22] text-xs text-[#111318] dark:text-white outline-none leading-relaxed"
            />
          </label>

          {draftError && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 text-xs text-amber-900 dark:text-amber-100">
              {draftError}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleAssistDraftWithAI()}
              disabled={drafting}
              className="flex-1 min-w-[180px] h-10 px-4 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold hover:opacity-90 transition cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>{drafting ? 'Redactando borrador...' : 'Asistir redacción con LEXIA AI'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSendCaseToChat(
                  `Revisa la estrategia y fundamentos jurídicos paraguayos para un escrito de tipo "${fields.docType}" en materia ${fields.materia}. Hechos: ${fields.hechos || 'A detallar'}.`,
                  fields.materia
                )
              }
              className="h-10 px-4 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-xs font-medium hover:border-[#0A1F3D] dark:hover:border-[#C0C5CC] transition cursor-pointer"
            >
              Consultar en Chat
            </button>
          </div>
        </div>

        {/* Right: A4 Preview */}
        <div className="bg-white dark:bg-[#111318] rounded-xl border border-[#E4E7EC] dark:border-[#292D33] overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#E4E7EC] dark:border-[#292D33] flex flex-wrap items-center justify-between gap-2 bg-[#F6F7F9] dark:bg-[#181B22]">
            <span className="font-mono-tech text-xs font-medium text-[#475467] dark:text-[#C0C5CC]">
              Vista previa A4 · Formato Forense PY
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-white dark:bg-[#111318] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-3 py-1.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-white dark:bg-[#111318] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] bg-white dark:bg-[#111318] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-7 overflow-y-auto flex-1 bg-[#F6F7F9] dark:bg-[#181B22]">
            <div className="bg-white text-[#111827] rounded-lg border border-[#E4E7EC] p-6 sm:p-8 shadow-sm text-[13px] leading-[1.7] whitespace-pre-line font-sans-body">
              {structuredPreview}
            </div>
            <p className="mt-3 text-[11px] text-[#667085] dark:text-[#949CA6] text-center">
              Borrador asistido sujeto a revisión integral del profesional firmante conforme Acordadas
              del SGT - Poder Judicial del Paraguay.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
