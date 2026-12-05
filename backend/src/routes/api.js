import { Router } from "express";
import * as catalog from "../services/catalog.js";
import { prisma } from "../db/prisma.js";
import { syncGoogleSheets } from "../integrations/googleSheets.js";
import { probeSepidar, syncSepidarStock } from "../integrations/sepidar.js";

const router = Router();

function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

router.get("/health", (_req, res) => {
  res.json({ ok: true, service: "alipoor-api" });
});

router.get(
  "/catalog",
  asyncHandler(async (_req, res) => {
    res.json(await catalog.getCatalogSnapshot());
  })
);

router.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    res.json(await catalog.adminStats());
  })
);

/* Categories */
router.get(
  "/categories",
  asyncHandler(async (_req, res) => {
    res.json(await catalog.listCategories());
  })
);

router.post(
  "/categories",
  asyncHandler(async (req, res) => {
    res.json(await catalog.upsertCategory(req.body || {}));
  })
);

router.put(
  "/categories/:id",
  asyncHandler(async (req, res) => {
    res.json(await catalog.upsertCategory({ ...req.body, id: req.params.id }));
  })
);

router.patch(
  "/categories/:id/meta",
  asyncHandler(async (req, res) => {
    res.json(await catalog.setCategoryMeta(req.params.id, req.body || {}));
  })
);

router.delete(
  "/categories/:id",
  asyncHandler(async (req, res) => {
    await catalog.deleteCategory(req.params.id);
    res.json({ ok: true });
  })
);

/* Tree */
router.post(
  "/categories/:id/tree",
  asyncHandler(async (req, res) => {
    const { pathIds = [], node } = req.body || {};
    res.json(await catalog.upsertTreeNode(req.params.id, pathIds, node || {}));
  })
);

router.delete(
  "/categories/:id/tree/:nodeId",
  asyncHandler(async (req, res) => {
    const pathIds = req.query.path ? String(req.query.path).split(",").filter(Boolean) : [];
    await catalog.deleteTreeNode(req.params.id, pathIds, req.params.nodeId);
    res.json({ ok: true });
  })
);

/* Families */
router.post(
  "/categories/:id/families",
  asyncHandler(async (req, res) => {
    res.json(await catalog.upsertFamily(req.params.id, req.body || {}));
  })
);

router.delete(
  "/categories/:id/families/:familyId",
  asyncHandler(async (req, res) => {
    await catalog.deleteFamily(req.params.id, req.params.familyId);
    res.json({ ok: true });
  })
);

/* Products */
router.post(
  "/sheets/:sheetId/products",
  asyncHandler(async (req, res) => {
    res.json(await catalog.upsertProduct(req.params.sheetId, req.body || {}));
  })
);

router.delete(
  "/sheets/:sheetId/products/:code",
  asyncHandler(async (req, res) => {
    await catalog.deleteProduct(req.params.sheetId, req.params.code);
    res.json({ ok: true });
  })
);

router.post(
  "/sheets/:sheetId/ensure",
  asyncHandler(async (req, res) => {
    res.json(await catalog.ensureSkuSheet(req.params.sheetId, req.body || {}));
  })
);

/* Lookups */
const lookup = (listKey, upsertFn, deleteFn) => {
  router.get(
    `/${listKey}`,
    asyncHandler(async (_req, res) => {
      const snap = await catalog.getCatalogSnapshot();
      res.json(snap[listKey === "payment-terms" ? "paymentTerms" : listKey === "product-types" ? "productTypes" : listKey]);
    })
  );
  router.post(
    `/${listKey}`,
    asyncHandler(async (req, res) => {
      res.json(await upsertFn(req.body || {}));
    })
  );
  router.delete(
    `/${listKey}/:id`,
    asyncHandler(async (req, res) => {
      await deleteFn(req.params.id);
      res.json({ ok: true });
    })
  );
};

lookup("suppliers", catalog.upsertSupplier, catalog.deleteSupplier);
lookup("brands", catalog.upsertBrand, catalog.deleteBrand);
lookup("units", catalog.upsertUnit, catalog.deleteUnit);
lookup("payment-terms", catalog.upsertPaymentTerm, catalog.deletePaymentTerm);
lookup("product-types", catalog.upsertProductType, catalog.deleteProductType);

/* External integrations (Google Sheets / Sepidar) */
router.get(
  "/integrations",
  asyncHandler(async (_req, res) => {
    const rows = await prisma.externalConnection.findMany({ orderBy: { provider: "asc" } });
    res.json(
      rows.map((r) => ({
        id: r.id,
        provider: r.provider,
        name: r.name,
        enabled: r.enabled,
        config: r.config,
        secretsRef: r.secretsRef,
        lastSyncAt: r.lastSyncAt,
        lastStatus: r.lastStatus,
      }))
    );
  })
);

router.post(
  "/integrations/:id/enable",
  asyncHandler(async (req, res) => {
    const enabled = req.body?.enabled !== false;
    const row = await prisma.externalConnection.update({
      where: { id: req.params.id },
      data: { enabled },
    });
    res.json({ id: row.id, enabled: row.enabled });
  })
);

router.post(
  "/integrations/google/sync",
  asyncHandler(async (_req, res) => {
    res.json(await syncGoogleSheets());
  })
);

router.post(
  "/integrations/sepidar/probe",
  asyncHandler(async (_req, res) => {
    res.json(await probeSepidar());
  })
);

router.post(
  "/integrations/sepidar/sync",
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    res.json(
      await syncSepidarStock({
        mode: body.mode || "GetInventory", // GetInventory | FindItemInventory | GetItemList
        stockCode: body.stockCode,
        itemCode: body.itemCode,
        title: body.title,
        force: !!body.force,
        updateListPrice: !!body.updateListPrice,
        forceListPrice: !!body.forceListPrice,
      })
    );
  })
);

export default router;
