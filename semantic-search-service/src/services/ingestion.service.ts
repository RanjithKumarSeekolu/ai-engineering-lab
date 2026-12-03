
import { createHash, randomUUID } from "node:crypto";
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
      `INSERT INTO document_chunks
        (id, document_id, content, embedding, metadata)
       SELECT $1, $2, $3, $4::vector, $5::jsonb
       WHERE NOT EXISTS (
         SELECT 1
         FROM document_chunks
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
    "SELECT 1 FROM document_chunks WHERE document_id = $1 AND metadata->>'hash' = $2 LIMIT 1",
    [documentId, hash]
  );
  return (rowCount ?? 0) > 0;
}

export async function replaceChunks(
  documentId: string,
  chunks: string[],
  metadata: ChunkMetadata = {}
): Promise<void> {
  await pool.query("DELETE FROM document_chunks WHERE document_id = $1", [documentId]);
  await saveChunks(documentId, chunks, metadata);
}

// Replaces one document's chunks in a single transaction, so a search never sees
// half-indexed text. Skips documents whose content hasn't changed, which saves
// embedding calls. Returns the number of chunks saved (0 when unchanged).
export async function replaceDocument(
  tenantId: string,
  title: string,
  text: string,
  source: string
) {
  const hash = createHash("sha256").update(text).digest("hex");
  const existing = await pool.query(
    `SELECT 1 FROM document_chunks
     WHERE tenant_id = $1 AND metadata->>'title' = $2 AND metadata->>'hash' = $3 LIMIT 1`,
    [tenantId, title, hash]
  );
  if (existing.rowCount) return 0;

  const chunks = chunkMarkdown(text, title);
  const vectors = await embed(chunks); // before the transaction: API calls are slow
  const documentId = randomUUID();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `DELETE FROM document_chunks WHERE tenant_id = $1 AND metadata->>'title' = $2`,
      [tenantId, title]
    );
    for (let i = 0; i < chunks.length; i++) {
      await client.query(
        `INSERT INTO document_chunks (id, document_id, content, embedding, metadata, tenant_id)
         VALUES ($1, $2, $3, $4::vector, $5, $6)`,
        [
          randomUUID(),
          documentId,
          chunks[i],
          JSON.stringify(vectors[i]),
          { title, source, hash },
          tenantId,
        ]
      );
    }
    await client.query("COMMIT");
    return chunks.length;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
