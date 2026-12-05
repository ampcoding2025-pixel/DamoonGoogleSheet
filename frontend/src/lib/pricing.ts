/**
 * PLIST / family pricing roles (from Damoon sheets).
 *
 * On PLIST rows, L / D- / T / P are family-level commercial terms
 * (usually copied from the winning supplier on the detail sheet) — not live formulas per cell.
 *
 * On SKU / inquiry rows, buy price for the primary (صابکوتک-style) quote matches:
 *   buyPrice = listPrice × (1 + D/100) / (1 + T/100)
 * where D is negative for a discount (e.g. -15) and T is value-add % (e.g. 10).
 *
 * Inverse (derive list from buy):
 *   listPrice = buyPrice × (1 + T/100) / (1 + D/100)
 *
 * L (% افزایش) is an optional uplift; when set, selling-side markup is often applied as:
 *   sell ≈ buy × (1 + L/100)   (sheet-dependent; often blank on PLIST)
 *
 * P is payment terms text (نقدی, یک ماهه, …) — no numeric transform.
 */

export function parsePercent(v: string | number | null | undefined): number | null {
  if (v == null || v === "") return null;
  const n = Number(String(v).replace("%", "").trim());
  return Number.isFinite(n) ? n : null;
}

/** buy = list * (1 + D/100) / (1 + T/100) */
export function buyFromList(listPrice: number, decreaseD: string | number, valueAddT: string | number) {
  const d = parsePercent(decreaseD) ?? 0;
  const t = parsePercent(valueAddT) ?? 0;
  const denom = 1 + t / 100;
  if (!listPrice || denom === 0) return 0;
  return (listPrice * (1 + d / 100)) / denom;
}

/** list = buy * (1 + T/100) / (1 + D/100) */
export function listFromBuy(buyPrice: number, decreaseD: string | number, valueAddT: string | number) {
  const d = parsePercent(decreaseD) ?? 0;
  const t = parsePercent(valueAddT) ?? 0;
  const denom = 1 + d / 100;
  if (!buyPrice || denom === 0) return 0;
  return (buyPrice * (1 + t / 100)) / denom;
}

export function applyIncreaseL(base: number, increaseL: string | number) {
  const l = parsePercent(increaseL) ?? 0;
  return base * (1 + l / 100);
}

export const PRICING_HINT_FA =
  "خرید ≈ لیست × (۱ + D%/۱۰۰) ÷ (۱ + T%/۱۰۰) · P شرایط پرداخت · L افزایش اختیاری روی خرید";
