export function formatMoney(n: number | string | null | undefined) {
  const v = n == null || n === "" || Number(n) === 0 ? null : Number(n);
  if (v == null) return "—";
  return new Intl.NumberFormat("fa-IR").format(v);
}

export const HIERARCHY_LEVEL_LABELS = [
  "دسته اصلی",
  "زیر دسته",
  "گروه محصول",
  "زیر گروه ۲",
  "زیر گروه ۳",
];

export function hierarchyLevelLabel(depth: number) {
  return HIERARCHY_LEVEL_LABELS[depth] || `سطح ${depth + 1}`;
}
