-- 002_domain_persistence.down.sql
DROP TABLE IF EXISTS normative_articles;
DROP TABLE IF EXISTS normative_sources;
DROP TABLE IF EXISTS ai_executions;
DROP TABLE IF EXISTS breach_incidents;
DROP TABLE IF EXISTS human_reviews;
DROP TABLE IF EXISTS audit_trail;
DROP TABLE IF EXISTS ingestion_jobs;
DROP TABLE IF EXISTS document_chunks;
DROP TABLE IF EXISTS document_pages;
DROP TABLE IF EXISTS private_documents;
DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS clients;
DROP TABLE IF EXISTS cases;
DROP TABLE IF EXISTS workspace_records;
