/**
 * Local data from exported Google Sheets (PLIST_Compressor + MT دانفوس).
 */

export const PLIST_CATEGORIES = [
  {
    id: "cat-maneu",
    code: "107 ~ 109",
    title: "منیروپ MT / MTZ / NTZ",
    families: [
      {
        id: "11107",
        code: "11107",
        title: "منیروپ MT دانفوس",
        increaseL: "",
        decreaseD: "-15.0",
        valueAddT: "10",
        paymentP: "نقدی",
        bestSupplier: "صابکوتک",
        skuSheet: "mt-danfoss",
        updated: "امروز - 13:54",
      },
      {
        id: "11108",
        code: "11108",
        title: "منیروپ MTZ دانفوس",
        increaseL: "",
        decreaseD: "-15.0",
        valueAddT: "10",
        paymentP: "نقدی",
        bestSupplier: "صابکوتک",
        skuSheet: null,
        updated: "10 روز قبل",
      },
      {
        id: "11109",
        code: "11109",
        title: "منیروپ NTZ دانفوس",
        increaseL: "",
        decreaseD: "-15.0",
        valueAddT: "10",
        paymentP: "نقدی",
        bestSupplier: "صابکوتک",
        skuSheet: null,
        updated: "23 روز قبل",
      },
    ],
  },
  {
    id: "cat-scroll",
    code: "100",
    title: "اسکرال",
    families: [
      {
        id: "11100",
        code: "11100",
        title: "اسکرال دانفوس",
        increaseL: "",
        decreaseD: "-8.0",
        valueAddT: "",
        paymentP: "نقدی",
        bestSupplier: "آسه تجارت",
        skuSheet: null,
        updated: "2 روز قبل",
      },
      {
        id: "12100",
        code: "12100",
        title: "اسکرال کوپلند",
        increaseL: "",
        decreaseD: "-13",
        valueAddT: "",
        paymentP: "نقدی",
        bestSupplier: "آسه تجارت",
        skuSheet: null,
        updated: "2 روز قبل",
      },
      {
        id: "11121",
        code: "11121",
        title: "اسکرال MLZ دانفوس",
        increaseL: "",
        decreaseD: "",
        valueAddT: "10",
        paymentP: "نقدی",
        bestSupplier: "صابکوتک",
        skuSheet: null,
        updated: "155 روز قبل",
      },
      {
        id: "10100",
        code: "10100",
        title: "اسکرال بیتزر",
        increaseL: "",
        decreaseD: "",
        valueAddT: "",
        paymentP: "",
        bestSupplier: "",
        skuSheet: null,
        updated: "",
      },
    ],
  },
  {
    id: "cat-semi",
    code: "101 - 102",
    title: "سمی هرمتیک پیستونی / تسمه ای",
    families: [
      {
        id: "10101",
        code: "10101",
        title: "سمی هرمتیک پیستونی بیتزر",
        increaseL: "",
        decreaseD: "-23.0",
        valueAddT: "",
        paymentP: "نقدی",
        bestSupplier: "آسه تجارت",
        skuSheet: null,
        updated: "2 روز قبل",
      },
      {
        id: "41101",
        code: "41101",
        title: "سمی هرمتیک رفکامپ",
        increaseL: "",
        decreaseD: "-25",
        valueAddT: "10",
        paymentP: "یک ماهه",
        bestSupplier: "صابکوتک",
        skuSheet: null,
        updated: "15 روز قبل",
      },
    ],
  },
  {
    id: "cat-screw",
    code: "103",
    title: "کامپکت اسکرو",
    families: [
      {
        id: "10103",
        code: "10103",
        title: "کامپکت اسکرو بیتزر",
        increaseL: "",
        decreaseD: "-23.0",
        valueAddT: "",
        paymentP: "نقدی",
        bestSupplier: "آسه تجارت",
        skuSheet: null,
        updated: "2 روز قبل",
      },
    ],
  },
];

/** SKUs from MT دانفوس sheet with supplier inquiry quotes */
export const SKU_SHEETS = {
  "mt-danfoss": {
    familyCode: "11107",
    familyTitle: "منیروپ MT دانفوس",
    typeAttributes: [
      { id: "suction", label: "مکش (inch)" },
      { id: "discharge", label: "دهش (inch)" },
      { id: "heater", label: "هیتر" },
      { id: "oil", label: "نوع روغن" },
      { id: "modelCode", label: "کد مدل" },
      { id: "phase", label: "فاز" },
      { id: "hp", label: "توان (اسب)" },
    ],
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
        attrs: {
          suction: "1/2",
          discharge: "3/8",
          heater: "هیتر سوکتی 27 وات",
          oil: "روغن معدنی 160P",
          modelCode: "MT18JA5CVE",
          phase: "1",
          hp: "1.5",
        },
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
        attrs: {
          suction: "1/2",
          discharge: "3/8",
          heater: "هیتر سوکتی 27 وات",
          oil: "روغن معدنی 160P",
          modelCode: "MT18JA4BVE",
          phase: "3",
          hp: "1.5",
        },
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
        attrs: {
          suction: "1/2",
          discharge: "3/8",
          heater: "هیتر سوکتی 27 وات",
          oil: "روغن معدنی 160P",
          modelCode: "MT22JC5PVE",
          phase: "1",
          hp: "1.8",
        },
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
        attrs: {
          suction: "1/2",
          discharge: "3/8",
          heater: "هیتر سوکتی 27 وات",
          oil: "روغن معدنی 160P",
          modelCode: "MT28JE5PVE",
          phase: "1",
          hp: "2.3",
        },
        inquiries: [
          { supplier: "صابکوتک", listPrice: 1599000000, buyPrice: 1235590909, increaseL: "", decreaseD: "-15", valueAddT: "10", paymentP: "نقدی" },
          { supplier: "آسه تجارت", listPrice: 1035330000, buyPrice: 952503600, increaseL: "", decreaseD: "-14", valueAddT: "9", paymentP: "نقدی" },
        ],
      },
    ],
  },
};

export function parseMoney(n) {
  if (n == null || n === "" || Number(n) === 0) return null;
  return Number(n);
}

export function formatMoney(n) {
  const v = parseMoney(n);
  if (v == null) return "—";
  return new Intl.NumberFormat("fa-IR").format(v);
}

/** Best = lowest positive buy price; fallback first named supplier */
export function pickBestInquiry(inquiries = []) {
  const valid = inquiries
    .map((q) => ({ ...q, buy: parseMoney(q.buyPrice) }))
    .filter((q) => q.supplier);
  const priced = valid.filter((q) => q.buy != null && q.buy > 0);
  if (priced.length) {
    return priced.reduce((a, b) => (a.buy <= b.buy ? a : b));
  }
  return valid[0] || null;
}
