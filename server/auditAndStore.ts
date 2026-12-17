import crypto from 'crypto';
import {
  db,
  getPersistenceBackendMode,
  type DbAuditTrailEntry,
  type DbBreachIncident,
  type DbHumanReviewItem,
} from './db';

export type AuditTrailEntry = DbAuditTrailEntry;
export type HumanReviewItem = DbHumanReviewItem;
export type BreachIncidentRecord = DbBreachIncident;

function normalizeTenantScope(tenantId: string): string {
  const clean = String(tenantId || '').trim();
  if (!clean) {
    throw new Error('TENANT_SCOPE_REQUIRED: Se requiere tenantId autenticado.');
  }
  return clean;
}

export async function recordAuditEvent(
  tenantId: string,
  entry: Omit<AuditTrailEntry, 'id' | 'timestamp' | 'workspaceId'>
): Promise<AuditTrailEntry> {
  const scope = normalizeTenantScope(tenantId);
  const fullEntry: AuditTrailEntry = {
    id: `aud-${crypto.randomUUID()}`,
    timestamp: new Date().toISOString(),
    workspaceId: scope,
    ...entry,
  };
  await db.insertAuditTrail(fullEntry);
  return fullEntry;
}

export async function getAuditTrail(
  tenantId: string,
  filters?: { category?: string; materia?: string; limit?: number }
): Promise<AuditTrailEntry[]> {
  const scope = normalizeTenantScope(tenantId);
  return db.queryAuditTrail(scope, filters);
}

export async function createHumanReviewItem(
  tenantId: string,
  params: Omit<HumanReviewItem, 'id' | 'createdAt' | 'updatedAt' | 'workspaceId' | 'status'>
): Promise<HumanReviewItem> {
  const scope = normalizeTenantScope(tenantId);
  const now = new Date().toISOString();
  const item: HumanReviewItem = {
    id: `rev-${crypto.randomUUID()}`,
    createdAt: now,
    updatedAt: now,
    workspaceId: scope,
    status: 'pending_review',
    ...params,
  };
  await db.insertHumanReview(item);

  await recordAuditEvent(scope, {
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

export async function listHumanReviews(tenantId: string): Promise<HumanReviewItem[]> {
  const scope = normalizeTenantScope(tenantId);
  return db.listHumanReviews(scope);
}

export async function getHumanReviewById(
  tenantId: string,
  id: string
): Promise<HumanReviewItem | null> {
  const scope = normalizeTenantScope(tenantId);
  return db.getHumanReviewById(scope, id);
}

export async function submitHumanReviewDecision(
  tenantId: string,
  id: string,
  decision: {
    status: 'approved' | 'changes_requested' | 'rejected';
    reviewerUserId?: string;
    reviewerName: string;
    reviewerMatricula?: string;
    decisionNotes?: string;
  }
): Promise<HumanReviewItem | null> {
  const scope = normalizeTenantScope(tenantId);
  const updated = await db.updateHumanReviewDecision(scope, id, {
    status: decision.status,
    reviewerUserId: decision.reviewerUserId,
    reviewerName: decision.reviewerName.trim(),
    reviewerMatricula: decision.reviewerMatricula?.trim() || undefined,
    decisionNotes: decision.decisionNotes?.trim() || undefined,
  });

  if (!updated) return null;

  await recordAuditEvent(scope, {
    actor: updated.reviewerMatricula
      ? `${updated.reviewerName} (Mat. ${updated.reviewerMatricula})`
      : updated.reviewerName || decision.reviewerName,
    action: `Decisión humana: ${decision.status} en "${updated.title}"`,
    category: 'revision_humana',
    materia: updated.materia,
    agentsInvoked: ['#157 Human Review Gate', '#158 Legal Audit Trail'],
    expedienteRef: updated.expedienteRef,
    sourcesUsed: [],
    verificationStatus:
      decision.status === 'approved' ? 'aprobado_humano' : 'rechazado_humano',
    summary: updated.decisionNotes || `Estado actualizado a ${decision.status}.`,
  });

  return updated;
}

export async function addBreachIncident(
  tenantId: string,
  params: Omit<BreachIncidentRecord, 'id' | 'reportedAt' | 'workspaceId' | 'status'>
): Promise<BreachIncidentRecord> {
  const scope = normalizeTenantScope(tenantId);
  const record: BreachIncidentRecord = {
    id: `inc-${crypto.randomUUID()}`,
    reportedAt: new Date().toISOString(),
    workspaceId: scope,
    status: 'registrado',
    ...params,
  };
  await db.insertBreachIncident(record);

  await recordAuditEvent(scope, {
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

export async function getPrivacyOverview(tenantId: string) {
  const scope = normalizeTenantScope(tenantId);
  const backendMode = getPersistenceBackendMode();
  const incidents = await db.listBreachIncidents(scope);

  const storageText =
    backendMode === 'postgresql'
      ? 'PostgreSQL multi-tenant aislado por tenant_id + RLS + almacenamiento privado en servidor'
      : 'Almacenamiento temporal en memoria de desarrollo (sin PostgreSQL configurado)';

  return {
    workspaceId: scope,
    isolationMode: `tenant_id_server_enforced (${backendMode})`,
    dataCategoriesProcessed: [
      {
        category: 'Datos identificatorios de clientes, causas y usuarios',
        purpose: 'Gestión CRM, redacción de escritos y patrocinio letrado',
        storageLocation: storageText,
        retentionControl:
          'Aislamiento estricto por sesión autenticada, borrado selectivo y respaldo cifrable vía pg_dump',
      },
      {
        category: 'Documentos judiciales, PDFs y fragmentos RAG privados',
        purpose: 'Extracción PDF, OCR local Tesseract, análisis de riesgos y Q&A aislado',
        storageLocation: 'Directorio privado fuera de public/ y tabla document_chunks aislada por tenant_id',
        retentionControl: 'Eliminación física en disco + borrado en cascada por documento y estudio',
      },
      {
        category: 'Consultas procesadas por el motor de IA',
        purpose: 'Asistencia jurídica en tiempo real bajo instrucciones del profesional',
        storageLocation:
          process.env.AI_DISABLE_EXTERNAL === 'true' || process.env.AI_PROVIDER === 'ollama'
            ? 'Inferencia local en Ollama (sin envío a nubes externas) y registro sin PII'
            : 'Proveedor IA configurado en servidor; registro de métricas técnicas sin prompts',
        retentionControl: 'Sin almacenamiento de prompts en bitácora ni uso de datos para entrenamiento',
      },
    ],
    normativeFrameworkPy: {
      constitutionalBase: 'Art. 135 Constitución Nacional (Hábeas Data) y deber de secreto profesional',
      law7593Note:
        'Ley N° 7593/2025 de Protección de Datos Personales en la República del Paraguay: verificar fecha oficial de entrada en vigor, autoridad de control y reglamentación en BACN (bacn.gov.py) y Gaceta Oficial antes de emitir dictámenes sancionatorios definitivos.',
    },
    incidents,
  };
}

export async function generatePrivacyPolicyDraft(organizationName: string, tenantId: string): Promise<string> {
  const safeOrg = organizationName.trim() || '[COMPLETAR: Denominación del Estudio Jurídico / Empresa]';
  const overview = await getPrivacyOverview(tenantId);
  return `AVISO DE PRIVACIDAD Y TRATAMIENTO DE DATOS PERSONALES (BORRADOR ASISTIDO)

Responsable del Tratamiento: ${safeOrg}
Jurisdicción aplicable: República del Paraguay (Art. 135 Constitución Nacional; Ley N° 1682/01 y modificatorias; consideración referencial de la Ley N° 7593/2025 sujeta a verificación oficial de vigencia y reglamentación en BACN / Gaceta Oficial).
Espacio Organizacional (Tenant ID): ${overview.workspaceId}

1. FINALIDAD DEL TRATAMIENTO
Los datos personales, documentos contractuales y piezas procesales incorporados en LexIAParaguay son tratados exclusivamente para la prestación de servicios jurídicos, análisis documental asistido, redacción de escritos y seguimiento de expedientes.

2. SEPARACIÓN Y AISLAMIENTO MULTI-TENANT
Los documentos, expedientes y fragmentos indexados permanecen aislados bajo el identificador de organización "${overview.workspaceId}", verificados mediante sesión autenticada en servidor y políticas de separación de datos.

3. PROCESAMIENTO MEDIANTE INTELIGENCIA ARTIFICIAL
Las consultas procesadas utilizan el proveedor configurado en servidor (${process.env.AI_PROVIDER || 'auto'}) bajo control de confidencialidad y están sujetas a revisión humana obligatoria (#157) antes de su presentación judicial o suscripción contractual.

4. DERECHOS DEL TITULAR
El titular podrá solicitar acceso, rectificación, actualización o supresión de sus datos conforme al Art. 135 de la Constitución Nacional y la legislación paraguaya vigente ante [COMPLETAR: Correo de contacto de privacidad / Delegado].

5. VERIFICACIÓN PROFESIONAL OBLIGATORIA
Este documento constituye un borrador técnico y debe ser revisado y aprobado por un profesional habilitado antes de su publicación externa.`;
}
