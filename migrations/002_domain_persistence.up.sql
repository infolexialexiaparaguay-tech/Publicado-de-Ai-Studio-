-- 002_domain_persistence.up.sql
-- Persistencia jurídica multi-tenant aislada por tenant_id, OCR, RAG híbrido, auditoría e hitos normativos.

CREATE TABLE IF NOT EXISTS workspace_records (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  record_key TEXT NOT NULL,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, record_key)
);
CREATE INDEX IF NOT EXISTS idx_workspace_records_tenant ON workspace_records(tenant_id, record_key);

CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  expediente_code TEXT NOT NULL,
  caratula TEXT NOT NULL,
  juzgado TEXT NOT NULL DEFAULT '',
  fuero TEXT NOT NULL DEFAULT 'Civil',
  estado TEXT NOT NULL DEFAULT 'En trámite',
  notas_memoria TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cases_tenant ON cases(tenant_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS clients (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'Persona Física',
  documento TEXT NOT NULL DEFAULT '',
  contacto TEXT NOT NULL DEFAULT '',
  area TEXT NOT NULL DEFAULT 'Civil',
  estado TEXT NOT NULL DEFAULT 'Activo',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clients_tenant ON clients(tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  expediente_ref TEXT NOT NULL DEFAULT '',
  titulo TEXT NOT NULL,
  vencimiento TEXT NOT NULL DEFAULT '',
  completada BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_tasks_tenant ON tasks(tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS private_documents (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  doc_name TEXT NOT NULL,
  doc_type TEXT NOT NULL,
  expediente_ref TEXT NOT NULL DEFAULT 'Sin vincular',
  mime_type TEXT NOT NULL DEFAULT 'text/plain',
  byte_size INTEGER NOT NULL DEFAULT 0,
  storage_key TEXT,
  sha256 TEXT,
  summary TEXT,
  ocr_method TEXT NOT NULL DEFAULT 'plain_text',
  ocr_confidence DOUBLE PRECISION,
  page_count INTEGER NOT NULL DEFAULT 1,
  chunk_count INTEGER NOT NULL DEFAULT 0,
  char_count INTEGER NOT NULL DEFAULT 0,
  indexed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_private_documents_tenant ON private_documents(tenant_id, indexed_at DESC);

CREATE TABLE IF NOT EXISTS document_pages (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES private_documents(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  extraction_method TEXT NOT NULL,
  confidence DOUBLE PRECISION,
  text_content TEXT NOT NULL,
  UNIQUE (document_id, page_number)
);
CREATE INDEX IF NOT EXISTS idx_document_pages_doc ON document_pages(tenant_id, document_id, page_number);

CREATE TABLE IF NOT EXISTS document_chunks (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES private_documents(id) ON DELETE CASCADE,
  doc_name TEXT NOT NULL,
  doc_type TEXT NOT NULL,
  expediente_ref TEXT NOT NULL DEFAULT 'Sin vincular',
  page_estimate INTEGER NOT NULL DEFAULT 1,
  chunk_index INTEGER NOT NULL,
  text_content TEXT NOT NULL,
  sha256 TEXT,
  embedding_json JSONB,
  indexed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_document_chunks_tenant_doc ON document_chunks(tenant_id, document_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_tenant_exp ON document_chunks(tenant_id, expediente_ref);

CREATE TABLE IF NOT EXISTS ingestion_jobs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  document_id TEXT,
  file_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('recibido', 'en_cola', 'procesando', 'completado', 'fallido')),
  ocr_method TEXT,
  pages_processed INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_tenant ON ingestion_jobs(tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_trail (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  category TEXT NOT NULL,
  materia TEXT NOT NULL,
  agents_invoked JSONB NOT NULL DEFAULT '[]'::jsonb,
  expediente_ref TEXT,
  sources_used JSONB NOT NULL DEFAULT '[]'::jsonb,
  verification_status TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_trail_tenant_created ON audit_trail(tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS human_reviews (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  doc_type TEXT NOT NULL,
  materia TEXT NOT NULL,
  expediente_ref TEXT,
  source_agent TEXT NOT NULL,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('medio', 'alto')),
  content_preview TEXT NOT NULL,
  validation_warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('pending_review', 'approved', 'changes_requested', 'rejected')),
  reviewer_user_id TEXT,
  reviewer_name TEXT,
  reviewer_matricula TEXT,
  decision_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_human_reviews_tenant ON human_reviews(tenant_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS breach_incidents (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('baja', 'media', 'alta', 'critica')),
  affected_scope TEXT NOT NULL,
  containment_actions TEXT NOT NULL,
  requires_authority_assessment BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'registrado',
  reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_breach_incidents_tenant ON breach_incidents(tenant_id, reported_at DESC);

CREATE TABLE IF NOT EXISTS ai_executions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE SET NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  duration_ms INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ok', 'error')),
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_executions_created ON ai_executions(created_at DESC);

CREATE TABLE IF NOT EXISTS normative_sources (
  id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  url TEXT NOT NULL,
  jurisdiction TEXT NOT NULL DEFAULT 'República del Paraguay',
  doc_type TEXT NOT NULL,
  published_at TEXT,
  consulted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  version TEXT NOT NULL DEFAULT '1.0',
  sha256 TEXT,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('incorporada_curada', 'importada_oficial', 'pendiente_verificacion')),
  summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS normative_articles (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES normative_sources(id) ON DELETE CASCADE,
  ley TEXT NOT NULL,
  numero TEXT NOT NULL,
  titulo TEXT NOT NULL,
  estado TEXT NOT NULL,
  contenido TEXT NOT NULL,
  url TEXT NOT NULL,
  embedding_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_normative_articles_source ON normative_articles(source_id);

-- Políticas PostgreSQL Row-Level Security (RLS) como segunda barrera adicional al WHERE tenant_id = $1
ALTER TABLE workspace_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingestion_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_trail ENABLE ROW LEVEL SECURITY;
ALTER TABLE human_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE breach_incidents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_isolation_workspace_records ON workspace_records;
CREATE POLICY tenant_isolation_workspace_records ON workspace_records
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_cases ON cases;
CREATE POLICY tenant_isolation_cases ON cases
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_clients ON clients;
CREATE POLICY tenant_isolation_clients ON clients
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_tasks ON tasks;
CREATE POLICY tenant_isolation_tasks ON tasks
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_private_documents ON private_documents;
CREATE POLICY tenant_isolation_private_documents ON private_documents
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_document_pages ON document_pages;
CREATE POLICY tenant_isolation_document_pages ON document_pages
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_document_chunks ON document_chunks;
CREATE POLICY tenant_isolation_document_chunks ON document_chunks
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_ingestion_jobs ON ingestion_jobs;
CREATE POLICY tenant_isolation_ingestion_jobs ON ingestion_jobs
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_audit_trail ON audit_trail;
CREATE POLICY tenant_isolation_audit_trail ON audit_trail
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_human_reviews ON human_reviews;
CREATE POLICY tenant_isolation_human_reviews ON human_reviews
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));

DROP POLICY IF EXISTS tenant_isolation_breach_incidents ON breach_incidents;
CREATE POLICY tenant_isolation_breach_incidents ON breach_incidents
  USING (COALESCE(current_setting('app.current_tenant_id', true), '') IN ('', tenant_id));
