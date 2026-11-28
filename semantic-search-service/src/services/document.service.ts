import { loadDocuments, hashContent } from "../utils/document.util.js";
import { chunkMarkdown } from "./chunking.service.js";
import { isUnchanged, replaceChunks } from "./ingestion.service.js";

export async function syncDocuments() {
  const documents = await loadDocuments();

  let totalChunks = 0;

  for (const document of documents) {
    const hash = hashContent(document.content);

    if (await isUnchanged(document.id, hash)) {
      console.log(`${document.id}: unchanged, skipped`);
      continue;
    }

    const chunks = chunkMarkdown(document.content, document.title);
    await replaceChunks(document.id, chunks, { hash, title: document.title });

    console.log(`${document.id}: ${chunks.length} chunks`);

    totalChunks += chunks.length;
  }

  return {
    filesFound: documents.length,
    chunksCreated: totalChunks,
  };
}
