import fs from 'node:fs';

const file = fs.readFileSync("../../docs/01-gym.md", "utf-8");

function splitText(text:string, chunkSize:number, chunkOverlap:number) {
  const separators = ["\n\n", "\n", ". ", " ", ""];

  function splitRecursive(text:string, separatorIndex:number): string[] {
    // Base case: text already fits
    if (text.length <= chunkSize) {
      return [text];
    }

    // No separators left: split by characters
    if (separatorIndex >= separators.length) {
      return text.match(new RegExp(`[\\s\\S]{1,${chunkSize}}`, "g")) || [];
    }

    const separator = separators[separatorIndex];

    // Split using the current separator
    const parts = separator
      ? text.split(separator)
      : [...text];

    // If splitting did not help, try a smaller boundary
    if (parts.length <= 1) {
      return splitRecursive(text, separatorIndex + 1);
    }

    // Recursively split oversized pieces
    const smallerParts = [];

    for (const part of parts) {
      if (part.length > chunkSize) {
        smallerParts.push(
          ...splitRecursive(part, separatorIndex + 1)
        );
      } else {
        smallerParts.push(part);
      }
    }

    return mergeParts(smallerParts, separator, chunkSize, chunkOverlap);
  }

  function mergeParts(parts: string[], separator: string, chunkSize: number, chunkOverlap: number) {
    const chunks = [];
    let current = "";

    for (const part of parts) {
      const candidate = current
        ? current + separator + part
        : part;

      if (candidate.length <= chunkSize) {
        current = candidate;
      } else {
        if (current) chunks.push(current);

        // Keep a suffix from the previous chunk
        const overlap = current.slice(-chunkOverlap);
        current = overlap ? overlap + separator + part : part;

        // Avoid exceeding chunkSize because of overlap
        if (current.length > chunkSize) {
          current = part;
        }
      }
    }

    if (current) chunks.push(current);

    return chunks;
  }

  return splitRecursive(text, 0);
}


// Splits Markdown by its headings, then by size, and starts every chunk with where it
// came from ("leave-policy.md > Sick leave"). A chunk that says "up to 8 days a year"
// is much easier to find, and to trust, when it also says what it is about.
export function chunkMarkdown(text: string, title: string, maxChars = 2000) {
  const sections: { heading: string; body: string }[] = [];
  let heading = "";
  let body: string[] = [];

  for (const line of text.split("\n")) {
    const match = line.match(/^#{1,3}\s+(.*)/);
    if (match) {
      if (body.join("").trim()) sections.push({ heading, body: body.join("\n") });
      heading = match[1].trim();
      body = [];
    } else {
      body.push(line);
    }
  }
  if (body.join("").trim()) sections.push({ heading, body: body.join("\n") });

  return sections.flatMap(({ heading, body }) => {
    const label = heading ? `${title} > ${heading}` : title;
    return chunkText(body, maxChars).map((chunk) => `${label}\n\n${chunk}`);
  });
}

export function chunkText(text: string, maxChars = 2000, overlapChars = 200) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if (current && (current + "\n\n" + paragraph).length > maxChars) {
      chunks.push(current);
      current = current.slice(-overlapChars); // carry some context forward
    }
    current = current ? current + "\n\n" + paragraph : paragraph;
  }
  if (current) chunks.push(current);
  return chunks; // a single paragraph longer than maxChars still needs splitting: your turn
}

const chunks = chunkMarkdown(file, "Gym Guide: Building Strength the Simple Way", 10);
console.log("chunks = = =",chunks);