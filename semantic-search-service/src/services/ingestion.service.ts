
import { randomUUID } from "node:crypto";
import { embed } from "./embedding.service";
import { chunkMarkdown } from "./chunking.service";
import pool from "../db/pool"

type ChunkMetadata = Record<string, unknown>;

export async function saveChunks(
  documentId: string,
  chunks: string[],
  metadata: ChunkMetadata = {}
): Promise<void> {
  if (chunks.length === 0) return;

  const vectors = await embed(chunks);

  for (let i = 0; i < chunks.length; i++) {
    await pool.query(
      `INSERT INTO semantic_search_rag
        (id, document_id, content, embedding, metadata)
       SELECT $1, $2, $3, $4::vector, $5::jsonb
       WHERE NOT EXISTS (
         SELECT 1
         FROM semantic_search_rag
         WHERE document_id = $2
           AND content = $3
       )`,
      [
        randomUUID(),
        documentId,
        chunks[i],
        JSON.stringify(vectors[i]),
        JSON.stringify(metadata),
      ]
    );
  }
}

// Hash is stored in chunk metadata, so no schema change is needed.
export async function isUnchanged(documentId: string, hash: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    "SELECT 1 FROM semantic_search_rag WHERE document_id = $1 AND metadata->>'hash' = $2 LIMIT 1",
    [documentId, hash]
  );
  return (rowCount ?? 0) > 0;
}

export async function replaceChunks(
  documentId: string,
  chunks: string[],
  metadata: ChunkMetadata = {}
): Promise<void> {
  await pool.query("DELETE FROM semantic_search_rag WHERE document_id = $1", [documentId]);
  await saveChunks(documentId, chunks, metadata);
}
