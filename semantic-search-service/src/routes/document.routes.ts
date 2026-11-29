import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { z } from "zod";
import { syncDocuments, uploadDocument } from "../services/document.service";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 1024 * 1024 } });

const textBody = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1),
});

// Either multipart field "file" (.md/.txt) or JSON { title, content }.
router.post("/", upload.single("file"), async (req, res) => {
  let name: string;
  let text: string;

  if (req.file) {
    name = path.basename(req.file.originalname);
    if (!/\.(md|txt)$/i.test(name)) {
      return res.status(400).json({ error: "Only .md and .txt files are supported" });
    }
    text = req.file.buffer.toString("utf8");
  } else {
    const parsed = textBody.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: z.flattenError(parsed.error) });
    }
    name = `${path.basename(parsed.data.title)}.md`;
    text = parsed.data.content;
  }

  try {
    return res.status(200).json(await uploadDocument(name, text));
  } catch (error) {
    console.error("Document upload failed:", error);
    return res.status(500).json({ error: "Failed to store document" });
  }
});

router.post("/sync", async (_req, res) => {
  try {
    const result = await syncDocuments();

    return res.status(200).json({
      message: "Documents synced successfully",
      ...result,
    });
  } catch (error) {
    console.error("Document sync failed:", error);

    return res.status(500).json({
      error: "Failed to sync documents",
    });
  }
});

export default router;