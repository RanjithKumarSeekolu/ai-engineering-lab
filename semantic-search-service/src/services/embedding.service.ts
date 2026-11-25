
import OpenAI from "openai";

const client = new OpenAI();

export async function embed(
  texts: string[]
): Promise<number[][]> {
  const model = process.env.EMBEDDING_MODEL;

  if (!model) {
    throw new Error("EMBEDDING_MODEL is not configured");
  }

  const res = await client.embeddings.create({
    model,
    input: texts,
  });

  return res.data.map((d) => d.embedding);
}