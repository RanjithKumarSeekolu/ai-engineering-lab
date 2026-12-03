import express from "express";
import { z } from "zod";
import { answerQuestion } from "../rag/answer";

const router = express.Router();

const askBody = z.object({
  question: z.string().trim().min(1).max(1000),
  tenantId: z.string().trim().min(1).max(100),
  limit: z.number().int().min(1).max(20).default(5),
  history: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) }))
    .max(20)
    .default([]),
});

router.post("/", async (req, res) => {
  const parsed = askBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: z.flattenError(parsed.error) });
  }

  try {
    const results = await answerQuestion(parsed.data);
    return res.status(200).json({ results });
  } catch (err) {
    console.error("Search failed:", err);
    return res.status(502).json({ error: "Couldn't answer right now. Please try again." });
  }
});

export default router;
