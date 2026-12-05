import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, "../db/schema.sql");

const adminConfig = {
  host: process.env.PGHOST || "127.0.0.1",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "postgres",
  password: process.env.PGPASSWORD || "postgres",
  database: "postgres",
};

const dbName = process.env.PGDATABASE || "alipoor";

async function main() {
  const admin = new pg.Client(adminConfig);
  await admin.connect();
  const exists = await admin.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
  if (!exists.rowCount) {
    await admin.query(`CREATE DATABASE ${dbName}`);
    console.log(`Created database "${dbName}"`);
  } else {
    console.log(`Database "${dbName}" already exists`);
  }
  await admin.end();

  const client = new pg.Client({ ...adminConfig, database: dbName });
  await client.connect();
  const sql = fs.readFileSync(schemaPath, "utf8");
  await client.query(sql);
  console.log("Applied schema.sql");
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
