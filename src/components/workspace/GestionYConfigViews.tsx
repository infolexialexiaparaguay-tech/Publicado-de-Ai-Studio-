import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Download,
  Lock,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  Workflow,
} from 'lucide-react';
import { CalculadoraPlazos2026 } from '../CalculadoraPlazos2026';
import { ContactRealtimeSection } from '../ContactRealtimeSection';
import { PWAInstallModal } from '../PWAInstallModal';
import type { UserSession } from '../AccesoUsuarioModal';
import { SecurityAndTechSection } from '../institutional/SecurityAndTechSection';
import { buildApiEndpoint, INTEGRATION_CONFIG, type WorkspaceSectionId } from '../../config/integration';
import { MATERIAS } from '../../data/legalData';
import {
  ARCHITECTURAL_MEDIA,
  PLATFORM_MODULES,
  type ModuleCategory,
} from '../../data/institutionalContent';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';
import {
  getWorkspaceRequestHeaders,
  getWorkspaceScope,
  isSessionAuthenticated,
  persistenceService,
  type PersistenceRecordKey,
} from '../../services/persistence';
import type {
  AutomationRule,
  CaseRecord,
  ClientRecord,
  PanelStatusResponse,
  StudyTask,
} from './workspaceTypes';

interface CaseAnalysisPayload {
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
  privateDocsAnalyzedCount?: number;
}

/* ============================================================================
   EXPEDIENTES, CLIENTES CRM Y ESTUDIO JURIDICO (Módulos 05, 06, 12)
   ============================================================================ */
interface ExpedientesViewProps {
  expedientes: CaseRecord[];
  onSaveExpedientes: (next: CaseRecord[]) => void;
  clientes: ClientRecord[];
  onSaveClientes: (next: ClientRecord[]) => void;
  tasks: StudyTask[];
  onSaveTasks: (next: StudyTask[]) => void;
  onAddTasksBatch?: (newTasks: StudyTask[]) => void;
  onOpenCaseInChat: (exp: CaseRecord) => void;
  onOpenCaseInRedactor: (exp: CaseRecord) => void;
  onLoadDemoFixtures?: () => void;
  onBackToHome?: () => void;
}

export const ExpedientesView: React.FC<ExpedientesViewProps> = ({
  expedientes,
  onSaveExpedientes,
  clientes,
  onSaveClientes,
  tasks,
  onSaveTasks,
  onAddTasksBatch,
  onOpenCaseInChat,
  onOpenCaseInRedactor,
  onLoadDemoFixtures,
  onBackToHome,
}) => {
  const [subTab, setSubTab] = useState<'expedientes' | 'clientes' | 'estudio'>('expedientes');
  const [analyzingExpId, setAnalyzingExpId] = useState<string | null>(null);
  const [caseAnalysisByExpId, setCaseAnalysisByExpId] = useState<
    Record<string, CaseAnalysisPayload>
  >({});
  const [caseAnalysisErrorById, setCaseAnalysisErrorById] = useState<Record<string, string>>({});
  const [taskAddedNoticeById, setTaskAddedNoticeById] = useState<Record<string, string>>({});

  const [newExp, setNewExp] = useState({
    expediente: '',
    caratula: '',
    juzgado: '',
    fuero: 'Civil',
    notasMemoria: '',
  });

  const [newClient, setNewClient] = useState({
    nombre: '',
    documento: '',
    telefono: '',
    email: '',
    tipo: 'Persona Física' as ClientRecord['tipo'],
  });

  const [newTask, setNewTask] = useState({
    titulo: '',
    responsable: '',
    expedienteRef: expedientes[0]?.expediente || '',
    vencimiento: '',
  });

  const handleAddExpediente = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExp.caratula.trim()) return;
    const item: CaseRecord = {
      id: `exp-${Date.now()}`,
      expediente:
        newExp.expediente.trim() ||
        `EXP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      caratula: newExp.caratula.trim(),
      juzgado: newExp.juzgado.trim() || 'Juzgado de Turno',
      fuero: newExp.fuero,
      estado: 'En trámite',
      notasMemoria: newExp.notasMemoria.trim() || 'Sin notas adicionales.',
    };
    onSaveExpedientes([item, ...expedientes]);
    setNewExp({ expediente: '', caratula: '', juzgado: '', fuero: 'Civil', notasMemoria: '' });
  };

  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClient.nombre.trim()) return;
    const item: ClientRecord = {
      id: `cli-${Date.now()}`,
      nombre: newClient.nombre.trim(),
      documento: newClient.documento.trim() || '[COMPLETAR]',
      telefono: newClient.telefono.trim() || '[COMPLETAR]',
      email: newClient.email.trim() || '[COMPLETAR]',
      tipo: newClient.tipo,
    };
    onSaveClientes([item, ...clientes]);
    setNewClient({ nombre: '', documento: '', telefono: '', email: '', tipo: 'Persona Física' });
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.titulo.trim()) return;
    const item: StudyTask = {
      id: `tsk-${Date.now()}`,
      titulo: newTask.titulo.trim(),
      responsable: newTask.responsable.trim() || 'Abogado responsable',
      expedienteRef: newTask.expedienteRef || 'General',
      vencimiento: newTask.vencimiento || 'Sin fecha',
      completada: false,
    };
    onSaveTasks([item, ...tasks]);
    setNewTask({
      titulo: '',
      responsable: '',
      expedienteRef: expedientes[0]?.expediente || '',
      vencimiento: '',
    });
  };

  const handleAnalyzeCase = async (exp: CaseRecord) => {
    setAnalyzingExpId(exp.id);
    setCaseAnalysisErrorById((prev) => {
      const copy = { ...prev };
      delete copy[exp.id];
      return copy;
    });
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.casesAnalyze), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ expediente: exp }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setCaseAnalysisByExpId((prev) => ({ ...prev, [exp.id]: json as CaseAnalysisPayload }));
    } catch (err) {
      setCaseAnalysisErrorById((prev) => ({
        ...prev,
        [exp.id]: err instanceof Error ? err.message : 'No se pudo analizar el expediente.',
      }));
    } finally {
      setAnalyzingExpId(null);
    }
  };

  const handleImportSuggestedTasks = (exp: CaseRecord, analysis: CaseAnalysisPayload) => {
    if (!analysis.suggestedTasks || analysis.suggestedTasks.length === 0) return;
    const generated: StudyTask[] = analysis.suggestedTasks.map((t, idx) => ({
      id: `tsk-case-${Date.now()}-${idx}`,
      titulo: `[${t.urgency.toUpperCase()}] ${t.title}`,
      responsable: 'Equipo Jurídico',
      expedienteRef: exp.expediente,
      vencimiento: 'Según plazo procesal',
      completada: false,
    }));
    if (onAddTasksBatch) {
      onAddTasksBatch(generated);
    } else {
      onSaveTasks([...generated, ...tasks]);
    }
    setTaskAddedNoticeById((prev) => ({
      ...prev,
      [exp.id]: `${generated.length} tarea(s) agregadas a Tareas del Estudio (#116).`,
    }));
  };

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulos 05, 06 y 12 · Motor de Gestión Jurídica"
        title="Expedientes, Clientes CRM y Operación del Estudio"
        description="Centraliza carátulas, juzgados, partes vinculadas, memoria por causa y tareas operativas conectadas directamente con LEXIA AI y el Redactor Forense."
        image={ARCHITECTURAL_MEDIA.tribunalSala}
        imageAlt="Sala judicial y gestión de causas en Paraguay"
        onBackToHome={onBackToHome}
      />

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'expedientes', label: `Expedientes (${expedientes.length})`, icon: Briefcase },
          { id: 'clientes', label: `Clientes y CRM (${clientes.length})`, icon: Users },
          { id: 'estudio', label: `Tareas del Estudio (${tasks.length})`, icon: Building2 },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold border transition inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] border-[#0B1020] dark:border-[#D6B25E]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text)] hover:border-[var(--border-2)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* EXPEDIENTES */}
      {subTab === 'expedientes' && (
        <div className="grid lg:grid-cols-[0.9fr_1.3fr] gap-5 items-start">
          <form
            onSubmit={handleAddExpediente}
            className="lex-card rounded-[24px] p-5 sm:p-6 space-y-3.5"
          >
            <h3 className="font-serif-display text-xl font-semibold text-[var(--text)]">
              Nuevo Expediente
            </h3>
            <input
              value={newExp.expediente}
              onChange={(e) => setNewExp({ ...newExp, expediente: e.target.value })}
              placeholder="N° de expediente (ej: EXP-2026-412)"
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <input
              required
              value={newExp.caratula}
              onChange={(e) => setNewExp({ ...newExp, caratula: e.target.value })}
              placeholder="Carátula de la causa *"
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={newExp.juzgado}
                onChange={(e) => setNewExp({ ...newExp, juzgado: e.target.value })}
                placeholder="Juzgado y Turno"
                className="h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
              />
              <select
                value={newExp.fuero}
                onChange={(e) => setNewExp({ ...newExp, fuero: e.target.value })}
                className="h-11 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
              >
                {MATERIAS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={newExp.notasMemoria}
              onChange={(e) => setNewExp({ ...newExp, notasMemoria: e.target.value })}
              placeholder="Memoria jurídica del expediente (hechos clave, plazos, estrategia)..."
              className="w-full p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Registrar Expediente</span>
            </button>
          </form>

          <div className="space-y-3.5">
            {expedientes.length === 0 ? (
              <div className="lex-card rounded-[24px] p-8 text-center text-sm text-[var(--text-2)] space-y-3">
                <p>
                  Aún no hay expedientes cargados. Registra una causa desde el formulario lateral para vincularla con LEXIA AI.
                </p>
                {onLoadDemoFixtures && (
                  <button
                    type="button"
                    onClick={onLoadDemoFixtures}
                    className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] cursor-pointer transition"
                  >
                    Cargar ejemplos demostrativos
                  </button>
                )}
              </div>
            ) : (
              expedientes.map((exp) => (
                <div
                  key={exp.id}
                  className="lex-card lex-card-hover rounded-[24px] p-5 sm:p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-3)]">
                      <span className="font-mono-tech tabular-nums font-semibold lex-gold-text">
                        {exp.expediente}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{exp.fuero}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[var(--text-2)] font-medium">{exp.estado}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSaveExpedientes(expedientes.filter((x) => x.id !== exp.id))}
                      aria-label="Eliminar expediente"
                      className="text-[var(--text-3)] hover:text-red-500 p-2 rounded-lg cursor-pointer transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <h4 className="font-serif-display text-lg font-semibold text-[var(--text)]">
                      {exp.caratula}
                    </h4>
                    <p className="text-xs text-[var(--text-3)] mt-0.5">{exp.juzgado}</p>
                    <p className="text-xs sm:text-sm text-[var(--text-2)] mt-2.5 leading-relaxed">
                      {exp.notasMemoria}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[var(--border)] flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenCaseInChat(exp)}
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                    >
                      Consultar en Chat con memoria →
                    </button>
                    <button
                      type="button"
                      disabled={analyzingExpId === exp.id}
                      onClick={() => void handleAnalyzeCase(exp)}
                      className="px-4 py-2 min-h-[40px] rounded-xl border border-[#2F5FFF]/40 dark:border-[#D6B25E]/40 bg-[var(--surface-2)] text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>
                        {analyzingExpId === exp.id
                          ? 'Analizando (#32/#38/#106)...'
                          : 'Análisis Integral y Evidencia IA'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCaseInRedactor(exp)}
                      className="px-4 py-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-medium text-[var(--text)] hover:border-[var(--border-2)] transition cursor-pointer"
                    >
                      Redactar escrito
                    </button>
                  </div>

                  {caseAnalysisErrorById[exp.id] && (
                    <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-300/60 text-xs text-red-900 dark:text-red-200">
                      {caseAnalysisErrorById[exp.id]}
                    </div>
                  )}

                  {caseAnalysisByExpId[exp.id] && (() => {
                    const analysis = caseAnalysisByExpId[exp.id];
                    return (
                      <div className="mt-3 pt-4 border-t border-[var(--border)] space-y-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-tech font-semibold lex-gold-text">
                            Agentes #32 Estrategia · #38 Cronología · #37/#106 Matriz Probatoria
                          </span>
                          <span className="font-mono-tech text-[11px] text-[var(--text-3)]">
                            Piezas privadas analizadas: {analysis.privateDocsAnalyzedCount ?? 0}
                          </span>
                        </div>

                        <p className="text-[var(--text-2)] leading-relaxed bg-[var(--surface-2)] p-3.5 rounded-2xl border border-[var(--border)]">
                          <strong className="text-[var(--text)]">Diagnóstico ejecutivo: </strong>
                          {analysis.executiveDiagnosis}
                        </p>

                        <div className="grid md:grid-cols-2 gap-3">
                          <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
                            <div className="font-semibold text-[var(--text)]">
                              Cronología Procesal (#38)
                            </div>
                            {analysis.timeline.map((t, idx) => (
                              <div key={idx} className="text-[var(--text-2)]">
                                <span className="font-mono-tech text-[var(--text)]">{t.dateOrStage}:</span>{' '}
                                {t.event}
                              </div>
                            ))}
                          </div>
                          <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5">
                            <div className="font-semibold text-[var(--text)]">
                              Brechas Probatorias y Audiencia (#37)
                            </div>
                            {analysis.evidenceGaps.map((g, idx) => (
                              <div key={idx} className="text-amber-700 dark:text-amber-300">
                                • {g}
                              </div>
                            ))}
                            {analysis.hearingChecklist.length > 0 && (
                              <div className="pt-1 text-[11px] text-[var(--text-3)]">
                                Checklist audiencia: {analysis.hearingChecklist.join(' · ')}
                              </div>
                            )}
                          </div>
                        </div>

                        {analysis.evidenceMatrix.length > 0 && (
                          <div className="overflow-x-auto rounded-2xl border border-[var(--border)]">
                            <table className="w-full text-left border-collapse text-[11.5px]">
                              <thead>
                                <tr className="bg-[var(--surface-2)] border-b border-[var(--border)] text-[var(--text-3)] font-mono-tech">
                                  <th className="py-2 px-3">Hecho controvertido</th>
                                  <th className="py-2 px-3">Medio probatorio</th>
                                  <th className="py-2 px-3">Estado</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--border)]">
                                {analysis.evidenceMatrix.map((ev, idx) => (
                                  <tr key={idx}>
                                    <td className="py-2 px-3 text-[var(--text)]">{ev.fact}</td>
                                    <td className="py-2 px-3 text-[var(--text-2)]">
                                      {ev.evidenceItem}
                                    </td>
                                    <td className="py-2 px-3 font-mono-tech whitespace-nowrap">
                                      <span
                                        className={
                                          ev.status === 'acreditado'
                                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                            : ev.status === 'parcial'
                                              ? 'text-amber-700 dark:text-amber-300 font-semibold'
                                              : 'text-red-600 dark:text-red-400 font-semibold'
                                        }
                                      >
                                        {ev.status}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}

                        {analysis.suggestedTasks.length > 0 && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleImportSuggestedTasks(exp, analysis)}
                              className="px-3.5 py-2 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer hover:opacity-90"
                            >
                              Convertir {analysis.suggestedTasks.length} acciones en Tareas del Estudio (#116)
                            </button>
                            {taskAddedNoticeById[exp.id] && (
                              <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                                {taskAddedNoticeById[exp.id]}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CLIENTES */}
      {subTab === 'clientes' && (
        <div className="grid lg:grid-cols-[0.9fr_1.3fr] gap-5 items-start">
          <form
            onSubmit={handleAddClient}
            className="lex-card rounded-[24px] p-5 sm:p-6 space-y-3.5"
          >
            <h3 className="font-serif-display text-xl font-semibold text-[var(--text)]">
              Nuevo Cliente / Parte
            </h3>
            <input
              required
              value={newClient.nombre}
              onChange={(e) => setNewClient({ ...newClient, nombre: e.target.value })}
              placeholder="Nombre o Razón Social *"
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={newClient.documento}
                onChange={(e) => setNewClient({ ...newClient, documento: e.target.value })}
                placeholder="CI o RUC"
                className="h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
              />
              <select
                value={newClient.tipo}
                onChange={(e) =>
                  setNewClient({ ...newClient, tipo: e.target.value as ClientRecord['tipo'] })
                }
                className="h-11 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
              >
                <option value="Persona Física">Persona Física</option>
                <option value="Persona Jurídica">Persona Jurídica</option>
              </select>
            </div>
            <input
              value={newClient.telefono}
              onChange={(e) => setNewClient({ ...newClient, telefono: e.target.value })}
              placeholder="Teléfono / WhatsApp"
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <input
              value={newClient.email}
              onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
              placeholder="Correo electrónico"
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer hover:opacity-90 transition"
            >
              Guardar Cliente
            </button>
          </form>

          <div className="grid sm:grid-cols-2 gap-3.5">
            {clientes.length === 0 ? (
              <div className="sm:col-span-2 lex-card rounded-[24px] p-8 text-center text-sm text-[var(--text-2)]">
                Sin clientes registrados aún. Agrega personas físicas o jurídicas en el formulario lateral.
              </div>
            ) : (
              clientes.map((cli) => (
                <div
                  key={cli.id}
                  className="lex-card lex-card-hover rounded-[24px] p-5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono-tech lex-gold-text font-medium">
                        {cli.tipo}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSaveClientes(clientes.filter((x) => x.id !== cli.id))}
                        aria-label="Eliminar cliente"
                        className="text-[var(--text-3)] hover:text-red-500 p-1.5 rounded-lg cursor-pointer transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <h4 className="font-serif-display text-lg font-semibold text-[var(--text)] mt-1">
                      {cli.nombre}
                    </h4>
                    <div className="text-xs text-[var(--text-2)] mt-2 space-y-1 font-mono-tech tabular-nums">
                      <div>Doc: {cli.documento}</div>
                      <div>Tel: {cli.telefono}</div>
                      <div className="truncate">Email: {cli.email}</div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAREAS ESTUDIO JURIDICO */}
      {subTab === 'estudio' && (
        <div className="grid lg:grid-cols-[0.9fr_1.3fr] gap-5 items-start">
          <form
            onSubmit={handleAddTask}
            className="lex-card rounded-[24px] p-5 sm:p-6 space-y-3.5"
          >
            <h3 className="font-serif-display text-xl font-semibold text-[var(--text)]">
              Nueva Tarea del Estudio
            </h3>
            <input
              required
              value={newTask.titulo}
              onChange={(e) => setNewTask({ ...newTask, titulo: e.target.value })}
              placeholder="Descripción de la diligencia *"
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <input
              value={newTask.responsable}
              onChange={(e) => setNewTask({ ...newTask, responsable: e.target.value })}
              placeholder="Responsable asignado"
              className="w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={newTask.expedienteRef}
                onChange={(e) => setNewTask({ ...newTask, expedienteRef: e.target.value })}
                placeholder="Expediente"
                className="h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs text-[var(--text)] outline-none transition"
              />
              <input
                type="date"
                value={newTask.vencimiento}
                onChange={(e) => setNewTask({ ...newTask, vencimiento: e.target.value })}
                className="h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer hover:opacity-90 transition"
            >
              Asignar Tarea
            </button>
          </form>

          <div className="space-y-3">
            {tasks.length === 0 ? (
              <div className="lex-card rounded-[24px] p-8 text-center text-sm text-[var(--text-2)]">
                No hay diligencias pendientes. Crea una nueva tarea en el formulario lateral.
              </div>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="lex-card rounded-[24px] p-4 sm:p-5 flex items-center justify-between gap-3"
                >
                  <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={task.completada}
                      onChange={() =>
                        onSaveTasks(
                          tasks.map((t) =>
                            t.id === task.id ? { ...t, completada: !t.completada } : t
                          )
                        )
                      }
                      className="mt-1 w-4 h-4 rounded accent-[#2F5FFF] dark:accent-[#D6B25E]"
                    />
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium ${
                          task.completada
                            ? 'line-through text-[var(--text-3)]'
                            : 'text-[var(--text)]'
                        }`}
                      >
                        {task.titulo}
                      </div>
                      <div className="text-xs text-[var(--text-3)] mt-1 font-mono-tech tabular-nums">
                        {task.responsable} · {task.expedienteRef} · Vence: {task.vencimiento}
                      </div>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => onSaveTasks(tasks.filter((t) => t.id !== task.id))}
                    aria-label="Eliminar tarea"
                    className="text-[var(--text-3)] hover:text-red-500 p-2 rounded-lg cursor-pointer transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   HERRAMIENTAS JURIDICAS: PLAZOS 2026 + CALCULADORA LABORAL GS. (Módulos 07, 10)
   ============================================================================ */
interface HerramientasViewProps {
  onApplyLiquidationToRedactor: (montoGs: string, resumenHechos: string) => void;
  onBackToHome?: () => void;
}

export const HerramientasView: React.FC<HerramientasViewProps> = ({
  onApplyLiquidationToRedactor,
  onBackToHome,
}) => {
  const [subTab, setSubTab] = useState<'plazos' | 'liquidacion'>('plazos');
  const [calcData, setCalcData] = useState({
    salario: 3500000,
    anos: 3,
    meses: 6,
    causa: 'sin' as 'sin' | 'con',
    preavisoPagado: false,
  });

  const calcResults = useMemo(() => {
    const s = Number.isFinite(calcData.salario) ? Math.max(0, calcData.salario) : 0;
    const anos = Number.isFinite(calcData.anos) ? Math.max(0, Math.floor(calcData.anos)) : 0;
    const meses = Number.isFinite(calcData.meses)
      ? Math.min(11, Math.max(0, Math.floor(calcData.meses)))
      : 0;
    const totalMeses = anos * 12 + meses;
    const preavisoDias =
      totalMeses === 0 ? 0 : totalMeses < 12 ? 30 : totalMeses < 60 ? 45 : totalMeses < 120 ? 60 : 90;
    const preavisoMonto = calcData.preavisoPagado ? 0 : (s / 30) * preavisoDias;
    const anosComputables = anos + (meses > 6 ? 1 : 0);
    const indemnizacion =
      calcData.causa === 'sin' && totalMeses > 0 ? (s / 30) * 15 * anosComputables : 0;
    const mesesAguinaldo = totalMeses === 0 ? 0 : meses > 0 ? meses : 12;
    const aguinaldo = (s * mesesAguinaldo) / 12;
    const diasVacaciones = totalMeses === 0 ? 0 : anos < 5 ? 12 : anos < 10 ? 18 : 30;
    const vacaciones = (s / 30) * diasVacaciones * (meses / 12);
    const total = preavisoMonto + indemnizacion + aguinaldo + vacaciones;
    return { preavisoDias, preavisoMonto, indemnizacion, aguinaldo, vacaciones, total };
  }, [calcData]);

  const formatGs = (num: number) =>
    `${new Intl.NumberFormat('es-PY').format(Math.round(num))} Gs.`;

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulos 07 y 10 · Cómputo y Liquidación"
        title="Plazos Judiciales 2026 y Calculadora Laboral"
        description="Cálculo de términos conforme al Código Procesal Civil con calendario CSJ 2026 y liquidación referencial en Guaraníes."
        image={ARCHITECTURAL_MEDIA.congresoNacional}
        imageAlt="Congreso Nacional de la República del Paraguay"
        onBackToHome={onBackToHome}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('plazos')}
          className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold border transition whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'plazos'
              ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] border-[#0B1020] dark:border-[#D6B25E]'
              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text)]'
          }`}
        >
          Calculadora Plazos Procesales 2026
        </button>
        <button
          type="button"
          onClick={() => setSubTab('liquidacion')}
          className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold border transition whitespace-nowrap shrink-0 cursor-pointer ${
            subTab === 'liquidacion'
              ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] border-[#0B1020] dark:border-[#D6B25E]'
              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text)]'
          }`}
        >
          Calculadora Liquidación Laboral (Gs.)
        </button>
      </div>

      {subTab === 'plazos' && (
        <div className="space-y-5">
          <CalculadoraPlazos2026 />
          <div className="lex-card rounded-[24px] p-5 sm:p-6">
            <h4 className="font-serif-display text-xl font-semibold text-[var(--text)] mb-4">
              Reglas Procesales de Cómputo de Plazos (Arts. 148, 149 y 150 CPC Paraguayo)
            </h4>
            <div className="grid md:grid-cols-3 gap-4 text-xs sm:text-sm text-[var(--text-2)] leading-relaxed">
              <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
                <strong className="block text-[var(--text)] mb-1">
                  Art. 148 CPC · Inicio
                </strong>
                Los plazos corren desde el día siguiente hábil al de la notificación respectiva.
              </div>
              <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
                <strong className="block text-[var(--text)] mb-1">
                  Art. 149 CPC · Prórroga
                </strong>
                Si el último día fuere inhábil o feriado judicial, el vencimiento se prorroga al primer día hábil siguiente.
              </div>
              <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)]">
                <strong className="block text-[var(--text)] mb-1">
                  Art. 150 CPC · Días Hábiles
                </strong>
                En plazos fijados por días se computan únicamente días hábiles judiciales salvo disposición contraria.
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'liquidacion' && (
        <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-5 items-stretch">
          <div className="lex-card rounded-[28px] p-6 space-y-4">
            <div>
              <h3 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                Liquidación Laboral Referencial · Paraguay
              </h3>
              <p className="text-xs text-[var(--text-2)] mt-1">
                Cálculo orientativo en Guaraníes conforme Código del Trabajo (Arts. 87, 91, 221 y 243).
              </p>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[var(--text-3)]">
                Última remuneración mensual (Gs.)
              </span>
              <input
                type="number"
                min={0}
                value={calcData.salario}
                onChange={(e) =>
                  setCalcData({ ...calcData, salario: Math.max(0, Number(e.target.value) || 0) })
                }
                className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] focus:bg-[var(--surface)] focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm text-[var(--text)] font-mono-tech tabular-nums outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-[var(--text-3)]">
                  Años completos
                </span>
                <input
                  type="number"
                  min={0}
                  value={calcData.anos}
                  onChange={(e) =>
                    setCalcData({
                      ...calcData,
                      anos: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                    })
                  }
                  className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)] font-mono-tech tabular-nums outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[var(--text-3)]">
                  Meses adicionales
                </span>
                <input
                  type="number"
                  min={0}
                  max={11}
                  value={calcData.meses}
                  onChange={(e) =>
                    setCalcData({
                      ...calcData,
                      meses: Math.min(11, Math.max(0, Math.floor(Number(e.target.value) || 0))),
                    })
                  }
                  className="mt-1.5 w-full h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-sm text-[var(--text)] font-mono-tech tabular-nums outline-none"
                />
              </label>
            </div>

            <div className="flex gap-2">
              {(['sin', 'con'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCalcData({ ...calcData, causa: c })}
                  className={`flex-1 h-11 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                    calcData.causa === c
                      ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] border-[#0B1020] dark:border-[#D6B25E]'
                      : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-2)]'
                  }`}
                >
                  {c === 'sin' ? 'Despido sin causa' : 'Con causa justificada'}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[var(--text-2)] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={calcData.preavisoPagado}
                onChange={(e) => setCalcData({ ...calcData, preavisoPagado: e.target.checked })}
                className="w-4 h-4 rounded accent-[#2F5FFF] dark:accent-[#D6B25E]"
              />
              <span>Preaviso ya otorgado o abonado</span>
            </label>
          </div>

          <div className="bg-[#0B1020] text-[#F8FAFC] rounded-[28px] p-6 flex flex-col justify-between gap-4 border border-white/10 shadow-[var(--shadow-lg)]">
            <div className="space-y-3">
              <h4 className="font-serif-display text-xl font-semibold text-white">
                Desglose estimado en Guaraníes
              </h4>
              {[
                {
                  label: `Preaviso (${calcResults.preavisoDias} días)`,
                  val: calcResults.preavisoMonto,
                  ref: 'Art. 87 CT',
                },
                { label: 'Indemnización por despido', val: calcResults.indemnizacion, ref: 'Art. 91 CT' },
                { label: 'Aguinaldo proporcional', val: calcResults.aguinaldo, ref: 'Art. 243 CT' },
                { label: 'Vacaciones proporcionales', val: calcResults.vacaciones, ref: 'Art. 221 CT' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] border border-white/10"
                >
                  <div>
                    <div className="text-xs font-medium text-white">{row.label}</div>
                    <div className="text-[11px] font-mono-tech text-[#94A3B8]">{row.ref}</div>
                  </div>
                  <div className="font-mono-tech tabular-nums font-bold text-sm text-[#E7C878]">
                    {formatGs(row.val)}
                  </div>
                </div>
              ))}

              <div className="flex items-center justify-between p-4 rounded-2xl bg-[#111827] border border-[#D6B25E]/35">
                <div className="font-semibold text-sm text-white">Total referencial</div>
                <div className="font-mono-tech tabular-nums font-bold text-base text-[#E7C878]">
                  {formatGs(calcResults.total)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onApplyLiquidationToRedactor(
                  String(Math.round(calcResults.total)),
                  `Antigüedad de ${calcData.anos} años y ${calcData.meses} meses con última remuneración de ${formatGs(calcData.salario)}. Liquidación referencial estimada en ${formatGs(calcResults.total)} conforme Arts. 87, 91, 221 y 243 del Código del Trabajo.`
                )
              }
              className="w-full h-11 rounded-xl bg-[#D6B25E] hover:bg-[#E7C878] text-[#05070F] text-xs font-semibold cursor-pointer transition"
            >
              Aplicar liquidación al Redactor Jurídico →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   AUTOMATIZACIONES (Módulo 13)
   ============================================================================ */
interface AutomatizacionesViewProps {
  rules: AutomationRule[];
  onToggleRule: (id: string) => void;
  onBackToHome?: () => void;
}

export const AutomatizacionesView: React.FC<AutomatizacionesViewProps> = ({
  rules,
  onToggleRule,
  onBackToHome,
}) => {
  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulo 13 · Automatización Jurídica"
        title="Reglas de Alertas Procesales y Despacho en Tiempo Real"
        description="Orquestación de recordatorios de vencimientos, alertas sobre plazos CPC y recepción prioritaria de consultas."
        image={ARCHITECTURAL_MEDIA.despachoTecnologia}
        imageAlt="Automatización y coordinación del estudio jurídico"
        onBackToHome={onBackToHome}
      />

      <div className="lex-card rounded-[28px] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-4">
          <Workflow className="w-5 h-5 lex-gold-text" />
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            Reglas de automatización configuradas
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {rules.map((rule) => (
            <div
              key={rule.id}
              className="p-5 rounded-[22px] bg-[var(--surface-2)] border border-[var(--border)] flex flex-col justify-between gap-3.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-mono-tech lex-gold-text">
                    {rule.alcance}
                  </span>
                  <input
                    type="checkbox"
                    checked={rule.activa}
                    onChange={() => onToggleRule(rule.id)}
                    aria-label={rule.nombre}
                    className="w-4 h-4 rounded cursor-pointer accent-[#2F5FFF] dark:accent-[#D6B25E]"
                  />
                </div>
                <h3 className="font-semibold text-sm text-[var(--text)]">{rule.nombre}</h3>
                <p className="text-xs text-[var(--text-2)] mt-1.5 leading-relaxed">
                  {rule.descripcion}
                </p>
              </div>
              <div className="text-xs font-medium pt-3 border-t border-[var(--border)] text-[var(--text-3)]">
                Estado:{' '}
                <span
                  className={
                    rule.activa
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-[var(--text-3)]'
                  }
                >
                  {rule.activa ? 'Activa en este estudio' : 'Pausada'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ContactRealtimeSection />
    </div>
  );
};

/* ============================================================================
   DIRECTORIO DE LOS 15 MODULOS DENTRO DEL ESPACIO DE TRABAJO
   ============================================================================ */
interface ModulosDirectoryViewProps {
  onNavigateSection: (section: WorkspaceSectionId) => void;
  onBackToHome?: () => void;
}

export const ModulosDirectoryView: React.FC<ModulosDirectoryViewProps> = ({
  onNavigateSection,
  onBackToHome,
}) => {
  const [cat, setCat] = useState<ModuleCategory>('Todos');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const categories: ModuleCategory[] = [
    'Todos',
    'IA y Conocimiento',
    'Documentos y Redacción',
    'Gestión Jurídica',
    'Automatización',
    'Seguridad e Infraestructura',
  ];

  const filtered =
    cat === 'Todos' ? PLATFORM_MODULES : PLATFORM_MODULES.filter((m) => m.category === cat);

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Arquitectura Modular · 15 Componentes"
        title="Los 15 Módulos Integrados de LexIAParaguay"
        description="Cada módulo responde a una fase concreta del ejercicio jurídico paraguayo y opera integrado dentro de esta plataforma."
        image={ARCHITECTURAL_MEDIA.palacioJusticia}
        imageAlt="Palacio de Justicia de Paraguay y arquitectura modular"
        onBackToHome={onBackToHome}
      />

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border cursor-pointer transition whitespace-nowrap shrink-0 ${
              cat === c
                ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] border-[#0B1020] dark:border-[#D6B25E]'
                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text)]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((mod) => {
          const showPhoto = mod.image && !failedImages[mod.number];
          return (
            <article
              key={mod.number}
              className="lex-card lex-card-hover rounded-[28px] overflow-hidden flex flex-col justify-between"
            >
              {showPhoto && (
                <div className="relative h-40 bg-[#0B1020] overflow-hidden">
                  <img
                    src={mod.image}
                    alt={mod.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [mod.number]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#05070F]/85 via-[#05070F]/30 to-transparent"
                  />
                  <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-xs text-white/90">
                    <span className="font-mono-tech tabular-nums text-[#E7C878]">
                      {mod.number} · {mod.category}
                    </span>
                    <span className="font-medium text-white/80">{mod.operationalBadge}</span>
                  </div>
                </div>
              )}

              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div>
                  {!showPhoto && (
                    <div className="flex items-center justify-between text-xs text-[var(--text-3)] mb-2">
                      <span className="font-mono-tech tabular-nums lex-gold-text">
                        {mod.number} · {mod.category}
                      </span>
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        {mod.operationalBadge}
                      </span>
                    </div>
                  )}
                  <h3 className="font-serif-display text-xl font-semibold text-[var(--text)] leading-snug">
                    {mod.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-2)] mt-2 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateSection(mod.workspaceTarget)}
                  className="w-full py-2.5 min-h-[42px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90 transition"
                >
                  <span>Abrir módulo</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   CONFIGURACION, SEGURIDAD E INTEGRACIONES REALES (Módulo 15)
   ============================================================================ */
interface ConfiguracionViewProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  currentUser: UserSession | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  workspaceRecords?: Partial<Record<PersistenceRecordKey, unknown>>;
  onNavigateSection?: (section: WorkspaceSectionId) => void;
  onBackToHome?: () => void;
}

const INTEGRATION_LABELS: Record<string, string> = {
  postgresql: 'PostgreSQL Multi-Tenant + RLS',
  ollamaLocalAi: 'Ollama IA Local (Gratuita)',
  geminiOptionalApi: 'Gemini API Opcional',
  ocrLocalTesseract: 'OCR Local (Tesseract + pdf-parse)',
  ragNormativoHibrido: 'RAG Normativo Híbrido',
};

export const ConfiguracionView: React.FC<ConfiguracionViewProps> = ({
  theme,
  onToggleTheme,
  currentUser,
  onOpenAuthModal,
  onLogout,
  workspaceRecords,
  onNavigateSection,
  onBackToHome,
}) => {
  const workspaceScope = getWorkspaceScope();
  const [panelData, setPanelData] = useState<PanelStatusResponse | null>(null);
  const [loadingPanel, setLoadingPanel] = useState(false);
  const [panelError, setPanelError] = useState<string | null>(null);

  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [tenantRole, setTenantRole] = useState<string | null>(null);
  const [members, setMembers] = useState<Array<{ email: string; fullName: string; role: string }>>([]);
  const [memberForm, setMemberForm] = useState({
    email: '',
    fullName: '',
    password: '',
    role: 'abogado' as 'admin' | 'abogado' | 'asistente' | 'lectura',
  });
  const [memberNotice, setMemberNotice] = useState<string | null>(null);

  const handleExportBackup = () => {
    const snapshot = persistenceService.exportWorkspaceSnapshot(workspaceRecords || {});
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexiaparaguay_respaldo_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice('Respaldo JSON del espacio de trabajo descargado.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const ok = await persistenceService.importWorkspaceSnapshot(parsed);
      setBackupNotice(
        ok
          ? 'Respaldo restaurado en el servidor. Recargando estado...'
          : 'Inicia sesión autenticada o verifica que el archivo coincida con el respaldo LexIAParaguay.'
      );
      if (ok) {
        setTimeout(() => window.location.reload(), 700);
      }
    } catch {
      setBackupNotice('No se pudo leer el archivo JSON seleccionado.');
    } finally {
      e.target.value = '';
    }
  };

  const loadPanelStatus = async () => {
    setLoadingPanel(true);
    setPanelError(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.panel), {
        credentials: 'include',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as PanelStatusResponse;
      setPanelData(json);
    } catch (err: unknown) {
      setPanelError(
        err instanceof Error
          ? `No se pudo consultar /api/panel: ${err.message}`
          : 'No se pudo consultar el estado del servidor.'
      );
    } finally {
      setLoadingPanel(false);
    }
  };

  const loadTenantTeam = async () => {
    if (!isSessionAuthenticated()) {
      setTenantRole(null);
      setMembers([]);
      return;
    }
    try {
      const [meRes, memRes] = await Promise.all([
        fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.tenantsMe), { credentials: 'include' }),
        fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.tenantsMembers), {
          credentials: 'include',
        }),
      ]);
      if (meRes.ok) {
        const me = (await meRes.json()) as { role?: string };
        setTenantRole(me.role || null);
      }
      if (memRes.ok) {
        const memJson = (await memRes.json()) as {
          members?: Array<{ email: string; fullName: string; role: string }>;
        };
        setMembers(Array.isArray(memJson.members) ? memJson.members : []);
      }
    } catch {
      // Mantiene estado actual
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberNotice(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.tenantsMembers), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(memberForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setMemberForm({ email: '', fullName: '', password: '', role: 'abogado' });
      setMemberNotice('Miembro agregado al estudio jurídico.');
      await loadTenantTeam();
    } catch (err) {
      setMemberNotice(err instanceof Error ? err.message : 'No se pudo agregar al miembro.');
    }
  };

  useEffect(() => {
    void loadPanelStatus();
    void loadTenantTeam();
  }, [currentUser]);

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Módulo 15 · Seguridad, Sesión e Infraestructura"
        title="Administración, Seguridad e Integraciones Reales"
        description="Gobierno de sesión autenticada multi-tenant, diagnóstico en vivo del backend Node.js/Express, stack modular y controles institucionales de confidencialidad."
        image={ARCHITECTURAL_MEDIA.arquitecturaTech}
        imageAlt="Arquitectura e infraestructura de seguridad LexIAParaguay"
        onBackToHome={onBackToHome}
      />

      <div className="grid lg:grid-cols-2 gap-5">
        {/* Perfil de Sesión y Preferencias */}
        <div className="lex-card rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 lex-gold-text" />
            <div>
              <p className="text-xs font-mono-tech lex-gold-text">
                Perfil, Apariencia y PWA
              </p>
              <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                Sesión del Estudio Jurídico
              </h2>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1.5">
            {currentUser ? (
              <>
                <div className="font-semibold text-sm text-[var(--text)]">{currentUser.nombre}</div>
                <div className="text-[var(--text-2)]">Rol: {currentUser.rol}</div>
                <div className="text-[var(--text-2)] font-mono-tech tabular-nums">
                  Matrícula: {currentUser.matricula}
                </div>
                <div className="text-[var(--text-2)]">Correo: {currentUser.email}</div>
                <div className="pt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold cursor-pointer hover:opacity-90 transition"
                  >
                    Cuenta del estudio
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-4 py-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-2)] hover:text-red-500 cursor-pointer transition"
                  >
                    Cerrar sesión
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[var(--text-2)] leading-relaxed">
                  No hay una sesión autenticada activa. Inicia sesión o crea una cuenta de estudio para operar con persistencia multi-tenant y consultas protegidas.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] font-semibold cursor-pointer hover:opacity-90 transition"
                >
                  Iniciar Sesión / Crear Estudio →
                </button>
              </div>
            )}
          </div>

          {currentUser && (
            <div className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--text)]">
                  Equipo del Estudio ({members.length})
                </span>
                <span className="font-mono-tech text-[10.5px] lex-gold-text">
                  Rol activo: {tenantRole || 'abogado'}
                </span>
              </div>
              {members.length > 0 && (
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {members.map((m) => (
                    <div key={m.email} className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--text)] truncate">{m.fullName} ({m.email})</span>
                      <span className="font-mono-tech text-[var(--text-3)] shrink-0 ml-2">{m.role}</span>
                    </div>
                  ))}
                </div>
              )}
              {(tenantRole === 'owner' || tenantRole === 'admin') && (
                <form onSubmit={handleAddMember} className="space-y-2 pt-2 border-t border-[var(--border)]">
                  <div className="font-medium text-[var(--text)]">Agregar integrante al estudio</div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <input
                      required
                      value={memberForm.fullName}
                      onChange={(e) => setMemberForm({ ...memberForm, fullName: e.target.value })}
                      placeholder="Nombre completo *"
                      className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] outline-none"
                    />
                    <input
                      required
                      type="email"
                      value={memberForm.email}
                      onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                      placeholder="correo@estudio.com.py *"
                      className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] outline-none"
                    />
                  </div>
                  <div className="grid sm:grid-cols-[1fr_auto_auto] gap-2">
                    <input
                      required
                      type="password"
                      minLength={8}
                      value={memberForm.password}
                      onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                      placeholder="Contraseña inicial (mín. 8)"
                      className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] outline-none"
                    />
                    <select
                      value={memberForm.role}
                      onChange={(e) =>
                        setMemberForm({
                          ...memberForm,
                          role: e.target.value as typeof memberForm.role,
                        })
                      }
                      className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] outline-none"
                    >
                      <option value="abogado">Abogado</option>
                      <option value="asistente">Asistente</option>
                      <option value="admin">Admin</option>
                      <option value="lectura">Lectura</option>
                    </select>
                    <button
                      type="submit"
                      className="h-9 px-3 rounded-lg bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer"
                    >
                      Agregar
                    </button>
                  </div>
                  {memberNotice && <p className="text-[11px] text-[var(--text-2)]">{memberNotice}</p>}
                </form>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
            <div className="text-xs font-mono-tech text-[var(--text-3)]">
              Portabilidad de Expedientes y Conversaciones
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Exportar respaldo JSON</span>
              </button>
              <label className="px-4 py-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] inline-flex items-center gap-1.5 cursor-pointer hover:border-[var(--border-2)] transition">
                <Upload className="w-3.5 h-3.5" />
                <span>Restaurar respaldo</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </label>
            </div>
            {backupNotice && (
              <p className="text-xs text-[var(--text-2)]">{backupNotice}</p>
            )}
          </div>

          <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[var(--text-2)]">
              <Lock className="w-3.5 h-3.5 lex-gold-text shrink-0" />
              <span>
                Aislamiento por Workspace (#155):{' '}
                <strong className="font-mono-tech text-[var(--text)]">{workspaceScope}</strong>
              </span>
            </div>
            {onNavigateSection && (
              <button
                type="button"
                onClick={() => onNavigateSection('agentes')}
                className="text-xs font-semibold text-[#2F5FFF] dark:text-[#E7C878] hover:underline cursor-pointer"
              >
                Abrir Gobernanza y 54 Agentes →
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onToggleTheme}
              className="px-4 py-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[var(--border-2)] cursor-pointer transition"
            >
              Tema actual: {theme === 'dark' ? 'Modo Oscuro' : 'Modo Claro'} (Cambiar)
            </button>
            <PWAInstallModal />
          </div>
        </div>

        {/* Estado Real de Integraciones (/api/panel) */}
        <div className="lex-card rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-mono-tech lex-gold-text">
                Diagnóstico del Servidor (/api/panel)
              </p>
              <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                Integraciones y Variables de Entorno
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadPanelStatus()}
              disabled={loadingPanel}
              className="p-2.5 min-w-[42px] min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-2)] cursor-pointer transition inline-flex items-center justify-center"
              aria-label="Actualizar diagnóstico"
            >
              <RefreshCw className={`w-4 h-4 ${loadingPanel ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {panelError && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/60 text-xs text-amber-900 dark:text-amber-100">
              {panelError}
            </div>
          )}

          {panelData && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-[var(--text)]">
                  Persistencia activa:{' '}
                  <span className="font-mono-tech font-semibold lex-gold-text">
                    {panelData.persistenceMode || 'no-configurada'}
                  </span>
                </span>
                <span className="font-mono-tech text-[11px] text-[var(--text-3)]">
                  {panelData.streamingEnabled ? 'SSE Streaming' : 'JSON'} ·{' '}
                  {panelData.rateLimitActive ? 'Rate-Limit' : 'Sin límite'}
                </span>
              </div>

              {panelData.productionReadiness && (
                <div
                  className={`p-3 rounded-xl border text-xs ${
                    panelData.productionReadiness.readyForPublicSaas
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300/60 text-emerald-900 dark:text-emerald-200'
                      : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300/60 text-amber-900 dark:text-amber-100'
                  }`}
                >
                  {panelData.productionReadiness.summary}
                </div>
              )}

              {panelData.aiProviders?.activeStatus && (
                <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1">
                  <div className="font-semibold text-[var(--text)]">
                    Proveedor IA activo: {panelData.aiProviders.activeProvider} ({panelData.aiProviders.activeStatus.configuredModel})
                  </div>
                  <div className="text-[11px] text-[var(--text-2)]">
                    {panelData.aiProviders.activeStatus.detail}
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-2.5">
                {Object.entries(panelData.integrations).map(([key, info]) => (
                  <div
                    key={key}
                    className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--text)]">
                        {INTEGRATION_LABELS[key] || key}
                      </span>
                      {info.configured ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3 h-3" />
                          {info.status}
                        </span>
                      ) : (
                        <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                          {info.status}
                        </span>
                      )}
                    </div>
                    <div className="font-mono-tech text-[10.5px] text-[var(--text-3)]">
                      Vars: {info.envVars.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-[var(--text-3)] leading-relaxed">
            Por seguridad, ninguna clave privada ni token de sesión se almacena en localStorage ni se expone al navegador.
          </p>
        </div>
      </div>

      {/* Seguridad y Arquitectura Institucional Integrada */}
      <div className="rounded-[28px] overflow-hidden border border-[var(--border)]">
        <SecurityAndTechSection />
      </div>
    </div>
  );
};
