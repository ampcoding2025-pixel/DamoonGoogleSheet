/**
 * Full sheet → Postgres import (code-first Prisma models).
 * Sources: local CSV exports of the Damoon Google Sheets workbook.
 */
import path from "path";
import { fileURLToPath } from "url";
import { prisma } from "../db/prisma.js";
import { importPlistFile } from "./importPlist.js";
import { importMtDanfoss } from "./importMtDanfoss.js";
import { importTotalGoods } from "./importTotalGoods.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sheetsRoot = path.resolve(__dirname, "../../../../");

async function ensureLookups() {
  for (const name of ["نقدی", "یک ماهه", "دو هفته‌ای", "سه ماهه", "سایر"]) {
    await prisma.paymentTerm.upsert({ where: { name }, create: { name }, update: {} });
  }
  for (const name of ["دستگاه", "عدد", "بسته", "متر"]) {
    await prisma.unit.upsert({ where: { name }, create: { name }, update: {} });
  }
}

async function seedExternalConnections() {
  await prisma.externalConnection.upsert({
    where: { provider_name: { provider: "google_sheets", name: "Damoon Master Workbook" } },
    create: {
      provider: "google_sheets",
      name: "Damoon Master Workbook",
      enabled: false,
      config: {
        spreadsheetId: "1jF6YA_ozRZIIOa0xpBWaVUqlD2BLblCfW-N3PZrWi6U",
        sheets: {
          PLIST_Compressor: { gid: 155297796 },
          PLIST_Protective: {},
          MT_Danfoss: {},
          Total_Goods: {},
        },
        note: "Enable with GOOGLE_SERVICE_ACCOUNT_JSON or OAuth; pull via /api/integrations/google/sync",
      },
      secretsRef: "env:GOOGLE_SERVICE_ACCOUNT_JSON",
    },
    update: {
      config: {
        spreadsheetId: "1jF6YA_ozRZIIOa0xpBWaVUqlD2BLblCfW-N3PZrWi6U",
        sheets: {
          PLIST_Compressor: { gid: 155297796 },
          PLIST_Protective: {},
          MT_Danfoss: {},
          Total_Goods: {},
        },
      },
    },
  });

  await prisma.externalConnection.upsert({
    where: { provider_name: { provider: "sepidar", name: "Sepidar Stock" } },
    create: {
      provider: "sepidar",
      name: "Sepidar Stock",
      enabled: false,
      config: {
        baseUrl: process.env.SEPIDAR_BASE_URL || "",
        stockCode: process.env.SEPIDAR_STOCK_CODE || "1",
        pageSize: 100,
        preferredEndpoint: "GetInventory",
        endpoints: {
          GetInventory: "/V2/GetInventory",
          FindItemInventory: "/Woo/FindItemInventory",
          GetItemList: "/Woo/GetItemList",
        },
        note: "Headers: Token + password. Prefer GetInventory. Secrets via env only.",
      },
      secretsRef: "env:SEPIDAR_TOKEN,SEPIDAR_PASSWORD",
    },
    update: {
      config: {
        baseUrl: process.env.SEPIDAR_BASE_URL || "",
        stockCode: process.env.SEPIDAR_STOCK_CODE || "1",
        pageSize: 100,
        preferredEndpoint: "GetInventory",
        endpoints: {
          GetInventory: "/V2/GetInventory",
          FindItemInventory: "/Woo/FindItemInventory",
          GetItemList: "/Woo/GetItemList",
        },
        note: "Headers: Token + password. Prefer GetInventory. Secrets via env only.",
      },
      secretsRef: "env:SEPIDAR_TOKEN,SEPIDAR_PASSWORD",
    },
  });
}

async function resetCatalog() {
  // Order matters for FKs
  await prisma.syncLog.deleteMany();
  await prisma.productSubstitute.deleteMany();
  await prisma.inquiry.deleteMany();
  await prisma.product.deleteMany();
  await prisma.categoryNode.deleteMany();
  await prisma.skuSheet.deleteMany();
  await prisma.category.deleteMany();
  await prisma.productTypeAttribute.deleteMany();
  await prisma.productType.deleteMany();
  // keep external connections; clear brands/suppliers optional — wipe for clean import
  await prisma.supplier.deleteMany();
  await prisma.brand.deleteMany();
}

async function main() {
  console.log("Sheets root:", sheetsRoot);
  await ensureLookups();
  await seedExternalConnections();
  await resetCatalog();

  const plistComp = path.join(sheetsRoot, "PLIST_Compressor.csv");
  const plistProt = path.join(sheetsRoot, "PLIST_Protective.csv");
  const mt = path.join(sheetsRoot, "MT_Danfoss.csv");
  const total = path.join(sheetsRoot, "Total_Goods.csv");

  const r1 = await importPlistFile(plistComp, {
    domainTitle: "کمپرسور",
    sourceSheet: "PLIST_Compressor",
  });
  console.log("PLIST_Compressor", r1);

  const r2 = await importPlistFile(plistProt, {
    domainTitle: "برق",
    sourceSheet: "PLIST_Protective",
  });
  console.log("PLIST_Protective", r2);

  const r3 = await importMtDanfoss(mt);
  console.log("MT_Danfoss", r3);

  const r4 = await importTotalGoods(total);
  console.log("Total_Goods", r4);

  const stats = {
    domains: await prisma.domain.count(),
    categories: await prisma.category.count(),
    nodes: await prisma.categoryNode.count(),
    products: await prisma.product.count(),
    inquiries: await prisma.inquiry.count(),
    suppliers: await prisma.supplier.count(),
    brands: await prisma.brand.count(),
    sheets: await prisma.skuSheet.count(),
    externals: await prisma.externalConnection.count(),
  };
  console.log("IMPORT COMPLETE", stats);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
