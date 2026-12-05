/**
 * Google Sheets live sync adapter.
 * Enable by setting GOOGLE_SERVICE_ACCOUNT_JSON (path or raw JSON) and ExternalConnection.enabled=true.
 */
import fs from "fs";
import { prisma } from "../db/prisma.js";

function loadServiceAccount() {
  const raw = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  if (raw.trim().startsWith("{")) return JSON.parse(raw);
  if (fs.existsSync(raw)) return JSON.parse(fs.readFileSync(raw, "utf8"));
  return null;
}

export async function getGoogleConnection() {
  return prisma.externalConnection.findFirst({
    where: { provider: "google_sheets", enabled: true },
  });
}

/**
 * Pull CSV export for a gid (works for publicly accessible sheets).
 * For private sheets, use Service Account + Sheets API v4 (TODO when credentials provided).
 */
export async function pullSheetCsv({ spreadsheetId, gid }) {
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Google export failed (${res.status}). Sheet is private — set GOOGLE_SERVICE_ACCOUNT_JSON and use Sheets API.`
    );
  }
  return res.text();
}

export async function syncGoogleSheets() {
  const conn = await getGoogleConnection();
  const sa = loadServiceAccount();
  if (!conn) {
    return { ok: false, message: "No enabled google_sheets connection" };
  }
  if (!sa) {
    const msg =
      "GOOGLE_SERVICE_ACCOUNT_JSON not set. Connection config stored; enable credentials to sync live from Sheets.";
    await prisma.syncLog.create({
      data: {
        connectionId: conn.id,
        direction: "pull",
        entity: "workbook",
        ok: false,
        message: msg,
        payload: conn.config || {},
      },
    });
    await prisma.externalConnection.update({
      where: { id: conn.id },
      data: { lastStatus: msg, lastSyncAt: new Date() },
    });
    return { ok: false, message: msg, spreadsheetId: conn.config?.spreadsheetId };
  }

  // Placeholder for full Sheets API client when credentials exist
  const msg = "Service account detected — wire googleapis Sheets API pull in next iteration.";
  await prisma.syncLog.create({
    data: {
      connectionId: conn.id,
      direction: "pull",
      entity: "workbook",
      ok: false,
      message: msg,
      payload: { spreadsheetId: conn.config?.spreadsheetId },
    },
  });
  return { ok: false, message: msg };
}
