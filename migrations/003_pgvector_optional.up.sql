-- 003_pgvector_optional.up.sql
-- Habilita extensión pgvector si está instalada en el servidor PostgreSQL; caso contrario degrada de forma segura a embedding_json + búsqueda híbrida léxica/coseno.

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'vector') THEN
    CREATE EXTENSION IF NOT EXISTS vector;
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'document_chunks' AND column_name = 'embedding_vec'
    ) THEN
      ALTER TABLE document_chunks ADD COLUMN embedding_vec vector(768);
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_name = 'normative_articles' AND column_name = 'embedding_vec'
    ) THEN
      ALTER TABLE normative_articles ADD COLUMN embedding_vec vector(768);
    END IF;
  ELSE
    RAISE NOTICE 'Extensión pgvector no disponible en este servidor PostgreSQL; LexIAParaguay usará embedding_json + similitud coseno local.';
  END IF;
END $$;
