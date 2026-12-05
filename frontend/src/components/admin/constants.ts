import type { AdminSection } from "@/features/catalog/types";

export const SECTIONS: {
  id: AdminSection;
  title: string;
  key: keyof import("@/features/catalog/types").AdminStats | null;
  icon: string;
}[] = [
  { id: "overview", title: "پیشخوان", key: null, icon: "home" },
  { id: "categories", title: "دسته‌بندی‌ها", key: "categories", icon: "folder" },
  { id: "families", title: "خانواده‌ها", key: "families", icon: "layers" },
  { id: "products", title: "محصولات", key: "products", icon: "box" },
  { id: "suppliers", title: "تأمین‌کنندگان", key: "suppliers", icon: "truck" },
  { id: "brands", title: "برندها", key: "brands", icon: "tag" },
  { id: "types", title: "انواع محصول", key: "types", icon: "schema" },
  { id: "units", title: "واحدها", key: "units", icon: "unit" },
  { id: "payments", title: "شرایط پرداخت", key: "payments", icon: "pay" },
];
