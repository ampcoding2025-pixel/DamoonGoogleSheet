/**
 * Sepidar stock sync → products.stock + per-warehouse quantities in attrs.sepidar.
 * Preferred endpoint: GET /V2/GetInventory
 *
 * Guarantees:
 * 1) Multi-warehouse: each StockCode is stored under attrs.sepidar.warehouses[stockCode]
 *    without wiping other warehouses. products.stock = sum of warehouse qtys (or primary).
 * 2) Zero inventory: Quantity 0 is written (never skipped).
 * 3) Unmatched ItemCodes are logged to SyncLog + returned in the response (not silent).
 */
import { prisma } from "../db/prisma.js";
import {
  findAllItemInventory,
  getAllInventory,
  getAllItemList,
  resolveSepidarConfig,
  testConnection,
} from "./sepidarClient.js";

async function getConnection() {
  return prisma.externalConnection.findFirst({
    where: { provider: "sepidar" },
    orderBy: { updatedAt: "desc" },
  });
}

function qtyNumber(v) {
  if (v == null || v === "") return 0;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function qtyString(v) {
  const n = qtyNumber(v);
  return Number.isInteger(n) ? String(n) : String(n);
}

function sumWarehouseQty(warehouses = {}) {
  return Object.values(warehouses).reduce((sum, wh) => sum + qtyNumber(wh?.quantity), 0);
}

async function logSync(connectionId, { ok, message, payload = {}, entity = "stock" }) {
  if (!connectionId) return;
  await prisma.syncLog.create({
    data: {
      connectionId,
      direction: "pull",
      entity,
      ok,
      message,
      payload,
    },
  });
  await prisma.externalConnection.update({
    where: { id: connectionId },
    data: {
      lastSyncAt: new Date(),
      lastStatus: ok ? `ok:${message}` : `err:${message}`.slice(0, 500),
    },
  });
}

/**
 * @param {"GetInventory"|"FindItemInventory"|"GetItemList"} options.mode
 * @param {string} [options.stockCode] warehouse to pull
 * @param {boolean} [options.force]
 * @param {"sum"|"primary"} [options.stockDisplay=sum] how to fill products.stock
 */
export async function syncSepidarStock(options = {}) {
  const mode = options.mode || "GetInventory";
  const stockDisplay = options.stockDisplay === "primary" ? "primary" : "sum";
  const conn = await getConnection();
  const cfg = resolveSepidarConfig(conn?.config || {});
  const primaryStockCode = String(options.stockCode || cfg.stockCode);

  if (conn && conn.enabled === false && !options.force) {
    return { ok: false, message: "Sepidar connection is disabled. Enable it or pass force=true." };
  }
  if (!cfg.baseUrl || !cfg.token || !cfg.password) {
    const msg =
      "Missing Sepidar config. Set SEPIDAR_BASE_URL, SEPIDAR_TOKEN, SEPIDAR_PASSWORD (and optional SEPIDAR_STOCK_CODE).";
    if (conn) await logSync(conn.id, { ok: false, message: msg });
    return { ok: false, message: msg };
  }

  let rows = [];
  try {
    if (mode === "FindItemInventory") {
      rows = await findAllItemInventory(cfg, {
        stockCode: primaryStockCode,
        code: options.itemCode,
        title: options.title,
      });
    } else if (mode === "GetItemList") {
      rows = await getAllItemList(cfg, { itemCode: options.itemCode });
    } else {
      rows = await getAllInventory(cfg, {
        stockCode: primaryStockCode,
        itemCode: options.itemCode,
        itemTitle: options.title,
      });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (conn) await logSync(conn.id, { ok: false, message, payload: { mode } });
    return { ok: false, message, mode };
  }

  let updated = 0;
  let zeroQtyUpdated = 0;
  let unmatched = 0;
  const unmatchedRows = [];

  for (const row of rows) {
    const code = String(row.ItemCode || row.itemCode || "").trim();
    if (!code) continue;

    // Never skip zero — Quantity missing → treat as 0 and still write
    const quantity = row.Quantity ?? row.quantity ?? 0;
    const qty = qtyNumber(quantity);
    const whCode = String(row.StockCode ?? row.stockCode ?? primaryStockCode);
    const stockTitle = row.StockTitle || row.stockTitle || "";
    const toman = row.TomanPrice ?? row.tomanPrice;
    const rial = row.RialPrice ?? row.rialPrice;
    const unitTitle = row.UnitTitle || row.unitTitle || "";
    const isActive = row.IsActive;
    const itemTitle = row.ItemTitle || row.itemTitle || "";

    const existing = await prisma.product.findUnique({ where: { code } });
    if (!existing) {
      unmatched++;
      if (unmatchedRows.length < 200) {
        unmatchedRows.push({
          ItemCode: code,
          ItemTitle: itemTitle,
          Quantity: qty,
          StockCode: whCode,
          StockTitle: stockTitle,
        });
      }
      continue;
    }

    const prevAttrs =
      existing.attrs && typeof existing.attrs === "object" && !Array.isArray(existing.attrs)
        ? { ...existing.attrs }
        : {};
    const prevSepidar =
      prevAttrs.sepidar && typeof prevAttrs.sepidar === "object" ? { ...prevAttrs.sepidar } : {};
    const warehouses =
      prevSepidar.warehouses && typeof prevSepidar.warehouses === "object"
        ? { ...prevSepidar.warehouses }
        : {};

    // Merge this warehouse only — do not wipe other warehouse buckets
    warehouses[whCode] = {
      quantity: qty,
      stockTitle,
      unitTitle: unitTitle || warehouses[whCode]?.unitTitle || "",
      tomanPrice: toman ?? warehouses[whCode]?.tomanPrice ?? null,
      rialPrice: rial ?? warehouses[whCode]?.rialPrice ?? null,
      isActive: isActive ?? warehouses[whCode]?.isActive ?? null,
      syncedAt: new Date().toISOString(),
      mode,
    };

    const totalQty = sumWarehouseQty(warehouses);
    const displayQty =
      stockDisplay === "primary" ? qtyNumber(warehouses[primaryStockCode]?.quantity) : totalQty;

    const data = {
      stock: qtyString(displayQty), // includes "0"
      stockSource: "sepidar",
      attrs: {
        ...prevAttrs,
        sepidar: {
          ...prevSepidar,
          primaryStockCode,
          stockDisplay,
          totalQuantity: totalQty,
          warehouses,
          // convenience mirror of last synced warehouse
          lastStockCode: whCode,
          lastStockTitle: stockTitle,
          unitTitle,
          tomanPrice: toman ?? null,
          rialPrice: rial ?? null,
          isActive: isActive ?? null,
          syncedAt: new Date().toISOString(),
          mode,
        },
      },
    };

    if (options.updateListPrice && toman != null && Number(toman) > 0) {
      if (!Number(existing.listPrice) || options.forceListPrice) {
        data.listPrice = Number(toman);
      }
    }

    await prisma.product.update({ where: { code }, data });
    updated++;
    if (qty === 0) zeroQtyUpdated++;
  }

  const message = `mode=${mode} fetched=${rows.length} updated=${updated} zeroQty=${zeroQtyUpdated} unmatched=${unmatched}`;
  const payload = {
    mode,
    stockCode: primaryStockCode,
    stockDisplay,
    fetched: rows.length,
    updated,
    zeroQtyUpdated,
    unmatched,
    unmatchedRows,
  };

  if (conn) {
    await logSync(conn.id, {
      ok: true,
      message,
      payload,
      entity: "stock",
    });
    // Dedicated unmatched audit log (never silent)
    if (unmatched > 0) {
      await logSync(conn.id, {
        ok: true,
        message: `unmatched ItemCodes: ${unmatched}`,
        payload: { unmatched, unmatchedRows },
        entity: "unmatched",
      });
    }
  } else if (unmatched > 0) {
    console.warn("[sepidar] unmatched ItemCodes", unmatched, unmatchedRows.slice(0, 20));
  }

  return {
    ok: true,
    mode,
    stockCode: primaryStockCode,
    stockDisplay,
    fetched: rows.length,
    updated,
    zeroQtyUpdated,
    unmatched,
    unmatchedSample: unmatchedRows.slice(0, 50),
    unmatchedRows,
  };
}

export async function probeSepidar() {
  const conn = await getConnection();
  const cfg = resolveSepidarConfig(conn?.config || {});
  try {
    const result = await testConnection(cfg);
    if (conn) {
      await logSync(conn.id, {
        ok: true,
        message: "probe ok",
        entity: "probe",
        payload: { sample: result.sample },
      });
    }
    return {
      ok: true,
      ...result,
      config: { baseUrl: cfg.baseUrl, stockCode: cfg.stockCode },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (conn) await logSync(conn.id, { ok: false, message, entity: "probe" });
    return {
      ok: false,
      message,
      config: { baseUrl: cfg.baseUrl || null, stockCode: cfg.stockCode },
    };
  }
}

export { resolveSepidarConfig };
