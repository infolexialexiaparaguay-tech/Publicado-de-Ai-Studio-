import type { Request } from 'express';

/**
 * Capa de Confidencialidad por Workspace (#155), Bitácora Auditable (#158),
 * Compuerta de Revisión Humana Obligatoria (#157) y Privacidad / Incidentes (#141/#142/#146).
 */

export interface AuditTrailEntry {
  id: string;
  timestamp: string;
  workspaceId: string;
  actor: string;
  action: string;
  category: 'consulta_ia' | 'ocr_documento' | 'analisis_contrato' | 'analisis_caso' | 'validacion' | 'revision_humana' | 'triage' | 'privacidad';
  materia: string;
  agentsInvoked: string[];
  expedienteRef?: string;
  sourcesUsed: string[];
  verificationStatus: 'verificado' | 'con_advertencias' | 'pendiente_revision' | 'aprobado_humano' | 'rechazado_humano';
  summary: string;
}

export interface HumanReviewItem {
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

export interface BreachIncidentRecord {
  id: string;
  reportedAt: string;
  workspaceId: string;
  title: string;
  severity: 'baja' | 'media' | 'alta' | 'critica';
  affectedScope: string;
  containmentActions: string;
  requiresAuthorityAssessment: boolean;
  status: 'registrado' | 'contenido' | 'cerrado';
}

interface WorkspaceGovernanceState {
  auditTrail: AuditTrailEntry[];
  humanReviews: HumanReviewItem[];
  incidents: BreachIncidentRecord[];
}

const workspaceStore = new Map<string, WorkspaceGovernanceState>();

export function sanitizeWorkspaceId(reqOrRaw: Request | string): string {
  const raw =
    typeof reqOrRaw === 'string'
      ? reqOrRaw
      : String(reqOrRaw.headers['x-lexia-workspace-id'] || 'default').trim();
  const clean = raw.replace(/[^a-zA-Z0-9._@-]/g, '').slice(0, 80);
  return clean.length >= 3 ? clean : 'default';
}

function getOrCreateWorkspaceState(workspaceId: string): WorkspaceGovernanceState {
  const existing = workspaceStore.get(workspaceId);
  if (existing) return existing;
  const fresh: WorkspaceGovernanceState = {
    auditTrail: [],
    humanReviews: [],
    incidents: [],
  };
  workspaceStore.set(workspaceId, fresh);
  return fresh;
}

export function recordAuditEvent(
  workspaceId: string,
  entry: Omit<AuditTrailEntry, 'id' | 'timestamp' | 'workspaceId'>
): AuditTrailEntry {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const fullEntry: AuditTrailEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    workspaceId: scope,
    ...entry,
  };
  state.auditTrail.unshift(fullEntry);
  if (state.auditTrail.length > 250) {
    state.auditTrail = state.auditTrail.slice(0, 250);
  }
  return fullEntry;
}

export function getAuditTrail(
  workspaceId: string,
  filters?: { category?: string; materia?: string; limit?: number }
): AuditTrailEntry[] {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  let items = state.auditTrail;
  if (filters?.category && filters.category !== 'todas') {
    items = items.filter((e) => e.category === filters.category);
  }
  if (filters?.materia && filters.materia !== 'Todas') {
    items = items.filter((e) => e.materia.toLowerCase() === filters.materia?.toLowerCase());
  }
  const limit = Math.min(200, Math.max(1, filters?.limit || 80));
  return items.slice(0, limit);
}

export function createHumanReviewItem(
  workspaceId: string,
  params: Omit<HumanReviewItem, 'id' | 'createdAt' | 'updatedAt' | 'workspaceId' | 'status'>
): HumanReviewItem {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const now = new Date().toISOString();
  const item: HumanReviewItem = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
    workspaceId: scope,
    status: 'pending_review',
    ...params,
  };
  state.humanReviews.unshift(item);
  if (state.humanReviews.length > 120) {
    state.humanReviews = state.humanReviews.slice(0, 120);
  }

  recordAuditEvent(scope, {
    actor: 'Sistema · Compuerta #157',
    action: `Solicitud de revisión humana creada (${item.docType})`,
    category: 'revision_humana',
    materia: item.materia,
    agentsInvoked: ['#157 Human Review Gate', item.sourceAgent],
    expedienteRef: item.expedienteRef,
    sourcesUsed: [],
    verificationStatus: 'pendiente_revision',
    summary: `Documento "${item.title}" retenido para aprobación profesional previa a uso final.`,
  });

  return item;
}

export function listHumanReviews(workspaceId: string): HumanReviewItem[] {
  const scope = sanitizeWorkspaceId(workspaceId);
  return getOrCreateWorkspaceState(scope).humanReviews;
}

export function getHumanReviewById(workspaceId: string, id: string): HumanReviewItem | null {
  const scope = sanitizeWorkspaceId(workspaceId);
  return getOrCreateWorkspaceState(scope).humanReviews.find((r) => r.id === id) || null;
}

export function submitHumanReviewDecision(
  workspaceId: string,
  id: string,
  decision: {
    status: 'approved' | 'changes_requested' | 'rejected';
    reviewerName: string;
    reviewerMatricula?: string;
    decisionNotes?: string;
  }
): HumanReviewItem | null {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const target = state.humanReviews.find((r) => r.id === id);
  if (!target) return null;

  target.status = decision.status;
  target.reviewerName = decision.reviewerName.trim();
  target.reviewerMatricula = decision.reviewerMatricula?.trim() || undefined;
  target.decisionNotes = decision.decisionNotes?.trim() || undefined;
  target.updatedAt = new Date().toISOString();

  recordAuditEvent(scope, {
    actor: target.reviewerMatricula
      ? `${target.reviewerName} (Mat. ${target.reviewerMatricula})`
      : target.reviewerName,
    action: `Decisión humana: ${decision.status} en "${target.title}"`,
    category: 'revision_humana',
    materia: target.materia,
    agentsInvoked: ['#157 Human Review Gate', '#158 Legal Audit Trail'],
    expedienteRef: target.expedienteRef,
    sourcesUsed: [],
    verificationStatus:
      decision.status === 'approved' ? 'aprobado_humano' : 'rechazado_humano',
    summary: target.decisionNotes || `Estado actualizado a ${decision.status}.`,
  });

  return target;
}

export function addBreachIncident(
  workspaceId: string,
  params: Omit<BreachIncidentRecord, 'id' | 'reportedAt' | 'workspaceId' | 'status'>
): BreachIncidentRecord {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const record: BreachIncidentRecord = {
    id: `inc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    reportedAt: new Date().toISOString(),
    workspaceId: scope,
    status: 'registrado',
    ...params,
  };
  state.incidents.unshift(record);

  recordAuditEvent(scope, {
    actor: 'Responsable de Privacidad / Estudio',
    action: `Incidente de seguridad registrado (${record.severity})`,
    category: 'privacidad',
    materia: 'Constitucional',
    agentsInvoked: ['#146 Data Breach Response', '#141 Data Privacy', '#158 Legal Audit Trail'],
    sourcesUsed: ['CN Art. 135', 'Ley 7593/2025 (verificar vigencia oficial)'],
    verificationStatus: 'con_advertencias',
    summary: `${record.title} · Alcance: ${record.affectedScope}`,
  });

  return record;
}

export function getPrivacyOverview(workspaceId: string) {
  const scope = sanitizeWorkspaceId(workspaceId);
  const state = getOrCreateWorkspaceState(scope);
  const hasSupabase = Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim() &&
      (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)?.trim()
  );

  return {
    workspaceId: scope,
    isolationMode: 'workspace_scoped_server_memory' + (hasSupabase ? '+supabase_proxy' : '+local_browser'),
    dataCategoriesProcessed: [
      {
        category: 'Datos identificatorios de clientes y partes',
        purpose: 'Gestión CRM, redacción de escritos y patrocinio letrado',
        storageLocation: hasSupabase ? 'Navegador (localStorage) + Supabase PostgREST' : 'Navegador (localStorage) + memoria de sesión servidor',
        retentionControl: 'Eliminación manual, respaldo JSON y aislamiento por x-lexia-workspace-id',
      },
      {
        category: 'Documentos judiciales, contratos y fragmentos RAG privados',
        purpose: 'OCR multimodal, análisis de riesgos y Q&A aislado por expediente',
        storageLocation: 'Índice privado en servidor aislado por workspaceId (sin cruce entre estudios)',
        retentionControl: 'Borrado selectivo por documento y ausencia de entrenamiento público sobre documentos privados',
      },
      {
        category: 'Consultas enviadas al modelo de IA (Gemini Interactions / GenerateContent)',
        purpose: 'Asistencia jurídica en tiempo real bajo instrucciones del profesional',
        storageLocation: 'Ejecución stateless (store: false en Interactions API); clave GEMINI_API_KEY aislada en servidor',
        retentionControl: 'Sin almacenamiento en historial del cliente cuando se activa Chat Temporal',
      },
    ],
    normativeFrameworkPy: {
      constitutionalBase: 'Art. 135 Constitución Nacional (Hábeas Data) y principios de privacidad documental',
      law7593Note:
        'Ley N° 7593/2025 de Protección de Datos Personales en la República del Paraguay: verificar fecha oficial de entrada en vigor, autoridad de control y reglamentación en BACN (bacn.gov.py) y Gaceta Oficial antes de emitir dictámenes sancionatorios definitivos.',
    },
    incidents: state.incidents,
  };
}

export function generatePrivacyPolicyDraft(organizationName: string, workspaceId: string): string {
  const safeOrg = organizationName.trim() || '[COMPLETAR: Denominación del Estudio Jurídico / Empresa]';
  const overview = getPrivacyOverview(workspaceId);
  return `AVISO DE PRIVACIDAD Y TRATAMIENTO DE DATOS PERSONALES (BORRADOR ASISTIDO)

Responsable del Tratamiento: ${safeOrg}
Jurisdicción aplicable: República del Paraguay (Art. 135 Constitución Nacional; Ley N° 1682/01 y modificatorias; consideración referencial de la Ley N° 7593/2025 sujeta a verificación oficial de vigencia y reglamentación en BACN / Gaceta Oficial).
Espacio de Trabajo Aislado: ${overview.workspaceId}

1. FINALIDAD DEL TRATAMIENTO
Los datos personales, documentos contractuales y piezas procesales incorporados en LexIAParaguay son tratados exclusivamente para la prestación de servicios jurídicos, análisis documental asistido, redacción de escritos y seguimiento de expedientes.

2. SEPARACIÓN Y AISLAMIENTO
Los documentos indexados para consulta inteligente permanecen aislados bajo el identificador de espacio de trabajo "${overview.workspaceId}", sin acceso cruzado entre distintos estudios u organizaciones.

3. PROCESAMIENTO MEDIANTE INTELIGENCIA ARTIFICIAL
Las consultas y extractos procesados vía backend utilizan llamadas sin retención de estado conversacional en el proveedor de IA (store: false) y están sujetos a revisión humana obligatoria (#157) antes de su presentación judicial o suscripción contractual.

4. DERECHOS DEL TITULAR
El titular podrá solicitar acceso, rectificación, actualización o supresión de sus datos conforme al Art. 135 de la Constitución Nacional y la legislación paraguaya vigente ante [COMPLETAR: Correo de contacto de privacidad / Delegado].

5. VERIFICACIÓN PROFESIONAL OBLIGATORIA
Este documento constituye un borrador técnico y debe ser revisado y aprobado por un profesional habilitado antes de su publicación externa.`;
}
