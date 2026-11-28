import { embed } from "./embedding.service";
import pool from "../db/pool";

type SearchResult = {
  id: string;
  document_id: string;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
};

export async function search(
  query: string,
  limit: number = 5
): Promise<SearchResult[]> {
  const [queryVector] = await embed([query]);

  if (!queryVector) {
    return [];
  }

  const { rows } = await pool.query<SearchResult>(
    `SELECT
       id,
       document_id,
       content,
       metadata,
       1 - (embedding <=> $1::vector) AS similarity
     FROM semantic_search_rag
     ORDER BY embedding <=> $1::vector
     LIMIT $2`,
    [JSON.stringify(queryVector), limit]
  );

  return rows;
}
