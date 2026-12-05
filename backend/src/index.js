import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import api from "./routes/api.js";
import { pool } from "./db/pool.js";

dotenv.config();

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || "0.0.0.0";
const CORS_ORIGIN = process.env.CORS_ORIGIN || "*";

const app = express();
app.use(
  cors({
    origin: CORS_ORIGIN === "*" ? true : CORS_ORIGIN.split(",").map((s) => s.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.use("/api", api);

app.get("/", (_req, res) => {
  res.json({
    service: "alipoor-api",
    health: "/api/health",
    catalog: "/api/catalog",
    hint: "UI is Next.js on port 3000 (share that URL on LAN)",
  });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || "Server error" });
});

async function start() {
  try {
    await pool.query("SELECT 1");
    console.log("Connected to PostgreSQL");
  } catch (err) {
    console.error("PostgreSQL connection failed:", err.message);
    console.error("Start Postgres: npm run db:embedded (then seed)");
  }
  app.listen(PORT, HOST, () => {
    console.log(`Alipoor API → http://${HOST}:${PORT}/api/health`);
    console.log(`CORS → ${CORS_ORIGIN}`);
  });
}

start();
