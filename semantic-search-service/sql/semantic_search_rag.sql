CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS semantic_search_rag (
  id          uuid PRIMARY KEY,
  document_id text NOT NULL,
  content     text NOT NULL,
  embedding   vector(1536) NOT NULL, -- text-embedding-3-small
  metadata    jsonb NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS semantic_search_rag_document_id_idx ON semantic_search_rag (document_id);
CREATE INDEX IF NOT EXISTS semantic_search_rag_embedding_idx
  ON semantic_search_rag USING hnsw (embedding vector_cosine_ops);
