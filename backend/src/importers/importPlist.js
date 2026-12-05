/**
 * Import PLIST_Compressor / PLIST_Protective style sheets.
 * Structure: category row (code + title) then family rows (code, blank, title, L/D/T/P, supplier…).
 */
import path from "path";
import { prisma } from "../db/prisma.js";
import { readCsv, str } from "./csv.js";

function isCategoryRow(code, titleCol, nameCol) {
  // Category: has code like "100" or "107 ~ 109" and title in col1 (not blank col1 with name in col2)
  const c = str(code);
  if (!c) return false;
  const title = str(titleCol);
  const leafName = str(nameCol);
  if (title && !leafName) return true;
  // protective: "3000,کلید مینیاتوری" style category
  if (/^\d{3,4}$/.test(c) && title && !leafName) return true;
  return false;
}

function isFamilyRow(code, titleCol, nameCol) {
  const c = str(code);
  if (!c || !/^\d+$/.test(c)) return false;
  // Family: code in col0, empty col1, name in col2 (compressor) OR name in col1 with longer code
  const mid = str(titleCol);
  const name = str(nameCol);
  if (!mid && name) return true;
  if (mid && c.length >= 5) return true;
  return false;
}

export async function importPlistFile(filePath, { domainTitle, sourceSheet }) {
  const rows = readCsv(filePath);
  const fileName = path.basename(filePath);

  let domain = await prisma.domain.upsert({
    where: { title: domainTitle },
    create: { title: domainTitle, code: "" },
    update: {},
  });

  let category = null;
  let catSort = 0;
  let famSort = 0;
  let categories = 0;
  let families = 0;

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r || r.length < 2) continue;
    const code = str(r[0]);
    if (!code || code.includes("سر کد") || code === "فهرست") continue;
    if (code === domainTitle || str(r[0]) === "کمپرسور" || str(r[0]) === "تجهیزات حفاظتی و فرمان") {
      // domain header row
      continue;
    }

    const col1 = str(r[1]);
    const col2 = str(r[2]);

    if (isCategoryRow(code, col1, col2) && !isFamilyRow(code, col1, col2)) {
      const title = col1 || col2;
      category = await prisma.category.create({
        data: {
          domainId: domain.id,
          domainTitle,
          code,
          title,
          sortOrder: catSort++,
          sourceSheet,
        },
      });
      categories++;
      famSort = 0;
      continue;
    }

    if (isFamilyRow(code, col1, col2) && category) {
      const name = col2 || col1;
      // Compressor layout: code,,name,updated, L?, D, T, P, supplier around cols
      // Indices vary; use heuristics for compressor PLIST
      let decreaseD = "";
      let valueAddT = "";
      let paymentP = "نقدی";
      let bestSupplier = "";
      let updatedLabel = "";
      let increaseL = "";

      if (sourceSheet.includes("Compressor")) {
        updatedLabel = str(r[3]);
        increaseL = str(r[5]);
        decreaseD = str(r[6]);
        valueAddT = str(r[8]);
        paymentP = str(r[10]) || "نقدی";
        bestSupplier = str(r[12]);
      } else {
        // Protective: code,,title, L, D, T, P, supplier, attr labels…
        increaseL = str(r[3]);
        decreaseD = str(r[4]);
        valueAddT = str(r[5]);
        paymentP = str(r[6]) || "نقدی";
        bestSupplier = str(r[7]);
      }

      if (bestSupplier) {
        await prisma.supplier.upsert({
          where: { name: bestSupplier },
          create: { name: bestSupplier },
          update: {},
        });
      }

      const skuKey = code; // family code as sheet key placeholder
      await prisma.categoryNode.create({
        data: {
          categoryId: category.id,
          parentId: null,
          code,
          name,
          discount: decreaseD,
          increaseL,
          valueAddT,
          paymentP,
          bestSupplier,
          skuSheetKey: null,
          updatedLabel,
          sortOrder: famSort++,
        },
      });
      families++;
      void skuKey;
      void fileName;
    }
  }

  return { domain: domainTitle, categories, families, file: fileName };
}
