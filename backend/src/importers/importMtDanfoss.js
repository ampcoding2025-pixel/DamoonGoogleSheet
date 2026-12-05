/**
 * Import MT دانفوس family detail sheet → products + dual-supplier inquiries.
 */
import path from "path";
import { prisma } from "../db/prisma.js";
import { num, readCsv, slug, str } from "./csv.js";

const ATTR_LABELS = {
  suction: "مکش (inch)",
  discharge: "دهش (inch)",
  heater: "هیتر",
  oil: "نوع روغن",
  modelCode: "کد مدل",
  phase: "فاز",
  hp: "توان (اسب)",
};

export async function importMtDanfoss(filePath) {
  const rows = readCsv(filePath);
  const fileName = path.basename(filePath);

  // Find header row containing فهرست / نام محصول
  let headerIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const joined = (rows[i] || []).join("|");
    if (joined.includes("فهرست") && joined.includes("نام")) {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx < 0) throw new Error("MT_Danfoss: header not found");

  // Flatten multiline header by merging following lines until we see a data row
  // Our csv-parse already expanded multiline cells; use fixed indices from known export:
  // 0 فهرست/code, 1 title, 2 unit, 3 stock, 4 listPrice, 5 L, 6 D, 7 T, 8 P, 9 buy,
  // 10 ase list, 11 ase buy, 12 sab list, 13 sab buy, then attrs...
  const sheetId = "mt-danfoss";
  const familyCode = "11107";

  const type = await prisma.productType.upsert({
    where: { id: "mt-danfoss" },
    create: {
      id: "mt-danfoss",
      name: "کمپرسور MT دانفوس",
      source: fileName,
      hierarchyDefaults: ["کمپرسور", "منیروپ MT / MTZ / NTZ", "دانفوس"],
      attributes: {
        create: Object.entries(ATTR_LABELS).map(([attrKey, label], i) => ({
          attrKey,
          label,
          dataType: attrKey === "hp" ? "number" : "text",
          sortOrder: i,
        })),
      },
    },
    update: { source: fileName },
  });

  await prisma.skuSheet.upsert({
    where: { id: sheetId },
    create: {
      id: sheetId,
      familyCode,
      familyTitle: "منیروپ MT دانفوس",
      productTypeId: type.id,
      sourceFile: fileName,
    },
    update: {
      familyCode,
      familyTitle: "منیروپ MT دانفوس",
      productTypeId: type.id,
      sourceFile: fileName,
    },
  });

  // Link family node if present
  const node = await prisma.categoryNode.findFirst({ where: { code: familyCode } });
  if (node) {
    await prisma.categoryNode.update({
      where: { id: node.id },
      data: { skuSheetKey: sheetId },
    });
  }

  for (const name of ["صابکوتک", "آسه تجارت"]) {
    await prisma.supplier.upsert({
      where: { name },
      create: { name },
      update: {},
    });
  }
  const suppliers = Object.fromEntries(
    (await prisma.supplier.findMany({ where: { name: { in: ["صابکوتک", "آسه تجارت"] } } })).map((s) => [
      s.name,
      s.id,
    ])
  );

  let unit = await prisma.unit.upsert({
    where: { name: "دستگاه" },
    create: { name: "دستگاه" },
    update: {},
  });
  let brand = await prisma.brand.upsert({
    where: { name: "دانفوس" },
    create: { name: "دانفوس" },
    update: {},
  });

  let products = 0;
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    if (!r) continue;
    const code = str(r[0]);
    const title = str(r[1]);
    if (!code || !/^\d+$/.test(code) || !title) continue;

    const unitName = str(r[2]) || "دستگاه";
    if (unitName && unitName !== unit.name) {
      unit = await prisma.unit.upsert({
        where: { name: unitName },
        create: { name: unitName },
        update: {},
      });
    }

    const attrs = {
      suction: str(r[14]),
      discharge: str(r[16]),
      heater: str(r[17]),
      oil: str(r[18]),
      modelCode: str(r[19]),
      phase: str(r[20]),
      hp: str(r[21]),
    };

    const product = await prisma.product.upsert({
      where: { code },
      create: {
        code,
        title,
        sheetId,
        categoryNodeId: node?.id || null,
        productTypeId: type.id,
        unitId: unit.id,
        unitName,
        brandId: brand.id,
        brandName: "دانفوس",
        stock: str(r[3]) || "0",
        stockSource: "sheet",
        listPrice: num(r[4]),
        increaseL: str(r[5]),
        decreaseD: str(r[6]),
        valueAddT: str(r[7]),
        paymentP: str(r[8]) || "نقدی",
        attrs,
        hierarchy: {
          domain: "کمپرسور",
          category: "منیروپ MT / MTZ / NTZ",
          family: "منیروپ MT دانفوس",
        },
      },
      update: {
        title,
        sheetId,
        categoryNodeId: node?.id || null,
        productTypeId: type.id,
        unitId: unit.id,
        unitName,
        brandId: brand.id,
        brandName: "دانفوس",
        stock: str(r[3]) || "0",
        listPrice: num(r[4]),
        increaseL: str(r[5]),
        decreaseD: str(r[6]),
        valueAddT: str(r[7]),
        paymentP: str(r[8]) || "نقدی",
        attrs,
      },
    });

    await prisma.inquiry.deleteMany({ where: { productId: product.id } });

    const inquiries = [
      {
        name: "صابکوتک",
        listPrice: num(r[12]) || num(r[4]),
        buyPrice: num(r[13]) || num(r[9]),
      },
      {
        name: "آسه تجارت",
        listPrice: num(r[10]),
        buyPrice: num(r[11]),
      },
    ];

    for (const q of inquiries) {
      await prisma.inquiry.create({
        data: {
          productId: product.id,
          supplierId: suppliers[q.name] || null,
          supplierName: q.name,
          listPrice: q.listPrice,
          buyPrice: q.buyPrice,
          increaseL: str(r[5]),
          decreaseD: str(r[6]),
          valueAddT: str(r[7]),
          paymentP: str(r[8]) || "نقدی",
        },
      });
    }
    products++;
    void slug;
  }

  return { sheetId, products, file: fileName };
}
