-- 003_pgvector_optional.down.sql
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'document_chunks' AND column_name = 'embedding_vec'
  ) THEN
    ALTER TABLE document_chunks DROP COLUMN embedding_vec;
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'normative_articles' AND column_name = 'embedding_vec'
  ) THEN
    ALTER TABLE normative_articles DROP COLUMN embedding_vec;
  END IF;
END $$;
