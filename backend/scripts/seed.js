/**
 * Seed Postgres from the same sheet-derived catalog used by the frontend (data.js / schema.js).
 */
import dotenv from "dotenv";
import { pool, query } from "../src/db/pool.js";
import { uid } from "../src/db/ids.js";

dotenv.config();

const PLIST_CATEGORIES = [
  {
    id: "cat-maneu",
    code: "107 ~ 109",
    title: "منیروپ MT / MTZ / NTZ",
    domain: "کمپرسور",
    families: [
      { id: "11107", code: "11107", title: "منیروپ MT دانفوس", decreaseD: "-15.0", valueAddT: "10", paymentP: "نقدی", bestSupplier: "صابکوتک", skuSheet: "mt-danfoss", updated: "امروز - 13:54" },
      { id: "11108", code: "11108", title: "منیروپ MTZ دانفوس", decreaseD: "-15.0", valueAddT: "10", paymentP: "نقدی", bestSupplier: "صابکوتک", skuSheet: null, updated: "10 روز قبل" },
      { id: "11109", code: "11109", title: "منیروپ NTZ دانفوس", decreaseD: "-15.0", valueAddT: "10", paymentP: "نقدی", bestSupplier: "صابکوتک", skuSheet: null, updated: "23 روز قبل" },
    ],
  },
  {
    id: "cat-scroll",
    code: "100",
    title: "اسکرال",
    domain: "کمپرسور",
    families: [
      { id: "11100", code: "11100", title: "اسکرال دانفوس", decreaseD: "-8.0", valueAddT: "", paymentP: "نقدی", bestSupplier: "آسه تجارت", skuSheet: null, updated: "2 روز قبل" },
      { id: "12100", code: "12100", title: "اسکرال کوپلند", decreaseD: "-13", valueAddT: "", paymentP: "نقدی", bestSupplier: "آسه تجارت", skuSheet: null, updated: "2 روز قبل" },
      { id: "11121", code: "11121", title: "اسکرال MLZ دانفوس", decreaseD: "", valueAddT: "10", paymentP: "نقدی", bestSupplier: "صابکوتک", skuSheet: null, updated: "155 روز قبل" },
      { id: "10100", code: "10100", title: "اسکرال بیتزر", decreaseD: "", valueAddT: "", paymentP: "", bestSupplier: "", skuSheet: null, updated: "" },
    ],
  },
  {
    id: "cat-semi",
    code: "101 - 102",
    title: "سمی هرمتیک پیستونی / تسمه ای",
    domain: "کمپرسور",
    families: [
      { id: "10101", code: "10101", title: "سمی هرمتیک پیستونی بیتزر", decreaseD: "-23.0", valueAddT: "", paymentP: "نقدی", bestSupplier: "آسه تجارت", skuSheet: null, updated: "2 روز قبل" },
      { id: "41101", code: "41101", title: "سمی هرمتیک رفکامپ", decreaseD: "-25", valueAddT: "10", paymentP: "یک ماهه", bestSupplier: "صابکوتک", skuSheet: null, updated: "15 روز قبل" },
    ],
  },
  {
    id: "cat-screw",
    code: "103",
    title: "کامپکت اسکرو",
    domain: "کمپرسور",
    families: [
      { id: "10103", code: "10103", title: "کامپکت اسکرو بیتزر", decreaseD: "-23.0", valueAddT: "", paymentP: "نقدی", bestSupplier: "آسه تجارت", skuSheet: null, updated: "2 روز قبل" },
    ],
  },
];

const SKU_SHEETS = {
  "mt-danfoss": {
    familyCode: "11107",
    familyTitle: "منیروپ MT دانفوس",
    products: [
      {
        code: "1110701",
        title: "کمپرسور منیروپ تک فاز MT18 دانفوس",
        unit: "دستگاه",
        stock: "0",
        listPrice: 1484600000,
        decreaseD: "-15",
        valueAddT: "10",
        paymentP: "نقدی",
        attrs: { suction: "1/2", discharge: "3/8", heater: "هیتر سوکتی 27 وات", oil: "روغن معدنی 160P", modelCode: "MT18JA5CVE", phase: "1", hp: "1.5" },
        inquiries: [
          { supplier: "صابکوتک", listPrice: 1484600000, buyPrice: 1147190909, increaseL: "", decreaseD: "-15", valueAddT: "10", paymentP: "نقدی" },
          { supplier: "آسه تجارت", listPrice: 0, buyPrice: 0, increaseL: "", decreaseD: "-15", valueAddT: "10", paymentP: "نقدی" },
        ],
      },
      {
        code: "1110702",
        title: "کمپرسور منیروپ سه فاز MT18 دانفوس",
        unit: "دستگاه",
        stock: "0",
        listPrice: 1484600000,
        decreaseD: "-15",
        valueAddT: "10",
        paymentP: "نقدی",
        attrs: { suction: "1/2", discharge: "3/8", heater: "هیتر سوکتی 27 وات", oil: "روغن معدنی 160P", modelCode: "MT18JA4BVE", phase: "3", hp: "1.5" },
        inquiries: [
          { supplier: "صابکوتک", listPrice: 1484600000, buyPrice: 1147190909, increaseL: "", decreaseD: "-15", valueAddT: "10", paymentP: "نقدی" },
          { supplier: "آسه تجارت", listPrice: 0, buyPrice: 0, increaseL: "", decreaseD: "-15", valueAddT: "10", paymentP: "نقدی" },
        ],
      },
      {
        code: "1110703",
        title: "کمپرسور منیروپ تک فاز MT22 دانفوس",
        unit: "دستگاه",
        stock: "0",
        listPrice: 1578200000,
        decreaseD: "-15",
        valueAddT: "10",
        paymentP: "نقدی",
        attrs: { suction: "1/2", discharge: "3/8", heater: "هیتر سوکتی 27 وات", oil: "روغن معدنی 160P", modelCode: "MT22JC5PVE", phase: "1", hp: "1.8" },
        inquiries: [
          { supplier: "صابکوتک", listPrice: 1578200000, buyPrice: 1219518182, increaseL: "", decreaseD: "-15", valueAddT: "10", paymentP: "نقدی" },
          { supplier: "آسه تجارت", listPrice: 991830000, buyPrice: 912483600, increaseL: "", decreaseD: "-12", valueAddT: "8", paymentP: "یک ماهه" },
        ],
      },
      {
        code: "1110705",
        title: "کمپرسور منیروپ تک فاز MT28 دانفوس",
        unit: "دستگاه",
        stock: "0",
        listPrice: 1599000000,
        decreaseD: "-15",
        valueAddT: "10",
        paymentP: "نقدی",
        attrs: { suction: "1/2", discharge: "3/8", heater: "هیتر سوکتی 27 وات", oil: "روغن معدنی 160P", modelCode: "MT28JE5PVE", phase: "1", hp: "2.3" },
        inquiries: [
          { supplier: "صابکوتک", listPrice: 1599000000, buyPrice: 1235590909, increaseL: "", decreaseD: "-15", valueAddT: "10", paymentP: "نقدی" },
          { supplier: "آسه تجارت", listPrice: 1035330000, buyPrice: 952503600, increaseL: "", decreaseD: "-14", valueAddT: "9", paymentP: "نقدی" },
        ],
      },
    ],
  },
};

const PRODUCT_TYPES = [
  {
    id: "mt-danfoss",
    name: "کمپرسور MT دانفوس",
    source: "MT دانفوس sheet",
    hierarchyDefaults: ["کمپرسور", "منیروپ MT / MTZ / NTZ", "دانفوس"],
    attributes: [
      { id: "suction", label: "مکش (inch)", type: "text" },
      { id: "discharge", label: "دهش (inch)", type: "text" },
      { id: "heater", label: "هیتر", type: "text" },
      { id: "oil", label: "نوع روغن", type: "text" },
      { id: "modelCode", label: "کد مدل", type: "text" },
      { id: "phase", label: "فاز", type: "text" },
      { id: "hp", label: "توان (اسب)", type: "number" },
      { id: "valve", label: "مدل شیر", type: "text" },
      { id: "tempRange", label: "محدوده دمایی", type: "text" },
      { id: "shType", label: "ShType", type: "text" },
    ],
  },
  {
    id: "mcb-siemens",
    name: "کلید مینیاتوری (MCB) زیمنس",
    source: "Total_Goods",
    hierarchyDefaults: ["برق", "تجهیزات حفاظتی و فرمان", "کلید مینیاتوری (MCB)", "زیمنس"],
    attributes: [
      { id: "ampere", label: "آمپر (A)", type: "number" },
      { id: "breaking", label: "قدرت قطع (kA)", type: "number" },
      { id: "tripType", label: "تیپ", type: "text" },
      { id: "origin", label: "محل ساخت", type: "text" },
      { id: "weight", label: "وزن (kg)", type: "number" },
    ],
  },
];

async function clearAll() {
  await query(`
    TRUNCATE inquiries, products, sku_sheets, category_nodes, categories, domains,
             product_type_attributes, product_types, suppliers, brands, units, payment_terms
    RESTART IDENTITY CASCADE
  `);
}

async function seed() {
  await clearAll();

  await query(`INSERT INTO domains (id, code, title) VALUES ($1,$2,$3), ($4,$5,$6)`, [
    "dom-comp", "", "کمپرسور",
    "dom-elec", "", "برق",
  ]);

  for (const name of ["دستگاه", "عدد", "بسته", "متر"]) {
    await query(`INSERT INTO units (id, name) VALUES ($1,$2)`, [uid("u"), name]);
  }
  for (const name of ["نقدی", "یک ماهه", "دو هفته‌ای", "سه ماهه", "سایر"]) {
    await query(`INSERT INTO payment_terms (id, name) VALUES ($1,$2)`, [uid("pay"), name]);
  }
  for (const name of ["دانفوس", "کوپلند", "بیتزر", "زیمنس", "رفکامپ", "منیروپ"]) {
    await query(`INSERT INTO brands (id, name) VALUES ($1,$2)`, [uid("br"), name]);
  }

  for (const t of PRODUCT_TYPES) {
    await query(
      `INSERT INTO product_types (id, name, source, hierarchy_defaults) VALUES ($1,$2,$3,$4)`,
      [t.id, t.name, t.source, JSON.stringify(t.hierarchyDefaults)]
    );
    for (let i = 0; i < t.attributes.length; i++) {
      const a = t.attributes[i];
      await query(
        `INSERT INTO product_type_attributes (id, type_id, attr_key, label, data_type, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [uid("attr"), t.id, a.id, a.label, a.type || "text", i]
      );
    }
  }

  const supplierNames = new Set(["صابکوتک", "آسه تجارت"]);
  Object.values(SKU_SHEETS).forEach((sh) => {
    sh.products.forEach((p) => p.inquiries.forEach((q) => supplierNames.add(q.supplier)));
  });
  const supplierIds = {};
  for (const name of supplierNames) {
    const id = uid("sup");
    supplierIds[name] = id;
    await query(
      `INSERT INTO suppliers (id, name, payment_default) VALUES ($1,$2,'نقدی')`,
      [id, name]
    );
  }

  let sort = 0;
  for (const cat of PLIST_CATEGORIES) {
    await query(
      `INSERT INTO categories (id, domain_id, domain, code, title, sort_order)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [cat.id, "dom-comp", cat.domain || "کمپرسور", cat.code, cat.title, sort++]
    );
    let famSort = 0;
    for (const f of cat.families) {
      await query(
        `INSERT INTO category_nodes
           (id, category_id, parent_id, code, name, discount, increase_l, value_add_t, payment_p, best_supplier, sku_sheet, updated_label, sort_order)
         VALUES ($1,$2,NULL,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          f.id, cat.id, f.code, f.title, f.decreaseD || "", f.increaseL || "",
          f.valueAddT || "", f.paymentP || "نقدی", f.bestSupplier || "", f.skuSheet,
          f.updated || "", famSort++,
        ]
      );
      if (f.skuSheet) {
        await query(
          `INSERT INTO sku_sheets (id, family_code, family_title, product_type_id)
           VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING`,
          [f.skuSheet, f.code, f.title, f.skuSheet === "mt-danfoss" ? "mt-danfoss" : null]
        );
      }
    }
  }

  for (const [sheetId, sheet] of Object.entries(SKU_SHEETS)) {
    await query(
      `INSERT INTO sku_sheets (id, family_code, family_title, product_type_id)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (id) DO UPDATE SET
         family_code = EXCLUDED.family_code,
         family_title = EXCLUDED.family_title,
         product_type_id = EXCLUDED.product_type_id`,
      [sheetId, sheet.familyCode, sheet.familyTitle, sheetId === "mt-danfoss" ? "mt-danfoss" : null]
    );

    for (const p of sheet.products) {
      const productId = uid("prod");
      const brand = p.title.includes("دانفوس") ? "دانفوس" : "";
      await query(
        `INSERT INTO products
           (id, code, title, sheet_id, category_node_id, product_type_id, unit_name, brand_name,
            stock, list_price, decrease_d, value_add_t, payment_p, attrs)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          productId, p.code, p.title, sheetId, sheet.familyCode,
          sheetId === "mt-danfoss" ? "mt-danfoss" : null,
          p.unit || "دستگاه", brand, p.stock || "0", p.listPrice || 0,
          p.decreaseD || "", p.valueAddT || "", p.paymentP || "نقدی",
          JSON.stringify(p.attrs || {}),
        ]
      );
      for (const q of p.inquiries || []) {
        await query(
          `INSERT INTO inquiries
             (id, product_id, supplier_id, supplier_name, list_price, buy_price, increase_l, decrease_d, value_add_t, payment_p)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            uid("inq"), productId, supplierIds[q.supplier] || null, q.supplier,
            q.listPrice || 0, q.buyPrice || 0, q.increaseL || "", q.decreaseD || "",
            q.valueAddT || "", q.paymentP || "نقدی",
          ]
        );
      }
    }
  }

  const stats = await query(`
    SELECT
      (SELECT COUNT(*) FROM categories) AS categories,
      (SELECT COUNT(*) FROM category_nodes) AS nodes,
      (SELECT COUNT(*) FROM products) AS products,
      (SELECT COUNT(*) FROM inquiries) AS inquiries,
      (SELECT COUNT(*) FROM suppliers) AS suppliers
  `);
  console.log("Seed complete:", stats.rows[0]);
}

seed()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => pool.end());
