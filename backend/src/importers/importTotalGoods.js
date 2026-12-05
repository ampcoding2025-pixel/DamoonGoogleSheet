/**
 * Import Total_Goods multi-family catalog (electrical / protective SKUs).
 * Sections: family banner → header row → product rows.
 */
import path from "path";
import { prisma } from "../db/prisma.js";
import { num, readCsv, str } from "./csv.js";

function findHeaderIndex(row) {
  const a = str(row[0]);
  const b = str(row[1]);
  return a.includes("ردیف") && b.includes("کد");
}

export async function importTotalGoods(filePath) {
  const rows = readCsv(filePath);
  const fileName = path.basename(filePath);

  await prisma.domain.upsert({
    where: { title: "برق" },
    create: { title: "برق", code: "" },
    update: {},
  });

  let currentFamilyCode = "";
  let currentFamilyTitle = "";
  let sheetId = null;
  let inData = false;
  let products = 0;
  let sections = 0;

  const unitCache = new Map();
  const brandCache = new Map();

  async function ensureUnit(name) {
    const key = name || "عدد";
    if (unitCache.has(key)) return unitCache.get(key);
    const u = await prisma.unit.upsert({
      where: { name: key },
      create: { name: key },
      update: {},
    });
    unitCache.set(key, u);
    return u;
  }

  async function ensureBrand(name) {
    if (!name) return null;
    if (brandCache.has(name)) return brandCache.get(name);
    const b = await prisma.brand.upsert({
      where: { name },
      create: { name },
      update: {},
    });
    brandCache.set(name, b);
    return b;
  }

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length < 3) continue;

    // Family section banner: "3003000,,کلید مینیاتوری (MCB) زیمنس"
    const c0 = str(r[0]);
    const c1 = str(r[1]);
    const c2 = str(r[2]);
    if (/^\d{5,}$/.test(c0) && !c1 && c2 && !findHeaderIndex(r)) {
      currentFamilyCode = c0;
      currentFamilyTitle = c2;
      sheetId = `tg-${currentFamilyCode}`;
      inData = false;
      sections++;

      const node = await prisma.categoryNode.findFirst({ where: { code: currentFamilyCode } });
      await prisma.skuSheet.upsert({
        where: { id: sheetId },
        create: {
          id: sheetId,
          familyCode: currentFamilyCode,
          familyTitle: currentFamilyTitle,
          sourceFile: fileName,
        },
        update: {
          familyCode: currentFamilyCode,
          familyTitle: currentFamilyTitle,
          sourceFile: fileName,
        },
      });
      if (node) {
        await prisma.categoryNode.update({
          where: { id: node.id },
          data: { skuSheetKey: sheetId },
        });
      }
      continue;
    }

    if (findHeaderIndex(r)) {
      inData = true;
      continue;
    }

    if (!inData || !sheetId) continue;

    const rowNumber = num(r[0]);
    const code = str(r[1]);
    const title = str(r[2]);
    if (!code || !/^\d+$/.test(code) || !title) continue;

    const unitName = str(r[3]) || "عدد";
    const unit = await ensureUnit(unitName);
    const brandName = str(r[24]);
    const brand = await ensureBrand(brandName);

    const hierarchy = {
      domain: str(r[18]) || "برق",
      category: str(r[19]),
      group: str(r[20]),
      sub2: str(r[21]),
      sub3: str(r[22]),
      brand: brandName,
    };

    const attrs = {
      ampere: str(r[42]),
      breaking: str(r[43]),
      tripType: str(r[44]),
    };

    const links = {
      product: str(r[27]),
      catalog: str(r[28]),
      image1: str(r[29]),
      image2: str(r[30]),
    };

    const dimensions = {
      weight: str(r[32]),
      length: str(r[33]),
      width: str(r[34]),
      height: str(r[35]),
      origin: str(r[25]),
    };

    const node = currentFamilyCode
      ? await prisma.categoryNode.findFirst({ where: { code: currentFamilyCode } })
      : null;

    const product = await prisma.product.upsert({
      where: { code },
      create: {
        code,
        title,
        sheetId,
        categoryNodeId: node?.id || null,
        unitId: unit.id,
        unitName,
        brandId: brand?.id || null,
        brandName: brandName || "",
        partNumber: str(r[26]),
        stock: str(r[4]) || "0",
        stockSource: "sheet",
        listPrice: num(r[5]),
        increaseL: str(r[6]),
        decreaseD: str(r[7]),
        valueAddT: str(r[8]),
        coefficientT: str(r[56]) || str(r[9]),
        paymentP: str(r[11]) || "نقدی",
        attrs,
        hierarchy,
        links,
        dimensions,
        rowNumber: rowNumber || null,
      },
      update: {
        title,
        sheetId,
        categoryNodeId: node?.id || null,
        unitId: unit.id,
        unitName,
        brandId: brand?.id || null,
        brandName: brandName || "",
        partNumber: str(r[26]),
        stock: str(r[4]) || "0",
        listPrice: num(r[5]),
        increaseL: str(r[6]),
        decreaseD: str(r[7]),
        valueAddT: str(r[8]),
        paymentP: str(r[11]) || "نقدی",
        attrs,
        hierarchy,
        links,
        dimensions,
        rowNumber: rowNumber || null,
      },
    });

    // Supplier slot 1 buy = col12; slots 2/3 list/buy = 13-17
    await prisma.inquiry.deleteMany({ where: { productId: product.id } });
    const buy1 = num(r[12]);
    if (buy1 > 0 || num(r[5]) > 0) {
      await prisma.inquiry.create({
        data: {
          productId: product.id,
          supplierName: "تأمین‌کننده ۱",
          listPrice: num(r[5]),
          buyPrice: buy1,
          increaseL: str(r[6]),
          decreaseD: str(r[7]),
          valueAddT: str(r[8]),
          paymentP: str(r[11]) || "نقدی",
          note: str(r[55]),
        },
      });
    }
    if (num(r[13]) || num(r[14])) {
      await prisma.inquiry.create({
        data: {
          productId: product.id,
          supplierName: "تأمین‌کننده ۲",
          listPrice: num(r[13]),
          buyPrice: num(r[14]),
          paymentP: str(r[11]) || "نقدی",
        },
      });
    }
    if (num(r[16]) || num(r[17])) {
      await prisma.inquiry.create({
        data: {
          productId: product.id,
          supplierName: "تأمین‌کننده ۳",
          listPrice: num(r[16]),
          buyPrice: num(r[17]),
          paymentP: str(r[11]) || "نقدی",
        },
      });
    }

    await prisma.productSubstitute.deleteMany({ where: { productId: product.id } });
    for (const [idx, col] of [
      [1, 52],
      [2, 53],
      [3, 54],
    ]) {
      const sub = str(r[col]);
      if (!sub) continue;
      await prisma.productSubstitute.create({
        data: {
          productId: product.id,
          substituteCode: sub,
          sortOrder: idx,
        },
      });
    }

    products++;
  }

  return { sections, products, file: fileName };
}
