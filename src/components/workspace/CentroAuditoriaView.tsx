import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileCode2,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { buildApiEndpoint, INTEGRATION_CONFIG, type WorkspaceSectionId } from '../../config/integration';
import { ARCHITECTURAL_MEDIA } from '../../data/institutionalContent';
import {
  AUDIT_ARCHITECTURE_LAYERS,
  AUDIT_COMPONENTS,
  AUDIT_DECISION_FLOW,
  AUDIT_KNOWN_ISSUES,
  AUDIT_METADATA,
  AUDIT_MODEL_INVENTORY,
  AUDIT_RECOMMENDATIONS,
  AUDIT_SYSTEM_PROMPT_SUMMARY,
  AUDIT_TEST_CASES,
  AUDIT_VERIFICATION_GUIDE,
  buildAuditMarkdownDossier,
  type AuditTestCase,
} from '../../data/auditData';
import {
  getWorkspaceRequestHeaders,
  POSTGRES_SELF_HOSTED_SCHEMA_SUMMARY,
} from '../../services/persistence';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';

interface CentroAuditoriaViewProps {
  onNavigateSection: (section: WorkspaceSectionId) => void;
  onRunInChat: (query: string, materia?: string) => void;
  onBackToHome: () => void;
}

interface LiveTestResult {
  status: number;
  latencyMs: number;
  modelUsed?: string;
  preview: string;
  ok: boolean;
}

const AUDIT_INDEX_SECTIONS = [
  { id: 'sec-descripcion', label: 'Descripción General' },
  { id: 'sec-finalidad', label: 'Finalidad' },
  { id: 'sec-casos-uso', label: 'Casos de Uso' },
  { id: 'sec-arquitectura', label: 'Arquitectura' },
  { id: 'sec-componentes', label: 'Componentes' },
  { id: 'sec-flujo', label: 'Flujo de Decisión' },
  { id: 'sec-prompt', label: 'Prompt del Sistema' },
  { id: 'sec-herramientas', label: 'Herramientas Integradas' },
  { id: 'sec-apis', label: 'APIs Conectadas' },
  { id: 'sec-modelo', label: 'Modelo de IA' },
  { id: 'sec-limitaciones', label: 'Limitaciones' },
  { id: 'sec-seguridad', label: 'Seguridad' },
  { id: 'sec-pruebas', label: 'Casos de Prueba' },
  { id: 'sec-errores', label: 'Registro de Errores' },
  { id: 'sec-recomendaciones', label: 'Recomendaciones' },
];

export const CentroAuditoriaView: React.FC<CentroAuditoriaViewProps> = ({
  onNavigateSection,
  onRunInChat,
  onBackToHome,
}) => {
  const [copiedDossier, setCopiedDossier] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [resultsById, setResultsById] = useState<Record<string, LiveTestResult>>({});

  const handleCopyMarkdown = async () => {
    const md = buildAuditMarkdownDossier();
    try {
      await navigator.clipboard.writeText(md);
      setCopiedDossier(true);
      setTimeout(() => setCopiedDossier(false), 2200);
    } catch {
      setCopiedDossier(false);
    }
  };

  const handleDownloadJson = () => {
    const payload = {
      metadata: AUDIT_METADATA,
      architecture: AUDIT_ARCHITECTURE_LAYERS,
      components: AUDIT_COMPONENTS,
      decisionFlow: AUDIT_DECISION_FLOW,
      systemPromptSummary: AUDIT_SYSTEM_PROMPT_SUMMARY,
      models: AUDIT_MODEL_INVENTORY,
      knownIssues: AUDIT_KNOWN_ISSUES,
      recommendations: AUDIT_RECOMMENDATIONS,
      testCases: AUDIT_TEST_CASES,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexiaparaguay_audit_dossier_${AUDIT_METADATA.versionDoc}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunTest = async (tc: AuditTestCase) => {
    setRunningId(tc.id);
    const t0 = performance.now();
    try {
      const endpointMap: Record<AuditTestCase['endpoint'], string> = {
        '/api/chat': INTEGRATION_CONFIG.ENDPOINTS.chat,
        '/api/analyze-document': INTEGRATION_CONFIG.ENDPOINTS.analyzeDocument,
        '/api/draft-document': INTEGRATION_CONFIG.ENDPOINTS.draftDocument,
        '/api/agents/governance': INTEGRATION_CONFIG.ENDPOINTS.agentsGovernance,
        '/api/documents/validate': INTEGRATION_CONFIG.ENDPOINTS.documentsValidate,
      };
      const targetEndpoint = endpointMap[tc.endpoint] || INTEGRATION_CONFIG.ENDPOINTS.chat;
      const method = tc.method || 'POST';

      const res = await fetch(buildApiEndpoint(targetEndpoint), {
        method,
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(
          method === 'POST' ? { 'Content-Type': 'application/json' } : undefined
        ),
        ...(method === 'POST' ? { body: JSON.stringify(tc.payload) } : {}),
      });
      const data = await res.json();
      const latencyMs = Math.round(performance.now() - t0);
      const previewText =
        data.text ||
        data.draftText ||
        data.resumen ||
        (data.summary
          ? `Total catálogo: ${data.summary.totalCatalogAgents} · Verificados: ${data.summary.verifiedOperationalCount ?? data.summary.operationalCount}`
          : '') ||
        (typeof data.scorePct === 'number'
          ? `Puntaje validación: ${data.scorePct}% · Estado: ${data.status} · Faltantes: ${(data.missingPlaceholders || []).length}`
          : '') ||
        data.error ||
        data.message ||
        JSON.stringify(data);
      const isExpected400 = tc.id === 'TC-06' && res.status === 400;
      setResultsById((prev) => ({
        ...prev,
        [tc.id]: {
          status: res.status,
          latencyMs,
          modelUsed: data.modelUsed,
          preview: String(previewText).slice(0, 650),
          ok: res.ok || isExpected400,
        },
      }));
    } catch (err) {
      const latencyMs = Math.round(performance.now() - t0);
      setResultsById((prev) => ({
        ...prev,
        [tc.id]: {
          status: 0,
          latencyMs,
          preview: err instanceof Error ? err.message : 'Error de red al ejecutar la prueba.',
          ok: false,
        },
      }));
    } finally {
      setRunningId(null);
    }
  };

  const scrollToBlock = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Centro de Auditoría Pública · /audit"
        title="Documentación Técnica, Arquitectura de IA y Pruebas de Calidad"
        description="Especificación verificable de LexIAParaguay para revisores humanos y sistemas de auditoría externos. Toda la información refleja la implementación real vigente en el repositorio y backend Express."
        image={ARCHITECTURAL_MEDIA.arquitecturaTech}
        imageAlt="Arquitectura LegalTech de LexIAParaguay para auditoría técnica"
        onBackToHome={onBackToHome}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#D6B25E] hover:bg-[#E7C878] text-[#05070F] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedDossier ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedDossier ? 'Dossier Markdown copiado' : 'Copiar Dossier Markdown'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-4 py-2 min-h-[40px] rounded-xl border border-white/20 bg-white/[0.06] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white/[0.12] transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar JSON</span>
            </button>
          </div>
        }
      />

      {/* Índice compacto de secciones */}
      <nav
        aria-label="Índice de documentación de auditoría"
        className="lex-card rounded-[24px] p-5"
      >
        <div className="text-xs font-mono-tech lex-gold-text mb-3">
          Índice de Especificación (15 secciones verificables)
        </div>
        <div className="flex flex-wrap gap-2">
          {AUDIT_INDEX_SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => scrollToBlock(s.id)}
              className="px-3 py-1.5 min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {s.label}
            </button>
          ))}
        </div>
      </nav>

      {/* 1. Descripción General & 2. Finalidad & 3. Casos de Uso */}
      <div className="grid lg:grid-cols-3 gap-5">
        <section
          id="sec-descripcion"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            01. Descripción General
          </h2>
          <p className="text-sm text-[var(--text-2)] leading-relaxed">
            <strong>{AUDIT_METADATA.plataforma}</strong> es una plataforma web LegalTech de aplicación única (SPA) con backend Node.js/Express integrado, diseñada específicamente para el ejercicio profesional del Derecho en la República del Paraguay.
          </p>
          <dl className="pt-3 border-t border-[var(--border)] space-y-2 text-xs">
            <div>
              <dt className="font-mono-tech text-[var(--text-3)]">Stack técnico</dt>
              <dd className="font-medium text-[var(--text)] mt-0.5">{AUDIT_METADATA.stackPrincipal}</dd>
            </div>
            <div>
              <dt className="font-mono-tech text-[var(--text-3)]">SDK de IA (Servidor)</dt>
              <dd className="font-medium text-[var(--text)] mt-0.5">{AUDIT_METADATA.sdkIa}</dd>
            </div>
            <div>
              <dt className="font-mono-tech text-[var(--text-3)]">URL Pública (Cloud Run)</dt>
              <dd className="font-mono-tech break-all text-[11px] text-[var(--text-2)] mt-0.5">
                {AUDIT_METADATA.urlCompartidaCloudRun}
              </dd>
            </div>
          </dl>
        </section>

        <section
          id="sec-finalidad"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            02. Finalidad de la Aplicación
          </h2>
          <p className="text-sm text-[var(--text-2)] leading-relaxed">
            Reunir en un único entorno operativo la asistencia cognitiva jurídica (LEXIA AI), la consulta normativa curada, el análisis preliminar de riesgos contractuales y procesales, el redactor forense paraguayo, el cálculo exacto de plazos judiciales 2026 y la gestión inicial de causas.
          </p>
          <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-2)] leading-relaxed">
            Principio rector: la IA opera estrictamente como herramienta de asistencia técnica al criterio profesional del abogado matriculado y exige verificación en fuentes oficiales paraguayas.
          </div>
        </section>

        <section
          id="sec-casos-uso"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            03. Casos de Uso
          </h2>
          <ul className="space-y-2 text-sm text-[var(--text-2)]">
            <li>• Consultas jurídicas estructuradas en 14 fueros paraguayos.</li>
            <li>• Análisis de contratos o escritos con detección de riesgos y huella SHA-256.</li>
            <li>• Redacción de borradores forenses (demandas, telegramas, contratos, contestaciones).</li>
            <li>• Cómputo de plazos procesales CPC excluyendo feriados judiciales CSJ 2026.</li>
            <li>• Liquidación laboral orientativa en Guaraníes (Gs.) con envío directo al Redactor.</li>
            <li>• Administración local de expedientes, clientes y tareas del estudio.</li>
          </ul>
        </section>
      </div>

      {/* 4. Arquitectura & 5. Componentes */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section
          id="sec-arquitectura"
          className="lex-card rounded-[24px] p-6 space-y-4"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            04. Arquitectura
          </h2>
          <div className="space-y-3">
            {AUDIT_ARCHITECTURE_LAYERS.map((layer) => (
              <div
                key={layer.capa}
                className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]"
              >
                <div className="font-semibold text-sm text-[var(--text)]">{layer.capa}</div>
                <p className="text-xs text-[var(--text-2)] mt-1 leading-relaxed">{layer.detalle}</p>
              </div>
            ))}
          </div>
        </section>

        <section
          id="sec-componentes"
          className="lex-card rounded-[24px] p-6 space-y-4"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            05. Componentes
          </h2>
          <div className="divide-y divide-[var(--border)]">
            {AUDIT_COMPONENTS.map((comp) => (
              <div key={comp.nombre} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[var(--text)]">{comp.nombre}</div>
                  <div className="font-mono-tech text-[11px] lex-gold-text">
                    {comp.rutaCodigo}
                  </div>
                  <p className="text-xs text-[var(--text-2)] mt-1">{comp.funcion}</p>
                </div>
                {comp.seccionTarget && comp.seccionTarget !== 'audit' && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection(comp.seccionTarget!)}
                    className="shrink-0 px-3 py-1.5 min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition cursor-pointer"
                  >
                    Abrir
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 6. Flujo de Decisión & 7. Prompt del Sistema */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section
          id="sec-flujo"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            06. Flujo de Decisión
          </h2>
          <ol className="space-y-2.5 text-sm text-[var(--text-2)] leading-relaxed">
            {AUDIT_DECISION_FLOW.map((step) => (
              <li
                key={step}
                className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]"
              >
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section
          id="sec-prompt"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
              07. Prompt del Sistema
            </h2>
            <FileCode2 className="w-4 h-4 text-[var(--text-3)]" aria-hidden="true" />
          </div>
          <p className="text-xs text-[var(--text-3)]">
            Definido en <code className="font-mono-tech">SYSTEM_INSTRUCTION_BASE</code> dentro de{' '}
            <code className="font-mono-tech">/server.ts</code> (líneas 153–241).
          </p>
          <pre className="p-4 rounded-2xl bg-[#05070F] text-[#CBD5E1] text-xs font-mono-tech whitespace-pre-wrap leading-relaxed border border-white/10 overflow-x-auto">
            {AUDIT_SYSTEM_PROMPT_SUMMARY}
          </pre>
        </section>
      </div>

      {/* 8. Herramientas Integradas & 9. APIs Conectadas & 10. Modelo de IA */}
      <div className="grid lg:grid-cols-3 gap-5">
        <section
          id="sec-herramientas"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            08. Herramientas Integradas
          </h2>
          <ul className="space-y-2 text-xs text-[var(--text-2)] leading-relaxed">
            <li>• <strong className="text-[var(--text)]">Chat LEXIA AI</strong>: 14 materias jurídicas, modos Fast/Pro/Research, progreso en 4 etapas en tiempo real, streaming SSE y memoria de causa.</li>
            <li>• <strong className="text-[var(--text)]">Calculadora Procesal 2026</strong>: Arts. 148–150 CPC con calendario oficial de feriados CSJ.</li>
            <li>• <strong className="text-[var(--text)]">Calculadora Laboral PY</strong>: preaviso, indemnización, aguinaldo y vacaciones en Guaraníes.</li>
            <li>• <strong className="text-[var(--text)]">Visor Documental SHA-256</strong>: verificación criptográfica local + resumen/riesgos IA.</li>
            <li>• <strong className="text-[var(--text)]">Redactor Forense</strong>: generación estructurada con reserva de datos vía <code className="font-mono-tech">[COMPLETAR]</code>.</li>
            <li>• <strong className="text-[var(--text)]">Directorio Normativo Local</strong>: 13 leyes y códigos curados en <code className="font-mono-tech">legalData.ts</code>.</li>
          </ul>
        </section>

        <section
          id="sec-apis"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            09. APIs Conectadas
          </h2>
          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              <div className="font-semibold text-[var(--text)]">Operativas en Express</div>
              <div className="font-mono-tech text-[11px] text-[var(--text-2)] mt-1">
                GET /api/health · GET /api/ready · GET /api/panel · POST /api/auth/* · POST /api/chat/stream (SSE) · POST /api/documents/ocr-extract · /api/state/:key · /api/human-review · /api/audit-trail
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              <div className="font-semibold text-[var(--text)]">Grounding, OCR e IA Activos</div>
              <div className="text-[var(--text-2)] mt-0.5">
                Proveedor primario local <code className="font-mono-tech">Ollama</code> + adaptador opcional <code className="font-mono-tech">@google/genai</code> + OCR local (<code className="font-mono-tech">pdf-parse</code> v2 + Tesseract) + RAG léxico/coseno sobre <code className="font-mono-tech">normativeIndex.ts</code>.
              </div>
            </div>
            <div className="p-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
              <div className="font-semibold text-[var(--text)]">Persistencia y Extensiones</div>
              <div className="text-[var(--text-2)] mt-0.5">
                PostgreSQL autoalojado con RLS (<code className="font-mono-tech">migrations/001..003</code>), <code className="font-mono-tech">pgvector</code> opcional y almacenamiento privado en disco fuera de <code className="font-mono-tech">public/</code>.
              </div>
            </div>
          </div>
        </section>

        <section
          id="sec-modelo"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            10. Modelo de IA
          </h2>
          <div className="space-y-2.5 text-xs">
            {AUDIT_MODEL_INVENTORY.map((item) => (
              <div
                key={item.endpoint}
                className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]"
              >
                <div className="font-mono-tech font-semibold lex-gold-text">{item.endpoint}</div>
                <div className="mt-1 text-[var(--text-2)]">
                  Modelo: <strong className="font-mono-tech text-[var(--text)]">{item.modelo}</strong>
                </div>
                <div className="text-[var(--text-3)] mt-0.5">{item.thinkingConfig}</div>
                <div className="text-[var(--text-3)] mt-0.5">{item.temperature}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 11. Limitaciones & 12. Seguridad */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section
          id="sec-limitaciones"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
              11. Limitaciones
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[var(--text-2)] leading-relaxed">
            <li>• <strong className="text-[var(--text)]">RAG híbrido local y vectorial</strong>: combina recuperación léxica sobre <code className="font-mono-tech">normativeIndex.ts</code>, fuentes oficiales importadas en PostgreSQL y similitud coseno/pgvector sobre fragmentos privados aislados por <code className="font-mono-tech">tenant_id</code>.</li>
            <li>• <strong className="text-[var(--text)]">Persistencia PostgreSQL + RLS</strong>: las tablas multi-tenant (<code className="font-mono-tech">tenants</code>, <code className="font-mono-tech">users</code>, <code className="font-mono-tech">sessions</code>, <code className="font-mono-tech">workspace_state</code>, <code className="font-mono-tech">private_documents</code>, <code className="font-mono-tech">audit_trail</code>) aplican Row Level Security vía <code className="font-mono-tech">app.current_tenant_id</code>.</li>
            <li>• <strong className="text-[var(--text)]">Streaming SSE con fallback y cancelación</strong>: el chat transmite en tiempo real vía <code className="font-mono-tech">/api/chat/stream</code> con heartbeats en consultas complejas, cancelación por <code className="font-mono-tech">AbortController</code> y degradación automática a <code className="font-mono-tech">/api/chat</code>.</li>
            <li>• <strong className="text-[var(--text)]">Naturaleza asistencial</strong>: no emite dictámenes vinculantes ni reemplaza firma profesional o verificación ante <code className="font-mono-tech">bacn.gov.py</code>, <code className="font-mono-tech">pj.gov.py</code> y <code className="font-mono-tech">csj.gov.py</code>.</li>
          </ul>
        </section>

        <section
          id="sec-seguridad"
          className="lex-card rounded-[24px] p-6 space-y-3"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 lex-gold-text" aria-hidden="true" />
            <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
              12. Seguridad
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-[var(--text-2)] leading-relaxed">
            <li>• <strong className="text-[var(--text)]">Autenticación y CSRF</strong>: cookies <code className="font-mono-tech">HttpOnly</code> + hash <code className="font-mono-tech">scrypt</code> + validación estricta <code className="font-mono-tech">x-lexia-csrf</code>; las cabeceras suplantables de workspace son rechazadas.</li>
            <li>• <strong className="text-[var(--text)]">Aislamiento y confidencialidad IA</strong>: modo local gratuito vía <code className="font-mono-tech">Ollama</code> (<code className="font-mono-tech">AI_DISABLE_EXTERNAL=true</code>) sin salida de documentos a terceros, y rate limit por IP.</li>
            <li>• <strong className="text-[var(--text)]">Despliegue autónomo</strong>: el proyecto incluye <code className="font-mono-tech">Dockerfile</code>, <code className="font-mono-tech">GET /api/health</code> y <code className="font-mono-tech">GET /api/ready</code> para servidor propio, Docker o Cloud Run.</li>
          </ul>
          <details className="pt-2">
            <summary className="text-xs font-semibold cursor-pointer text-[var(--text)]">
              Ver resumen del esquema PostgreSQL Multi-Tenant con RLS (migrations/001..003)
            </summary>
            <pre className="mt-2 p-3.5 rounded-2xl bg-[#05070F] text-[#CBD5E1] text-[11px] font-mono-tech whitespace-pre-wrap overflow-x-auto border border-white/10">
              {POSTGRES_SELF_HOSTED_SCHEMA_SUMMARY}
            </pre>
          </details>
        </section>
      </div>

      {/* 13. Casos de Prueba (Interactivos para auditores y sistemas externos) */}
      <section
        id="sec-pruebas"
        className="lex-card rounded-[28px] p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-5 h-5 lex-gold-text" aria-hidden="true" />
              <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                13. Casos de Prueba
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-2)] mt-1">
              Batería oficial de evaluación para revisores humanos e IAs externas. Nota: las pruebas sobre endpoints protegidos requieren sesión iniciada (cookie HttpOnly + CSRF).
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('chat')}
            className="self-start sm:self-auto px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ir a LEXIA AI</span>
          </button>
        </div>

        <div className="space-y-4">
          {AUDIT_TEST_CASES.map((tc) => {
            const result = resultsById[tc.id];
            const isRunning = runningId === tc.id;
            return (
              <div
                key={tc.id}
                className="p-5 rounded-[22px] bg-[var(--surface-2)] border border-[var(--border)] space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-tech tabular-nums font-semibold lex-gold-text">
                        {tc.id}
                      </span>
                      <span className="text-[var(--text-3)]">·</span>
                      <span className="font-semibold text-[var(--text)]">
                        {tc.categoria}
                      </span>
                      <span className="text-[var(--text-3)]">·</span>
                      <span className="font-mono-tech text-[11px] text-[var(--text-3)]">
                        {tc.endpoint} ({tc.materia}{tc.mode ? ` · ${tc.mode}` : ''})
                      </span>
                    </div>
                    <h3 className="font-serif-display text-lg font-semibold text-[var(--text)] mt-0.5">
                      {tc.titulo}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleRunTest(tc)}
                      className="px-3.5 py-2 min-h-[38px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 hover:opacity-90 transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isRunning ? 'Ejecutando...' : 'Probar en vivo'}</span>
                    </button>
                    {tc.endpoint === '/api/chat' && tc.id !== 'TC-06' && (
                      <button
                        type="button"
                        onClick={() => onRunInChat(tc.entrada, tc.materia)}
                        className="px-3.5 py-2 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] cursor-pointer transition"
                      >
                        Abrir en Chat →
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
                    <div className="font-semibold text-[var(--text)] mb-1">Entrada</div>
                    <p className="text-[var(--text-2)] leading-relaxed">{tc.entrada}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
                    <div className="font-semibold text-[var(--text)] mb-1">Resultado esperado</div>
                    <p className="text-[var(--text-2)] leading-relaxed">{tc.resultadoEsperado}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
                    <div className="font-semibold text-[var(--text)] mb-1">Criterio de aprobación</div>
                    <p className="text-[var(--text-2)] leading-relaxed">{tc.criterioAprobacion}</p>
                  </div>
                </div>

                {result && (
                  <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[#D6B25E]/40 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech tabular-nums">
                      <span
                        className={
                          result.ok
                            ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                            : 'text-red-600 dark:text-red-400 font-semibold'
                        }
                      >
                        Resultado en vivo · HTTP {result.status} · {result.latencyMs} ms
                        {result.modelUsed ? ` · ${result.modelUsed}` : ''}
                      </span>
                    </div>
                    <p className="text-[var(--text-2)] whitespace-pre-wrap leading-relaxed">
                      {result.preview}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 14. Registro de Errores Conocidos & 15. Recomendaciones */}
      <div className="grid lg:grid-cols-2 gap-5">
        <section
          id="sec-errores"
          className="lex-card rounded-[24px] p-6 space-y-4"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            14. Registro de Errores Conocidos
          </h2>
          <div className="space-y-3">
            {AUDIT_KNOWN_ISSUES.map((issue) => (
              <div
                key={issue.area}
                className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text)]">{issue.area}</span>
                  <span className="font-mono-tech tabular-nums text-[11px] text-[var(--text-3)]">
                    {issue.estado} · {issue.fecha}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-2)] leading-relaxed">{issue.descripcion}</p>
              </div>
            ))}
          </div>
        </section>

        <section
          id="sec-recomendaciones"
          className="lex-card rounded-[24px] p-6 space-y-4"
        >
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            15. Recomendaciones
          </h2>
          <ol className="space-y-2.5 text-sm text-[var(--text-2)] leading-relaxed">
            {AUDIT_RECOMMENDATIONS.map((rec, i) => (
              <li
                key={rec}
                className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] flex gap-3"
              >
                <span className="font-mono-tech tabular-nums text-xs font-semibold lex-gold-text shrink-0 mt-0.5">
                  0{i + 1}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ol>

          <div className="pt-3 border-t border-[var(--border)] space-y-2">
            <h3 className="font-serif-display text-lg font-semibold text-[var(--text)]">
              Protocolo de verificación en navegador e incógnito
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--text-2)] leading-relaxed">
              {AUDIT_VERIFICATION_GUIDE.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
};
