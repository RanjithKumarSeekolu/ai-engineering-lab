import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

const docsDirectory = path.resolve("docs");

export interface Document {
  id: string;
  title: string;
  content: string;
}

export async function loadDocuments(): Promise<Document[]> {
  const files = await findMarkdownFiles(docsDirectory);

  return Promise.all(
    files.map(async (filePath) => ({
      id: path.relative(docsDirectory, filePath).split(path.sep).join("/"),
      title: path.basename(filePath, path.extname(filePath)),
      content: normalizeText(await fs.readFile(filePath, "utf8")),
    }))
  );
}

async function findMarkdownFiles(
  directory: string
): Promise<string[]> {
  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  const results = await Promise.all(
    entries.map(async (entry) => {
      const filePath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        return findMarkdownFiles(filePath);
      }

      return entry.isFile() && /\.md$/i.test(entry.name)
        ? [filePath]
        : [];
    })
  );

  return results.flat();
}
export function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

// Strip BOM, unify line endings, drop trailing spaces and runs of blank lines.
export function normalizeText(text: string): string {
  return text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
