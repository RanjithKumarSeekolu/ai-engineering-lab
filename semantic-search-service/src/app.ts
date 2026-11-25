import express from "express";
import askRouter from "./routes/search.routes";

export const app = express();
app.use(express.json());
app.use("/ask", askRouter);