export type TreeNode = {
  id: string;
  name: string;
  code: string;
  discount: string;
  active: boolean;
  children: TreeNode[];
};

export type Family = {
  id: string;
  code: string;
  title: string;
  increaseL: string;
  decreaseD: string;
  valueAddT: string;
  paymentP: string;
  bestSupplier: string;
  skuSheet: string | null;
  updated: string;
  active?: boolean;
};

export type Category = {
  id: string;
  code: string;
  title: string;
  domain: string;
  discount: string;
  active: boolean;
  tree: TreeNode[];
  families: Family[];
};

export type Inquiry = {
  supplier: string;
  listPrice: number;
  buyPrice: number;
  increaseL: string;
  decreaseD: string;
  valueAddT: string;
  paymentP: string;
  note?: string;
};

export type Product = {
  code: string;
  title: string;
  unit: string;
  brand: string;
  stock: string;
  listPrice: number;
  decreaseD: string;
  valueAddT: string;
  paymentP: string;
  attrs: Record<string, string>;
  inquiries: Inquiry[];
  sheetId?: string;
  familyCode?: string;
  familyTitle?: string;
};

export type SkuSheet = {
  familyCode: string;
  familyTitle: string;
  typeAttributes: { id: string; label: string }[];
  products: Product[];
};

export type Supplier = {
  id: string;
  name: string;
  contact: string;
  paymentDefault: string;
  note: string;
  active: boolean;
};

export type Brand = {
  id: string;
  name: string;
  note: string;
  active: boolean;
};

export type ProductType = {
  id: string;
  name: string;
  source: string;
  hierarchyDefaults: string[];
  attributes: { id: string; label: string; type?: string }[];
};

export type NamedItem = { id: string; name: string };

export type Catalog = {
  version: number;
  categories: Category[];
  skuSheets: Record<string, SkuSheet>;
  suppliers: Supplier[];
  brands: Brand[];
  productTypes: ProductType[];
  units: NamedItem[];
  paymentTerms: NamedItem[];
};

export type AdminStats = {
  categories: number;
  families: number;
  products: number;
  suppliers: number;
  brands: number;
  types: number;
  units: number;
  payments: number;
};

export type AdminSection =
  | "overview"
  | "categories"
  | "families"
  | "products"
  | "suppliers"
  | "brands"
  | "types"
  | "units"
  | "payments";
