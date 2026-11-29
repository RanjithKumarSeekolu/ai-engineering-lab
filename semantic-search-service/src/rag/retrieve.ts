//unused for now as we have written in ask.service.ts

import pool from "../db/pool";
import { embed } from "../services/embedding.service";

export type RetrievedChunk = {
  id: string;
  document_id: string;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
};

// Below this, a chunk is probably not about the question. Tune it on your own data.
const MIN_SIMILARITY = 0.3;

export async function retrieve(question: string, limit = 5): Promise<RetrievedChunk[]> {
  const [vector] = await embed([question]);

  const { rows } = await pool.query<RetrievedChunk>(
    `SELECT
       id,
       document_id,
       metadata->>'title' AS title,
       content,
       metadata,
       1 - (embedding <=> $1::vector) AS similarity
     FROM semantic_search_rag
     ORDER BY embedding <=> $1::vector
     LIMIT $2`,
    [JSON.stringify(vector), limit]
  );
  
  return rows
    .map((row) => ({ ...row, similarity: Number(row.similarity) }))
    .filter((chunk) => chunk.similarity >= MIN_SIMILARITY);
}