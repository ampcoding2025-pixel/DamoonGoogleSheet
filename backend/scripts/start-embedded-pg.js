/**
 * Start a user-space PostgreSQL (no admin install) via embedded-postgres,
 * then create DB + apply schema. Keep this process running while using the API.
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import dotenv from "dotenv";
import EmbeddedPostgres from "embedded-postgres";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, "../.pgdata");
const schemaPath = path.resolve(__dirname, "../db/schema.sql");
const port = Number(process.env.EMBEDDED_PGPORT || 5433);
const password = process.env.PGPASSWORD || "postgres";
const dbName = process.env.PGDATABASE || "alipoor";

async function main() {
  fs.mkdirSync(dataDir, { recursive: true });

  const embedded = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password,
    port,
    persistent: true,
    autoRehydrateSymlinks: true,
    // UTF-8 required for Persian sheet data (defaults to WIN1252 on Windows)
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: (msg) => {
      const s = String(msg).trim();
      if (s) console.log(`[pg] ${s}`);
    },
  });

  const marker = path.join(dataDir, "PG_VERSION");
  if (!fs.existsSync(marker)) {
    console.log("Initializing embedded PostgreSQL cluster…");
    await embedded.initialise();
  }

  console.log(`Starting embedded PostgreSQL on 127.0.0.1:${port}…`);
  await embedded.start();

  try {
    await embedded.createDatabase(dbName);
    console.log(`Database "${dbName}" ready`);
  } catch (err) {
    if (!/already exists/i.test(String(err.message || err))) throw err;
    console.log(`Database "${dbName}" already exists`);
  }

  const client = new pg.Client({
    host: "127.0.0.1",
    port,
    user: "postgres",
    password,
    database: dbName,
  });
  await client.connect();
  await client.query(fs.readFileSync(schemaPath, "utf8"));
  console.log("Schema applied");
  await client.end();

  const envPath = path.resolve(__dirname, "../.env");
  fs.writeFileSync(
    envPath,
    [
      "PORT=3001",
      "PGHOST=127.0.0.1",
      `PGPORT=${port}`,
      "PGUSER=postgres",
      `PGPASSWORD=${password}`,
      `PGDATABASE=${dbName}`,
      `DATABASE_URL=postgresql://postgres:${password}@127.0.0.1:${port}/${dbName}`,
      "",
    ].join("\n")
  );
  console.log("Updated backend/.env");
  console.log("Embedded Postgres is running — leave this terminal open.");
  console.log("Next (other terminal): npm run db:seed && npm start");

  const stop = async () => {
    console.log("\nStopping embedded PostgreSQL…");
    try {
      await embedded.stop();
    } catch {
      /* ignore */
    }
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
