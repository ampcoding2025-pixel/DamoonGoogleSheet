/**
 * Shared schema between Total_Goods (MCB) and family sheets (MT دانفوس).
 * Core is fixed; typeAttributes are defined per product-type at runtime.
 */

export const ROLES = {
  master: { key: "master", label: "Master", fa: "مدیر کاتالوگ", color: "var(--role-master)", access: "write" },
  tech: { key: "tech", label: "Tech", fa: "فنی", color: "var(--role-tech)", access: "write" },
  L: { key: "L", label: "L", fa: "نقش افزایش", color: "var(--role-l)", access: "write" },
  D: { key: "D", label: "D-", fa: "نقش کاهش", color: "var(--role-d)", access: "write" },
  T: { key: "T", label: "T", fa: "نقش ارزش‌افزوده", color: "var(--role-t)", access: "write" },
  P: { key: "P", label: "P", fa: "نقش پرداخت", color: "var(--role-p)", access: "write" },
  supplier: { key: "supplier", label: "Supplier", fa: "تأمین‌کننده", color: "var(--role-sup)", access: "write" },
  stock: { key: "stock", label: "Stock", fa: "موجودی", color: "var(--role-stock)", access: "read" },
};

/** Fields that every product has — same in Total_Goods & MT دانفوس */
export const CORE_FIELDS = [
  { id: "code", label: "کد کالا", role: "master", type: "text", required: true },
  { id: "title", label: "شرح / نام محصول", role: "master", type: "text", required: true },
  { id: "unit", label: "واحد", role: "master", type: "text", required: true },
  { id: "brand", label: "برند", role: "master", type: "text" },
  { id: "partNumber", label: "پارت‌نامبر / کد سازنده", role: "master", type: "text" },
  { id: "listPrice", label: "قیمت لیست", role: "master", type: "number" },
  { id: "buyPrice", label: "قیمت خرید", role: "supplier", type: "number" },
  { id: "increaseL", label: "٪ افزایش L", role: "L", type: "number" },
  { id: "decreaseD", label: "٪ کاهش D-", role: "D", type: "number" },
  { id: "valueAddT", label: "٪ ارزش‌افزوده T", role: "T", type: "number" },
  { id: "coefficientT", label: "ضریب T", role: "T", type: "number" },
  { id: "paymentP", label: "شرایط پرداخت P", role: "P", type: "select", options: ["نقدی", "یک ماهه", "دو هفته‌ای", "سه ماهه", "سایر"] },
  { id: "supplierPayment", label: "شرایط پرداخت به تأمین‌کننده", role: "supplier", type: "text" },
  { id: "stock", label: "موجودی", role: "stock", type: "text", readonly: true },
];

/** Seed product types learned from sheets — editable in UI without code */
export function seedProductTypes() {
  return [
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
}

export function emptyProduct(type) {
  const values = {};
  CORE_FIELDS.forEach((f) => {
    values[f.id] = f.id === "stock" ? "از سپیدار (فقط خواندنی)" : f.id === "unit" ? "دستگاه" : "";
  });
  (type?.attributes || []).forEach((a) => { values[`attr:${a.id}`] = ""; });
  return {
    typeId: type?.id || "",
    hierarchy: (type?.hierarchyDefaults || ["سطح ۱"]).map((name) => ({ name })),
    suppliers: [{
      name: "",
      listPrice: "",
      buyPrice: "",
      note: "",
      increaseL: "",
      decreaseD: "",
      valueAddT: "",
      paymentP: "نقدی",
    }],
    substitutes: [""],
    values,
  };
}

export const WORKFLOW_STEPS = [
  {
    id: "type",
    role: ROLES.master,
    title: "نوع محصول",
    guidance: "نوع را انتخاب کنید یا نوع جدید بسازید. مشخصات اختصاصی همان نوع را اینجا تعریف می‌کنید — برای محصول ناشناخته نیازی به تغییر کد نیست.",
  },
  {
    id: "master",
    role: ROLES.master,
    title: "مشخصات محصول",
    guidance: "کد، نام، واحد، برند و قیمت لیست محصول را اینجا وارد کنید — بدون دسته‌بندی.",
  },
  {
    id: "category",
    role: ROLES.master,
    title: "تعریف دسته بندی محصول",
    guidance: "هایِرَکی نامحدود: هر سطح یک دسته است (مثلاً کمپرسور › منیروپ › دانفوس). سطح اضافه/حذف کنید تا مسیر دسته‌بندی محصول مشخص شود.",
  },
  {
    id: "tech",
    role: ROLES.tech,
    title: "مشخصات اختصاصی نوع",
    guidance: "فیلدها از تعریف نوع می‌آیند: برای MCB آمپر/تیپ، برای MT مکش/دهش/روغن و … — یا فیلد جدید به نوع اضافه کنید.",
  },
  {
    id: "supplier",
    role: ROLES.supplier,
    title: "استعلام تأمین‌کننده",
    guidance: "هر ردیف یک استعلام است. فلش را باز کنید تا ٪ افزایش L، ٪ کاهش D-، ٪ ارزش‌افزوده T و شرایط پرداخت P همان تأمین‌کننده را ببینید و ویرایش کنید.",
  },
  {
    id: "stock",
    role: ROLES.stock,
    title: "موجودی",
    guidance: "در هر دو شیت موجود است — فقط خواندنی از سپیدار.",
  },
];
