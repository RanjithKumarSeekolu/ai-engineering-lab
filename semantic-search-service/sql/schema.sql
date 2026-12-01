CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS document_chunks (
    id UUID PRIMARY KEY,
    document_id TEXT NOT NULL,
    content TEXT NOT NULL,
    embedding VECTOR(1536),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document ids are file paths (e.g. 01-gym.md), not UUIDs. No-op if already TEXT.
ALTER TABLE document_chunks ALTER COLUMN document_id TYPE TEXT;
