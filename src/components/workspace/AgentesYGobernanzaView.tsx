import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cpu,
  Download,
  ExternalLink,
  FileCheck2,
  Filter,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { buildApiEndpoint, INTEGRATION_CONFIG, type WorkspaceSectionId } from '../../config/integration';
import { ARCHITECTURAL_MEDIA } from '../../data/institutionalContent';
import {
  getWorkspaceRequestHeaders,
  getWorkspaceScope,
  isSessionAuthenticated,
} from '../../services/persistence';
import type { UserSession } from '../AccesoUsuarioModal';
import { WorkspaceVisualHeader } from './WorkspaceVisualHeader';
import type { ClientRecord, StudyTask } from './workspaceTypes';

interface AgentCatalogItem {
  order: number;
  catalogId: string;
  name: string;
  englishRef: string;
  moduleGroup: string;
  priority: 'P0' | 'P1' | 'P2';
  stage: string;
  implementationMode: string;
  status: 'Operativo' | 'Parcialmente operativo' | 'Pendiente de conector externo';
  backendEndpoint: string;
  uiModule: string;
  paraguayProfile: string;
  requiresHumanApproval: boolean;
  externalDependency?: string;
  description: string;
  expectedInput?: string;
  expectedOutput?: string;
  sharedService?: string;
  requiresAiDaemon?: boolean;
  verificationState?:
    | 'operativo_verificado'
    | 'parcial'
    | 'en_pruebas'
    | 'bloqueado_por_dependencia'
    | 'no_requerido';
}

interface ParaguayProfileItem {
  code: string;
  title: string;
  fueros: string[];
  normativaBase: string[];
  cautionNote: string;
  officialPortals: string[];
}

interface GovernanceResponse {
  platform: string;
  summary: {
    totalCatalogAgents: number;
    verifiedOperationalCount: number;
    partialCount: number;
    testingCount: number;
    blockedByDependencyCount: number;
    notRequiredCount: number;
    operationalCount: number;
    externalPendingCount: number;
    certificationNotice?: string;
  };
  paraguayProfiles: ParaguayProfileItem[];
  agents: AgentCatalogItem[];
  aiProvider?: {
    activeProvider: string;
    activeStatus: {
      status: string;
      provider: string;
      configuredModel: string;
      detail: string;
    };
  };
  databasePersistent?: boolean;
}

interface HumanReviewItem {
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
  reviewerName?: string;
  reviewerMatricula?: string;
  decisionNotes?: string;
}

interface AuditTrailEntry {
  id: string;
  timestamp: string;
  workspaceId: string;
  actor: string;
  action: string;
  category: string;
  materia: string;
  agentsInvoked: string[];
  expedienteRef?: string;
  sourcesUsed: string[];
  verificationStatus: string;
  summary: string;
}

interface TriageResponse {
  materiaRecomendada: string;
  subEspecialidadPy: string;
  urgencia: 'critica_inmediata' | 'alta' | 'media' | 'ordinaria';
  justificacionUrgencia: string;
  conflictoOAtencionHumana: string;
  resumenEstructurado: string;
  documentChecklist: Array<{ documento: string; obligatorio: boolean; motivo: string }>;
  suggestedTasks: Array<{ titulo: string; plazoSugerido: string }>;
}

interface PrivacyOverviewResponse {
  workspaceId: string;
  isolationMode: string;
  dataCategoriesProcessed: Array<{
    category: string;
    purpose: string;
    storageLocation: string;
    retentionControl: string;
  }>;
  normativeFrameworkPy: {
    constitutionalBase: string;
    law7593Note: string;
  };
  incidents: Array<{
    id: string;
    reportedAt: string;
    title: string;
    severity: string;
    affectedScope: string;
    containmentActions: string;
    requiresAuthorityAssessment: boolean;
    status: string;
  }>;
}

interface NormativeUpdatesResponse {
  checkedAt: string;
  liveConnectorStatus: string;
  externalLimitationNote: string;
  officialSources: Array<{ name: string; url: string; scope: string }>;
  curatedWatchlist: Array<{
    norma: string;
    fuero: string;
    estado: string;
    detalle: string;
    url: string;
  }>;
  importedSources?: Array<{
    id: string;
    sourceName: string;
    url: string;
    docType: string;
    summary: string;
    sha256: string;
    consultedAt: string;
  }>;
}

interface AgentesYGobernanzaViewProps {
  currentUser: UserSession | null;
  onAddClient: (client: ClientRecord) => void;
  onAddTasksBatch: (newTasks: StudyTask[]) => void;
  onNavigateSection: (section: WorkspaceSectionId) => void;
  onOpenChatWithQuery: (query: string, materia?: string) => void;
  onBackToHome?: () => void;
}

type HubTab = 'governance' | 'review_audit' | 'triage' | 'privacy_updates';

export const AgentesYGobernanzaView: React.FC<AgentesYGobernanzaViewProps> = ({
  currentUser,
  onAddClient,
  onAddTasksBatch,
  onNavigateSection,
  onOpenChatWithQuery,
  onBackToHome,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('governance');
  const workspaceScope = getWorkspaceScope();

  // Tab 1: Matriz de 54 Agentes y Gobernanza (#148)
  const [govData, setGovData] = useState<GovernanceResponse | null>(null);
  const [loadingGov, setLoadingGov] = useState(false);
  const [govError, setGovError] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<'Todas' | 'P0' | 'P1' | 'P2'>('Todas');
  const [statusFilter, setStatusFilter] = useState<string>('Todos');
  const [groupFilter, setGroupFilter] = useState<string>('Todos');
  const [agentSearch, setAgentSearch] = useState('');

  // Tab 2: Revisión Humana (#157) & Bitácora (#158)
  const [reviews, setReviews] = useState<HumanReviewItem[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditTrailEntry[]>([]);
  const [loadingReviewAudit, setLoadingReviewAudit] = useState(false);
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<string>('todas');
  const [reviewerName, setReviewerName] = useState(currentUser?.nombre || '');
  const [reviewerMatricula, setReviewerMatricula] = useState(
    currentUser?.matricula && currentUser.matricula !== 'DEMO-LOCAL' ? currentUser.matricula : ''
  );
  const [decisionNotesById, setDecisionNotesById] = useState<Record<string, string>>({});
  const [reviewNotice, setReviewNotice] = useState<string | null>(null);
  const [submittingReviewId, setSubmittingReviewId] = useState<string | null>(null);

  // Tab 3: Triage y Recepción (#112/#122/#128)
  const [intakeForm, setIntakeForm] = useState({
    clientName: '',
    clientType: 'Persona Física' as ClientRecord['tipo'],
    description: '',
  });
  const [triageLoading, setTriageLoading] = useState(false);
  const [triageError, setTriageError] = useState<string | null>(null);
  const [triageResult, setTriageResult] = useState<TriageResponse | null>(null);
  const [triageActionMsg, setTriageActionMsg] = useState<string | null>(null);

  // Tab 4: Privacidad (#141/#142/#146) y Novedades PY (#8 / PY-10)
  const [privacyData, setPrivacyData] = useState<PrivacyOverviewResponse | null>(null);
  const [updatesData, setUpdatesData] = useState<NormativeUpdatesResponse | null>(null);
  const [loadingPrivacy, setLoadingPrivacy] = useState(false);
  const [orgNameForPolicy, setOrgNameForPolicy] = useState(currentUser?.nombre || '');
  const [generatedPolicy, setGeneratedPolicy] = useState<string | null>(null);
  const [policyReviewNotice, setPolicyReviewNotice] = useState<string | null>(null);
  const [incidentForm, setIncidentForm] = useState({
    title: '',
    severity: 'media' as 'baja' | 'media' | 'alta' | 'critica',
    affectedScope: '',
    containmentActions: '',
    requiresAuthorityAssessment: true,
  });
  const [incidentNotice, setIncidentNotice] = useState<string | null>(null);

  const [normImportForm, setNormImportForm] = useState({
    sourceName: 'BACN – Leyes Paraguayas',
    url: 'https://www.bacn.gov.py/leyes-paraguayas',
    ley: '',
    numero: '',
    titulo: '',
    contenido: '',
  });
  const [normImportNotice, setNormImportNotice] = useState<string | null>(null);
  const [normImporting, setNormImporting] = useState(false);

  const loadGovernance = useCallback(async () => {
    setLoadingGov(true);
    setGovError(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.agentsGovernance), {
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as GovernanceResponse;
      setGovData(json);
    } catch (err) {
      setGovError(
        err instanceof Error ? err.message : 'No se pudo cargar el registro multiagente.'
      );
    } finally {
      setLoadingGov(false);
    }
  }, []);

  const loadReviewAndAudit = useCallback(async () => {
    if (!isSessionAuthenticated()) {
      setReviews([]);
      setAuditEntries([]);
      return;
    }
    setLoadingReviewAudit(true);
    try {
      const [revRes, audRes] = await Promise.all([
        fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.humanReview), {
          credentials: 'include',
          headers: getWorkspaceRequestHeaders(),
        }),
        fetch(
          buildApiEndpoint(
            `${INTEGRATION_CONFIG.ENDPOINTS.auditTrail}?category=${encodeURIComponent(auditCategoryFilter)}`
          ),
          { credentials: 'include', headers: getWorkspaceRequestHeaders() }
        ),
      ]);
      if (revRes.ok) {
        const revJson = await revRes.json();
        setReviews(Array.isArray(revJson.items) ? revJson.items : []);
      }
      if (audRes.ok) {
        const audJson = await audRes.json();
        setAuditEntries(Array.isArray(audJson.entries) ? audJson.entries : []);
      }
    } finally {
      setLoadingReviewAudit(false);
    }
  }, [auditCategoryFilter]);

  const loadPrivacyAndUpdates = useCallback(async () => {
    setLoadingPrivacy(true);
    try {
      const updPromise = fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.normativeUpdates), {
        credentials: 'include',
        headers: getWorkspaceRequestHeaders(),
      });
      const privPromise = isSessionAuthenticated()
        ? fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.privacyCompliance), {
            credentials: 'include',
            headers: getWorkspaceRequestHeaders(),
          })
        : Promise.resolve(null);

      const [privRes, updRes] = await Promise.all([privPromise, updPromise]);
      if (privRes && privRes.ok) {
        setPrivacyData((await privRes.json()) as PrivacyOverviewResponse);
      } else {
        setPrivacyData(null);
      }
      if (updRes.ok) {
        setUpdatesData((await updRes.json()) as NormativeUpdatesResponse);
      }
    } finally {
      setLoadingPrivacy(false);
    }
  }, []);

  useEffect(() => {
    void loadGovernance();
  }, [loadGovernance]);

  useEffect(() => {
    if (activeTab === 'review_audit') {
      void loadReviewAndAudit();
    } else if (activeTab === 'privacy_updates') {
      void loadPrivacyAndUpdates();
    }
  }, [activeTab, loadReviewAndAudit, loadPrivacyAndUpdates]);

  const moduleGroups = useMemo(() => {
    if (!govData) return ['Todos'];
    return ['Todos', ...Array.from(new Set(govData.agents.map((a) => a.moduleGroup)))];
  }, [govData]);

  const filteredAgents = useMemo(() => {
    if (!govData) return [];
    const q = agentSearch.trim().toLowerCase();
    return govData.agents.filter((a) => {
      if (priorityFilter !== 'Todas' && a.priority !== priorityFilter) return false;
      if (statusFilter !== 'Todos' && a.status !== statusFilter) return false;
      if (groupFilter !== 'Todos' && a.moduleGroup !== groupFilter) return false;
      if (
        q &&
        !`${a.catalogId} ${a.name} ${a.englishRef} ${a.description} ${a.paraguayProfile} ${a.backendEndpoint}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [govData, priorityFilter, statusFilter, groupFilter, agentSearch]);

  const handleOpenAgentModule = (agent: AgentCatalogItem) => {
    const ui = agent.uiModule.toLowerCase();
    if (ui.includes('chat')) {
      onNavigateSection('chat');
    } else if (ui.includes('documentos')) {
      onNavigateSection('documentos');
    } else if (ui.includes('redactor')) {
      onNavigateSection('redactor');
    } else if (ui.includes('expedientes')) {
      onNavigateSection('expedientes');
    } else if (ui.includes('herramientas')) {
      onNavigateSection('herramientas');
    } else if (ui.includes('biblioteca')) {
      onNavigateSection('biblioteca');
    } else if (ui.includes('investigacion') || ui.includes('investigación')) {
      onNavigateSection('investigacion');
    } else if (ui.includes('triage')) {
      setActiveTab('triage');
    } else if (ui.includes('revisión') || ui.includes('bitácora')) {
      setActiveTab('review_audit');
    } else if (ui.includes('privacidad') || ui.includes('novedades')) {
      setActiveTab('privacy_updates');
    } else {
      onOpenChatWithQuery(
        `Consulta especializada activando ${agent.catalogId} ${agent.name} (${agent.paraguayProfile}): describe tu caso o norma a verificar.`
      );
    }
  };

  const handleSubmitReviewDecision = async (
    itemId: string,
    status: 'approved' | 'changes_requested' | 'rejected'
  ) => {
    if (!reviewerName.trim()) {
      setReviewNotice('Ingresa el nombre del abogado revisor antes de registrar la decisión.');
      return;
    }
    setSubmittingReviewId(itemId);
    setReviewNotice(null);
    try {
      const res = await fetch(
        buildApiEndpoint(`${INTEGRATION_CONFIG.ENDPOINTS.humanReview}/${encodeURIComponent(itemId)}/decision`),
        {
          method: 'POST',
          credentials: 'include',
          headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            status,
            reviewerName: reviewerName.trim(),
            reviewerMatricula: reviewerMatricula.trim() || undefined,
            decisionNotes: decisionNotesById[itemId] || undefined,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setReviewNotice(`Decisión "${status}" registrada en Compuerta #157 y Bitácora #158.`);
      await loadReviewAndAudit();
    } catch (err) {
      setReviewNotice(
        err instanceof Error ? err.message : 'No se pudo registrar la decisión humana.'
      );
    } finally {
      setSubmittingReviewId(null);
    }
  };

  const handleExportAuditJson = () => {
    const blob = new Blob(
      [JSON.stringify({ workspaceId: workspaceScope, exportedAt: new Date().toISOString(), entries: auditEntries }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexiaparaguay_bitacora_${workspaceScope}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRunTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeForm.description.trim()) return;
    setTriageLoading(true);
    setTriageError(null);
    setTriageResult(null);
    setTriageActionMsg(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.intakeTriage), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          clientName: intakeForm.clientName.trim() || 'Solicitante',
          clientType: intakeForm.clientType,
          description: intakeForm.description.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setTriageResult(json as TriageResponse);
    } catch (err) {
      setTriageError(
        err instanceof Error ? err.message : 'No se pudo ejecutar el triage automático.'
      );
    } finally {
      setTriageLoading(false);
    }
  };

  const handleSaveTriageClient = () => {
    if (!triageResult) return;
    const nombre = intakeForm.clientName.trim() || 'Cliente derivado de Triage';
    onAddClient({
      id: `cli-tri-${Date.now()}`,
      nombre,
      documento: '[COMPLETAR: CI / RUC]',
      telefono: '[COMPLETAR]',
      email: '[COMPLETAR]',
      tipo: intakeForm.clientType,
    });
    setTriageActionMsg(`Cliente "${nombre}" guardado en CRM (Expedientes y Clientes).`);
  };

  const handleCreateTriageTasks = () => {
    if (!triageResult) return;
    const newTasks: StudyTask[] = triageResult.suggestedTasks.map((t, idx) => ({
      id: `tsk-tri-${Date.now()}-${idx}`,
      titulo: `${t.titulo} (${triageResult.materiaRecomendada})`,
      responsable: currentUser?.nombre || 'Abogado de turno',
      expedienteRef: `Triage · ${intakeForm.clientName.trim() || 'Nuevo caso'}`,
      vencimiento: t.plazoSugerido || 'Revisar plazo',
      completada: false,
    }));
    if (newTasks.length > 0) {
      onAddTasksBatch(newTasks);
      setTriageActionMsg(`${newTasks.length} tarea(s) agregadas a Tareas del Estudio (#116).`);
    }
  };

  const handleGeneratePrivacyPolicy = async () => {
    setPolicyReviewNotice(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.privacyCompliance), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'generate_policy',
          organizationName: orgNameForPolicy.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setGeneratedPolicy(json.policyDraft || '');
      setPolicyReviewNotice(
        'Borrador generado por #142 Privacy Policy Agent y enviado automáticamente a Compuerta de Revisión Humana (#157).'
      );
    } catch (err) {
      setPolicyReviewNotice(
        err instanceof Error ? err.message : 'No se pudo generar el aviso de privacidad.'
      );
    }
  };

  const handleReportIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incidentForm.title.trim() || !incidentForm.affectedScope.trim()) return;
    setIncidentNotice(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.privacyCompliance), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'report_incident',
          ...incidentForm,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setIncidentForm({
        title: '',
        severity: 'media',
        affectedScope: '',
        containmentActions: '',
        requiresAuthorityAssessment: true,
      });
      setIncidentNotice('Incidente registrado en el espacio de trabajo y en Bitácora #158.');
      await loadPrivacyAndUpdates();
    } catch (err) {
      setIncidentNotice(
        err instanceof Error ? err.message : 'No se pudo registrar el incidente.'
      );
    }
  };

  const handleImportNormative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!normImportForm.ley.trim() || !normImportForm.contenido.trim()) return;
    setNormImporting(true);
    setNormImportNotice(null);
    try {
      const res = await fetch(buildApiEndpoint(INTEGRATION_CONFIG.ENDPOINTS.normativeImport), {
        method: 'POST',
        credentials: 'include',
        headers: getWorkspaceRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          sourceName: normImportForm.sourceName,
          url: normImportForm.url,
          docType: 'Ley / Disposición Oficial',
          ley: normImportForm.ley,
          numero: normImportForm.numero || 'General',
          titulo: normImportForm.titulo || normImportForm.ley,
          contenido: normImportForm.contenido,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setNormImportNotice('Fuente oficial importada con SHA-256 al corpus normativo.');
      setNormImportForm((prev) => ({ ...prev, ley: '', numero: '', titulo: '', contenido: '' }));
      await loadPrivacyAndUpdates();
    } catch (err) {
      setNormImportNotice(
        err instanceof Error ? err.message : 'No se pudo importar la fuente normativa.'
      );
    } finally {
      setNormImporting(false);
    }
  };

  const pendingReviewsCount = reviews.filter((r) => r.status === 'pending_review').length;

  return (
    <div className="space-y-6">
      <WorkspaceVisualHeader
        eyebrow="Arquitectura de 7 Capas · 54 Agentes Jurídicos"
        title="Ecosistema Multiagente, Gobernanza y Control Humano"
        description="Orquestación trazable de los 54 agentes integrados en LexIAParaguay: matriz de gobernanza (#148), compuerta de aprobación humana (#157), bitácora auditable (#158), triage (#112/#122), privacidad y vigilancia normativa paraguaya."
        image={ARCHITECTURAL_MEDIA.arquitecturaTech}
        imageAlt="Ecosistema Multiagente y Gobernanza LegalTech en Paraguay"
        onBackToHome={onBackToHome}
        actions={
          <div className="flex items-center gap-2 text-xs font-mono-tech text-white/85 px-3 py-2 rounded-xl bg-white/[0.06] border border-white/15">
            <Lock className="w-3.5 h-3.5 text-[#E7C878]" />
            <span>Workspace aislado (#155): {workspaceScope}</span>
          </div>
        }
      />

      {/* Navegación compacta por pestañas */}
      <div
        role="tablist"
        aria-label="Secciones del Ecosistema Multiagente"
        className="flex flex-wrap gap-2"
      >
        {[
          {
            id: 'governance' as HubTab,
            label: `Matriz 54 Agentes y Gobernanza (#148)`,
            icon: Cpu,
          },
          {
            id: 'review_audit' as HubTab,
            label: `Revisión Humana (#157) y Bitácora (#158)${pendingReviewsCount > 0 ? ` · ${pendingReviewsCount}` : ''}`,
            icon: ClipboardCheck,
          },
          {
            id: 'triage' as HubTab,
            label: 'Triage y Recepción (#112/#122/#128)',
            icon: Users,
          },
          {
            id: 'privacy_updates' as HubTab,
            label: 'Privacidad (#141/#146) y Novedades PY',
            icon: ShieldCheck,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold border transition inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] border-[#0B1020] dark:border-[#D6B25E]'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text)] hover:border-[var(--border-2)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MATRIZ DE 54 AGENTES Y GOBERNANZA (#148) */}
      {activeTab === 'governance' && (
        <div className="space-y-5">
          {govError && (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-300/60 text-xs text-red-900 dark:text-red-200">
              No se pudo cargar /api/agents/governance: {govError}
            </div>
          )}

          {govData && (
            <>
              {govData.summary.certificationNotice && (
                <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-2)] leading-relaxed">
                  <strong className="text-[var(--text)]">Transparencia de verificación: </strong>
                  {govData.summary.certificationNotice}
                  {govData.aiProvider?.activeStatus?.detail && (
                    <span className="block mt-1 font-mono-tech text-[11px] text-[var(--text-3)]">
                      Proveedor IA activo ({govData.aiProvider.activeProvider}): {govData.aiProvider.activeStatus.detail}
                    </span>
                  )}
                </div>
              )}

              {/* KPIs de estado real sin inflar capacidades */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="lex-card rounded-[22px] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-3)]">Catálogo completo</div>
                  <div className="font-mono-tech tabular-nums text-2xl font-bold text-[var(--text)]">
                    {govData.summary.totalCatalogAgents}
                  </div>
                  <div className="text-[11px] text-[var(--text-2)]">Roles especificados</div>
                </div>
                <div className="lex-card rounded-[22px] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-3)]">Operativos verificados</div>
                  <div className="font-mono-tech tabular-nums text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {govData.summary.verifiedOperationalCount}
                  </div>
                  <div className="text-[11px] text-[var(--text-2)]">Servicios y reglas activos</div>
                </div>
                <div className="lex-card rounded-[22px] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-3)]">Parciales / En pruebas</div>
                  <div className="font-mono-tech tabular-nums text-2xl font-bold text-amber-700 dark:text-amber-300">
                    {govData.summary.partialCount + govData.summary.testingCount}
                  </div>
                  <div className="text-[11px] text-[var(--text-2)]">Con respaldo local o manual</div>
                </div>
                <div className="lex-card rounded-[22px] p-4 space-y-1">
                  <div className="text-xs text-[var(--text-3)]">Bloqueados por dependencia</div>
                  <div className="font-mono-tech tabular-nums text-2xl font-bold text-[var(--text-2)]">
                    {govData.summary.blockedByDependencyCount}
                  </div>
                  <div className="text-[11px] text-[var(--text-2)]">Requiere proveedor IA activo o conector oficial externo</div>
                </div>
              </div>

              {/* Barra de filtros */}
              <div className="lex-card rounded-[24px] p-4 sm:p-5 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 text-[var(--text-3)] absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    value={agentSearch}
                    onChange={(e) => setAgentSearch(e.target.value)}
                    placeholder="Buscar agente por ID (#151, PY-10), función, módulo o endpoint..."
                    className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                    {(['Todas', 'P0', 'P1', 'P2'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPriorityFilter(p)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          priorityFilter === p
                            ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                            : 'text-[var(--text-3)] hover:text-[var(--text)]'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Filtrar por estado"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
                  >
                    <option value="Todos">Todos los estados</option>
                    <option value="Operativo">Operativo</option>
                    <option value="Parcialmente operativo">Parcialmente operativo</option>
                    <option value="Pendiente de conector externo">Pendiente de conector externo</option>
                  </select>

                  <select
                    aria-label="Filtrar por grupo funcional"
                    value={groupFilter}
                    onChange={(e) => setGroupFilter(e.target.value)}
                    className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer max-w-[230px]"
                  >
                    {moduleGroups.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => void loadGovernance()}
                    disabled={loadingGov}
                    aria-label="Recargar catálogo"
                    className="h-10 w-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center text-[var(--text)] cursor-pointer hover:border-[var(--border-2)]"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingGov ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Tabla compacta de trazabilidad de los 54 agentes */}
              <div className="lex-card rounded-[24px] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-2)]">
                  <span>
                    Mostrando <strong className="font-mono-tech tabular-nums text-[var(--text)]">{filteredAgents.length}</strong> de{' '}
                    <strong className="font-mono-tech tabular-nums text-[var(--text)]">{govData.agents.length}</strong> agentes del ecosistema
                  </span>
                  <span className="font-mono-tech text-[11px] text-[var(--text-3)]">
                    Gobernanza activa (#148) · Aprobación humana obligatoria (#157) en alto impacto
                  </span>
                </div>

                {filteredAgents.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[var(--text-2)]">
                    No hay agentes que coincidan con el filtro aplicado.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-3)] font-mono-tech">
                          <th className="py-3 px-4"># / ID</th>
                          <th className="py-3 px-4">Agente y Rol</th>
                          <th className="py-3 px-4">Prioridad / Perfil PY</th>
                          <th className="py-3 px-4">Estado Real</th>
                          <th className="py-3 px-4">Endpoint / Módulo</th>
                          <th className="py-3 px-4 text-right">Acción</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {filteredAgents.map((agent) => (
                          <tr
                            key={agent.catalogId}
                            className="hover:bg-[var(--surface-2)]/60 transition-colors"
                          >
                            <td className="py-3 px-4 align-top whitespace-nowrap font-mono-tech tabular-nums">
                              <span className="text-[var(--text-3)] mr-1.5">
                                {String(agent.order).padStart(2, '0')}
                              </span>
                              <span className="font-semibold lex-gold-text">{agent.catalogId}</span>
                            </td>
                            <td className="py-3 px-4 align-top min-w-[260px]">
                              <div className="font-semibold text-[var(--text)]">{agent.name}</div>
                              <div className="text-[11px] text-[var(--text-3)] mt-0.5">
                                {agent.moduleGroup} · {agent.englishRef}
                              </div>
                              <p className="text-[11.5px] text-[var(--text-2)] mt-1 leading-relaxed">
                                {agent.description}
                              </p>
                              {agent.sharedService && (
                                <div className="text-[10.5px] font-mono-tech text-[var(--text-3)] mt-1">
                                  Servicio: {agent.sharedService}
                                </div>
                              )}
                              {agent.externalDependency && (
                                <div className="text-[11px] text-amber-700 dark:text-amber-300 mt-1">
                                  Dependencia externa: {agent.externalDependency}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 align-top whitespace-nowrap font-mono-tech">
                              <div className="font-semibold text-[var(--text)]">{agent.priority}</div>
                              <div className="text-[11px] text-[var(--text-3)] mt-0.5">
                                {agent.paraguayProfile}
                              </div>
                              {agent.requiresHumanApproval && (
                                <div className="text-[10.5px] text-[#2F5FFF] dark:text-[#E7C878] mt-1">
                                  Requiere Gate #157
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 align-top whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 font-medium ${
                                  agent.verificationState === 'operativo_verificado'
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : agent.verificationState === 'parcial' || agent.verificationState === 'en_pruebas'
                                      ? 'text-amber-700 dark:text-amber-300'
                                      : 'text-[var(--text-3)]'
                                }`}
                              >
                                {agent.verificationState === 'operativo_verificado' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                ) : agent.verificationState === 'parcial' || agent.verificationState === 'en_pruebas' ? (
                                  <Clock className="w-3.5 h-3.5" />
                                ) : (
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                )}
                                <span>{agent.status}</span>
                              </span>
                              {agent.verificationState && (
                                <div className="font-mono-tech text-[10px] text-[var(--text-3)] mt-0.5">
                                  {agent.verificationState}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 align-top min-w-[180px]">
                              <div className="font-mono-tech text-[11px] text-[var(--text)]">
                                {agent.backendEndpoint}
                              </div>
                              <div className="text-[11px] text-[var(--text-3)] mt-0.5">
                                {agent.uiModule}
                              </div>
                            </td>
                            <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleOpenAgentModule(agent)}
                                className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[11px] font-semibold text-[var(--text)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <span>Abrir</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: REVISIÓN HUMANA (#157) Y BITÁCORA AUDITABLE (#158) */}
      {activeTab === 'review_audit' && (
        <div className="grid lg:grid-cols-2 gap-5 items-start">
          {/* Compuerta #157 */}
          <section className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <p className="text-xs font-mono-tech lex-gold-text">Agente #157 · Control Profesional</p>
                <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                  Bandeja de Revisión Humana Obligatoria
                </h2>
                <p className="text-xs text-[var(--text-2)] mt-1">
                  Ningún escrito, análisis de alto riesgo o aviso de privacidad queda aprobado sin firma o conformidad expresa del abogado matriculado.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadReviewAndAudit()}
                disabled={loadingReviewAudit}
                aria-label="Actualizar bandeja"
                className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loadingReviewAudit ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Datos del revisor humano */}
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Abogado revisor (obligatorio para aprobar) *"
                className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
              <input
                value={reviewerMatricula}
                onChange={(e) => setReviewerMatricula(e.target.value)}
                placeholder="Matrícula CSJ (opcional)"
                className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] font-mono-tech outline-none"
              />
            </div>

            {reviewNotice && (
              <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[#D6B25E]/40 text-xs text-[var(--text)]">
                {reviewNotice}
              </div>
            )}

            {reviews.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-2)] text-center space-y-2">
                <p>No hay documentos pendientes ni resueltos en este espacio de trabajo.</p>
                <p className="text-[var(--text-3)]">
                  Envía respuestas desde LEXIA AI, contratos desde Documentos o borradores desde el Redactor Forense para registrar aquí su aprobación humana.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {reviews.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--text)]">{item.title}</span>
                      <span
                        className={`font-mono-tech font-semibold ${
                          item.status === 'approved'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : item.status === 'rejected'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {item.status === 'approved'
                          ? 'Aprobado'
                          : item.status === 'rejected'
                            ? 'Rechazado'
                            : item.status === 'changes_requested'
                              ? 'Requiere cambios'
                              : 'Pendiente de revisión'}
                      </span>
                    </div>

                    <div className="text-[11px] text-[var(--text-3)] font-mono-tech tabular-nums">
                      {item.docType} · {item.materia} · Origen: {item.sourceAgent} · Riesgo {item.riskLevel}
                    </div>

                    {item.validationWarnings.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/50 text-[11px] text-amber-900 dark:text-amber-200 space-y-0.5">
                        {item.validationWarnings.map((w, idx) => (
                          <div key={idx}>• {w}</div>
                        ))}
                      </div>
                    )}

                    <pre className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] text-[var(--text-2)] whitespace-pre-wrap max-h-40 overflow-y-auto font-sans leading-relaxed">
                      {item.contentPreview}
                    </pre>

                    {item.status === 'pending_review' || item.status === 'changes_requested' ? (
                      <div className="space-y-2 pt-1">
                        <input
                          value={decisionNotesById[item.id] || ''}
                          onChange={(e) =>
                            setDecisionNotesById((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Observación profesional o justificación de decisión..."
                          className="w-full h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] outline-none"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={submittingReviewId === item.id}
                            onClick={() => void handleSubmitReviewDecision(item.id, 'approved')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Aprobar uso final
                          </button>
                          <button
                            type="button"
                            disabled={submittingReviewId === item.id}
                            onClick={() =>
                              void handleSubmitReviewDecision(item.id, 'changes_requested')
                            }
                            className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] cursor-pointer disabled:opacity-50"
                          >
                            Solicitar cambios
                          </button>
                          <button
                            type="button"
                            disabled={submittingReviewId === item.id}
                            onClick={() => void handleSubmitReviewDecision(item.id, 'rejected')}
                            className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            Rechazar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-[var(--text-2)] pt-1 border-t border-[var(--border)]">
                        Resuelto por <strong>{item.reviewerName}</strong>
                        {item.reviewerMatricula ? ` (Mat. ${item.reviewerMatricula})` : ''}
                        {item.decisionNotes ? ` — ${item.decisionNotes}` : ''}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Bitácora #158 */}
          <section className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <p className="text-xs font-mono-tech lex-gold-text">Agente #158 · Trazabilidad Jurídica</p>
                <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                  Bitácora Auditable del Workspace
                </h2>
                <p className="text-xs text-[var(--text-2)] mt-1">
                  Registro cronológico de consultas, OCR, validaciones, decisiones humanas e incidentes.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Filtrar bitácora por categoría"
                  value={auditCategoryFilter}
                  onChange={(e) => setAuditCategoryFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
                >
                  <option value="todas">Todas</option>
                  <option value="consulta_ia">Consultas IA</option>
                  <option value="ocr_documento">OCR y Q&A</option>
                  <option value="analisis_contrato">Contratos</option>
                  <option value="analisis_caso">Casos</option>
                  <option value="validacion">Validación</option>
                  <option value="revision_humana">Revisión Humana</option>
                  <option value="triage">Triage</option>
                  <option value="privacidad">Privacidad</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportAuditJson}
                  disabled={auditEntries.length === 0}
                  className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON</span>
                </button>
              </div>
            </div>

            {auditEntries.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-2)] text-center">
                Aún no se registraron eventos en la bitácora de este espacio de trabajo ({workspaceScope}).
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
                {auditEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--text)]">{entry.action}</span>
                      <span className="font-mono-tech tabular-nums text-[10.5px] text-[var(--text-3)]">
                        {new Date(entry.timestamp).toLocaleString('es-PY')}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-3)] font-mono-tech">
                      {entry.actor} · {entry.materia}
                      {entry.expedienteRef ? ` · Exp: ${entry.expedienteRef}` : ''} · Estado:{' '}
                      <span className="text-[var(--text-2)]">{entry.verificationStatus}</span>
                    </div>
                    <p className="text-[var(--text-2)] leading-relaxed">{entry.summary}</p>
                    {entry.agentsInvoked.length > 0 && (
                      <div className="text-[10.5px] text-[var(--text-3)] font-mono-tech">
                        Agentes: {entry.agentsInvoked.join(' · ')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: TRIAGE Y RECEPCIÓN DE CLIENTES (#112 / #122 / #128) */}
      {activeTab === 'triage' && (
        <div className="grid lg:grid-cols-[0.95fr_1.25fr] gap-5 items-start">
          <form
            onSubmit={handleRunTriage}
            className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4"
          >
            <div>
              <p className="text-xs font-mono-tech lex-gold-text">
                Agentes #112, #122 y #128 · Admisión Jurídica
              </p>
              <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                Clasificación de Caso, Urgencia y Checklist Documental
              </h2>
              <p className="text-xs text-[var(--text-2)] mt-1">
                Evalúa consultas iniciales para asignar fuero paraguayo, detectar urgencias procesales y listar la documentación requerida.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                value={intakeForm.clientName}
                onChange={(e) => setIntakeForm({ ...intakeForm, clientName: e.target.value })}
                placeholder="Nombre o Razón Social del consultante"
                className="h-11 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
              <select
                value={intakeForm.clientType}
                onChange={(e) =>
                  setIntakeForm({
                    ...intakeForm,
                    clientType: e.target.value as ClientRecord['tipo'],
                  })
                }
                className="h-11 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
              >
                <option value="Persona Física">Persona Física</option>
                <option value="Persona Jurídica">Persona Jurídica</option>
              </select>
            </div>

            <textarea
              required
              rows={5}
              value={intakeForm.description}
              onChange={(e) => setIntakeForm({ ...intakeForm, description: e.target.value })}
              placeholder="Describe los hechos consultados (ej: recepción de cédula de notificación, despido reciente, intimación tributaria, conflicto societario o familiar)..."
              className="w-full p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none leading-relaxed"
            />

            {triageError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-300/60 text-xs text-red-900 dark:text-red-200">
                {triageError}
              </div>
            )}

            <button
              type="submit"
              disabled={triageLoading}
              className="w-full h-11 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer hover:opacity-90 transition disabled:opacity-50"
            >
              {triageLoading
                ? 'Ejecutando #112 Intake + #122 Triage + #128 Checklist...'
                : 'Ejecutar Triage Jurídico IA'}
            </button>
          </form>

          <div className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
            {!triageResult ? (
              <div className="p-8 text-center text-sm text-[var(--text-2)] space-y-2">
                <Filter className="w-6 h-6 mx-auto text-[var(--text-3)]" aria-hidden="true" />
                <p>
                  Completa el relato de la consulta inicial para obtener clasificación de fuero, nivel de urgencia procesal, checklist documental y tareas iniciales.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div>
                    <div className="text-xs font-mono-tech lex-gold-text">
                      {triageResult.materiaRecomendada} · {triageResult.subEspecialidadPy}
                    </div>
                    <h3 className="font-serif-display text-xl font-semibold text-[var(--text)] mt-0.5">
                      Resultado del Triage Jurídico
                    </h3>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-lg text-xs font-mono-tech font-semibold border ${
                      triageResult.urgencia === 'critica_inmediata' ||
                      triageResult.urgencia === 'alta'
                        ? 'bg-red-50 dark:bg-red-950/30 border-red-300 text-red-700 dark:text-red-300'
                        : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text)]'
                    }`}
                  >
                    Urgencia: {triageResult.urgencia}
                  </span>
                </div>

                <div className="space-y-2 text-xs text-[var(--text-2)] leading-relaxed">
                  <p>{triageResult.resumenEstructurado}</p>
                  <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                    <strong className="text-[var(--text)]">Justificación de urgencia: </strong>
                    {triageResult.justificacionUrgencia}
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-300/50 text-amber-900 dark:text-amber-200">
                    <strong>Control humano / conflicto (#112): </strong>
                    {triageResult.conflictoOAtencionHumana}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--text)]">
                    Checklist de Documentación Requerida (#128)
                  </div>
                  <div className="space-y-1.5">
                    {triageResult.documentChecklist.map((doc, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="font-medium text-[var(--text)]">{doc.documento}</div>
                          <div className="text-[11px] text-[var(--text-3)]">{doc.motivo}</div>
                        </div>
                        <span className="font-mono-tech text-[10.5px] shrink-0 text-[var(--text-2)]">
                          {doc.obligatorio ? 'Obligatorio' : 'Complementario'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {triageActionMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300/60 text-xs text-emerald-800 dark:text-emerald-200">
                    {triageActionMsg}
                  </div>
                )}

                <div className="pt-2 border-t border-[var(--border)] flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSaveTriageClient}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Guardar Cliente en CRM</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateTriageTasks}
                    className="px-4 py-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Crear Tareas en Estudio ({triageResult.suggestedTasks.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenChatWithQuery(
                        `Evaluación jurídica de admisión (${triageResult.materiaRecomendada}): ${triageResult.resumenEstructurado}`,
                        triageResult.materiaRecomendada
                      )
                    }
                    className="px-4 py-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] cursor-pointer"
                  >
                    Abrir en LEXIA AI →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: PRIVACIDAD (#141/#142/#146) Y NOVEDADES NORMATIVAS PY (#8 / PY-10) */}
      {activeTab === 'privacy_updates' && (
        <div className="grid lg:grid-cols-2 gap-5 items-start">
          {/* Privacidad y Breach Response */}
          <section className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-4">
              <div>
                <p className="text-xs font-mono-tech lex-gold-text">
                  Agentes #141, #142, #146 y #155
                </p>
                <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                  Privacidad, Aislamiento y Respuesta a Incidentes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void loadPrivacyAndUpdates()}
                disabled={loadingPrivacy}
                aria-label="Actualizar privacidad"
                className="p-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loadingPrivacy ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {privacyData && (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1">
                  <div className="font-semibold text-[var(--text)]">
                    Marco Normativo Paraguayo (CN Art. 135 y Ley 7593/2025)
                  </div>
                  <p className="text-[var(--text-2)]">{privacyData.normativeFrameworkPy.constitutionalBase}</p>
                  <p className="text-amber-700 dark:text-amber-300 leading-relaxed">
                    {privacyData.normativeFrameworkPy.law7593Note}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-[var(--text)]">
                    Inventario de Flujos de Datos (#141 · Aislamiento: {privacyData.workspaceId})
                  </div>
                  {privacyData.dataCategoriesProcessed.map((cat) => (
                    <div
                      key={cat.category}
                      className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1"
                    >
                      <div className="font-semibold text-[var(--text)]">{cat.category}</div>
                      <div className="text-[var(--text-2)]">Finalidad: {cat.purpose}</div>
                      <div className="text-[var(--text-3)] font-mono-tech text-[11px]">
                        Almacenamiento: {cat.storageLocation}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Generador de Aviso de Privacidad (#142) */}
            <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
              <div className="text-xs font-semibold text-[var(--text)]">
                Generar Aviso / Política de Privacidad (#142 → Revisión #157)
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  value={orgNameForPolicy}
                  onChange={(e) => setOrgNameForPolicy(e.target.value)}
                  placeholder="Nombre del Estudio Jurídico o Empresa"
                  className="flex-1 min-w-[200px] h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleGeneratePrivacyPolicy()}
                  className="h-10 px-4 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer"
                >
                  Generar borrador
                </button>
              </div>
              {policyReviewNotice && (
                <p className="text-xs text-emerald-700 dark:text-emerald-300">{policyReviewNotice}</p>
              )}
              {generatedPolicy && (
                <pre className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-[11.5px] text-[var(--text)] whitespace-pre-wrap max-h-56 overflow-y-auto font-sans leading-relaxed">
                  {generatedPolicy}
                </pre>
              )}
            </div>

            {/* Registro de Incidente (#146) */}
            <form
              onSubmit={handleReportIncident}
              className="pt-3 border-t border-[var(--border)] space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Registrar Incidente de Seguridad / Brecha (#146)</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  required
                  value={incidentForm.title}
                  onChange={(e) => setIncidentForm({ ...incidentForm, title: e.target.value })}
                  placeholder="Título del incidente *"
                  className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                />
                <select
                  value={incidentForm.severity}
                  onChange={(e) =>
                    setIncidentForm({
                      ...incidentForm,
                      severity: e.target.value as typeof incidentForm.severity,
                    })
                  }
                  className="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none cursor-pointer"
                >
                  <option value="baja">Severidad Baja</option>
                  <option value="media">Severidad Media</option>
                  <option value="alta">Severidad Alta</option>
                  <option value="critica">Severidad Crítica</option>
                </select>
              </div>
              <input
                required
                value={incidentForm.affectedScope}
                onChange={(e) =>
                  setIncidentForm({ ...incidentForm, affectedScope: e.target.value })
                }
                placeholder="Alcance afectado (expedientes, correos, equipo) *"
                className="w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
              <input
                value={incidentForm.containmentActions}
                onChange={(e) =>
                  setIncidentForm({ ...incidentForm, containmentActions: e.target.value })
                }
                placeholder="Acciones inmediatas de contención ejecutadas"
                className="w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[var(--border-2)] cursor-pointer"
              >
                Registrar incidente en bitácora
              </button>
              {incidentNotice && <p className="text-xs text-[var(--text-2)]">{incidentNotice}</p>}
            </form>
          </section>

          {/* Novedades Normativas PY (#8 / PY-10) */}
          <section className="lex-card rounded-[24px] p-5 sm:p-6 space-y-4">
            <div className="border-b border-[var(--border)] pb-4">
              <p className="text-xs font-mono-tech lex-gold-text">
                Agente #8 Regulatory Updates · Vigilancia Paraguay
              </p>
              <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                Fuentes Oficiales y Radar Normativo Prioritario
              </h2>
            </div>

            {updatesData && (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300/60 text-amber-900 dark:text-amber-100 leading-relaxed">
                  <strong>Estado del monitoreo automático: </strong>
                  {updatesData.externalLimitationNote}
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-[var(--text)]">
                    Lista prioritaria de verificación paraguaya
                  </div>
                  {updatesData.curatedWatchlist.map((item) => (
                    <div
                      key={item.norma}
                      className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--text)]">{item.norma}</span>
                        <span className="font-mono-tech text-[11px] lex-gold-text">
                          {item.fuero}
                        </span>
                      </div>
                      <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        {item.estado}
                      </div>
                      <p className="text-[var(--text-2)] leading-relaxed">{item.detalle}</p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                  <div className="font-semibold text-[var(--text)]">
                    Portales oficiales de contraste directo
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {updatesData.officialSources.map((src) => (
                      <a
                        key={src.name}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] transition flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-[var(--text)]">{src.name}</div>
                          <div className="text-[11px] text-[var(--text-3)] mt-0.5">{src.scope}</div>
                        </div>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--text-3)]" />
                      </a>
                    ))}
                  </div>
                </div>

                {updatesData.importedSources && updatesData.importedSources.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                    <div className="font-semibold text-[var(--text)]">
                      Fuentes Oficiales Importadas al Corpus ({updatesData.importedSources.length})
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {updatesData.importedSources.map((imp) => (
                        <div
                          key={imp.id}
                          className="p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[11px]"
                        >
                          <div className="font-semibold text-[var(--text)]">{imp.summary}</div>
                          <div className="font-mono-tech text-[10px] text-[var(--text-3)] truncate">
                            {imp.sourceName} · SHA-256: {imp.sha256.slice(0, 16)}...
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {currentUser && (
                  <form
                    onSubmit={handleImportNormative}
                    className="space-y-2 pt-3 border-t border-[var(--border)]"
                  >
                    <div className="font-semibold text-[var(--text)]">
                      Registrar norma oficial verificada (BACN / Gaceta / CSJ)
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2">
                      <input
                        required
                        value={normImportForm.ley}
                        onChange={(e) => setNormImportForm({ ...normImportForm, ley: e.target.value })}
                        placeholder="Ley / Acordada (ej: Ley 7593/2025) *"
                        className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                      />
                      <input
                        value={normImportForm.numero}
                        onChange={(e) => setNormImportForm({ ...normImportForm, numero: e.target.value })}
                        placeholder="Artículo o sección (ej: Art. 14)"
                        className="h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                      />
                    </div>
                    <input
                      value={normImportForm.url}
                      onChange={(e) => setNormImportForm({ ...normImportForm, url: e.target.value })}
                      placeholder="URL oficial (bacn.gov.py / gacetaoficial.gov.py / csj.gov.py)"
                      className="w-full h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                    />
                    <textarea
                      required
                      rows={2}
                      value={normImportForm.contenido}
                      onChange={(e) =>
                        setNormImportForm({ ...normImportForm, contenido: e.target.value })
                      }
                      placeholder="Texto normativo oficial o síntesis verificada *"
                      className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text)] outline-none"
                    />
                    <button
                      type="submit"
                      disabled={normImporting}
                      className="h-9 px-4 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {normImporting ? 'Importando...' : 'Importar al RAG normativo'}
                    </button>
                    {normImportNotice && (
                      <p className="text-[11px] text-[var(--text-2)]">{normImportNotice}</p>
                    )}
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
