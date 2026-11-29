import {
  loadDocuments,
  hashContent,
  normalizeText,
  type Document,
} from "../utils/document.util.js";
import { chunkMarkdown } from "./chunking.service.js";
import { isUnchanged, replaceChunks } from "./ingestion.service.js";

// Hash -> skip if unchanged -> chunk -> embed -> replace in pgvector.
export async function ingestDocument(document: Document) {
  const hash = hashContent(document.content);

  if (await isUnchanged(document.id, hash)) {
    console.log(`${document.id}: unchanged, skipped`);
    return { documentId: document.id, status: "unchanged" as const, chunks: 0 };
  }

  const chunks = chunkMarkdown(document.content, document.title);
  await replaceChunks(document.id, chunks, { hash, title: document.title });

  console.log(`${document.id}: ${chunks.length} chunks`);
  return { documentId: document.id, status: "stored" as const, chunks: chunks.length };
}

export async function uploadDocument(name: string, text: string) {
  return ingestDocument({
    id: `upload/${name}`,
    title: name.replace(/\.[^.]+$/, ""),
    content: normalizeText(text),
  });
}

export async function syncDocuments() {
  const documents = await loadDocuments();

  let totalChunks = 0;
  for (const document of documents) {
    totalChunks += (await ingestDocument(document)).chunks;
  }

  return {
    filesFound: documents.length,
    chunksCreated: totalChunks,
  };
}
