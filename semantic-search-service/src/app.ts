import express from "express";
import askRouter from "./routes/ask.routes";
import documentRouter from "./routes/document.routes"

export const app = express();
app.use(express.json());
app.use("/api/ask", askRouter);
app.use("/api/document", documentRouter);