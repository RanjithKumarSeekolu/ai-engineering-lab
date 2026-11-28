import { Router } from "express";
import { syncDocuments } from "../services/document.service";

const router = Router();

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