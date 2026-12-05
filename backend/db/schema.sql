-- Alipoor / Damoon catalog schema
-- Derived from PLIST_Compressor, PLIST_Protective, Total_Goods, MT_Danfoss sheets

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Lookup tables
CREATE TABLE IF NOT EXISTS brands (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE,
  note          TEXT NOT NULL DEFAULT '',
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS units (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_terms (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS suppliers (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL UNIQUE,
  contact         TEXT NOT NULL DEFAULT '',
  payment_default TEXT NOT NULL DEFAULT 'نقدی',
  note            TEXT NOT NULL DEFAULT '',
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Product types (MT دانفوس, MCB زیمنس, …) with dynamic type attributes
CREATE TABLE IF NOT EXISTS product_types (
  id                   TEXT PRIMARY KEY,
  name                 TEXT NOT NULL,
  source               TEXT NOT NULL DEFAULT 'admin',
  hierarchy_defaults   JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_type_attributes (
  id            TEXT PRIMARY KEY,
  type_id       TEXT NOT NULL REFERENCES product_types(id) ON DELETE CASCADE,
  attr_key      TEXT NOT NULL,
  label         TEXT NOT NULL,
  data_type     TEXT NOT NULL DEFAULT 'text',
  sort_order    INT NOT NULL DEFAULT 0,
  UNIQUE (type_id, attr_key)
);

-- Domains = top PLIST sheet roots (کمپرسور, تجهیزات حفاظتی و فرمان / برق)
CREATE TABLE IF NOT EXISTS domains (
  id            TEXT PRIMARY KEY,
  code          TEXT NOT NULL DEFAULT '',
  title         TEXT NOT NULL UNIQUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Mid-level PLIST categories under a domain (منیروپ, اسکرال, …)
CREATE TABLE IF NOT EXISTS categories (
  id            TEXT PRIMARY KEY,
  domain_id     TEXT REFERENCES domains(id) ON DELETE SET NULL,
  domain        TEXT NOT NULL DEFAULT 'کمپرسور',
  code          TEXT NOT NULL DEFAULT '',
  title         TEXT NOT NULL,
  discount      TEXT NOT NULL DEFAULT '',
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Unlimited hierarchy under a category (adjacency list)
-- Leaves act as "families" (e.g. منیروپ MT دانفوس = 11107)
CREATE TABLE IF NOT EXISTS category_nodes (
  id              TEXT PRIMARY KEY,
  category_id     TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  parent_id       TEXT REFERENCES category_nodes(id) ON DELETE CASCADE,
  code            TEXT NOT NULL DEFAULT '',
  name            TEXT NOT NULL,
  discount        TEXT NOT NULL DEFAULT '',
  increase_l      TEXT NOT NULL DEFAULT '',
  value_add_t     TEXT NOT NULL DEFAULT '',
  payment_p       TEXT NOT NULL DEFAULT 'نقدی',
  best_supplier   TEXT NOT NULL DEFAULT '',
  sku_sheet       TEXT,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order      INT NOT NULL DEFAULT 0,
  updated_label   TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_category_nodes_category ON category_nodes(category_id);
CREATE INDEX IF NOT EXISTS idx_category_nodes_parent ON category_nodes(parent_id);

-- SKU sheets bucket (logical group of products for a family leaf)
CREATE TABLE IF NOT EXISTS sku_sheets (
  id              TEXT PRIMARY KEY,
  family_code     TEXT NOT NULL DEFAULT '',
  family_title    TEXT NOT NULL DEFAULT '',
  product_type_id TEXT REFERENCES product_types(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Products / SKUs
CREATE TABLE IF NOT EXISTS products (
  id              TEXT PRIMARY KEY,
  code            TEXT NOT NULL UNIQUE,
  title           TEXT NOT NULL DEFAULT '',
  sheet_id        TEXT REFERENCES sku_sheets(id) ON DELETE SET NULL,
  category_node_id TEXT REFERENCES category_nodes(id) ON DELETE SET NULL,
  product_type_id TEXT REFERENCES product_types(id) ON DELETE SET NULL,
  unit_id         TEXT REFERENCES units(id) ON DELETE SET NULL,
  unit_name       TEXT NOT NULL DEFAULT 'دستگاه',
  brand_id        TEXT REFERENCES brands(id) ON DELETE SET NULL,
  brand_name      TEXT NOT NULL DEFAULT '',
  stock           TEXT NOT NULL DEFAULT '0',
  list_price      NUMERIC(18, 0) NOT NULL DEFAULT 0,
  increase_l      TEXT NOT NULL DEFAULT '',
  decrease_d      TEXT NOT NULL DEFAULT '',
  value_add_t     TEXT NOT NULL DEFAULT '',
  payment_p       TEXT NOT NULL DEFAULT 'نقدی',
  attrs           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_sheet ON products(sheet_id);
CREATE INDEX IF NOT EXISTS idx_products_node ON products(category_node_id);

-- Supplier inquiries / quotes per product (L / D- / T / P live here)
CREATE TABLE IF NOT EXISTS inquiries (
  id              TEXT PRIMARY KEY,
  product_id      TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supplier_id     TEXT REFERENCES suppliers(id) ON DELETE SET NULL,
  supplier_name   TEXT NOT NULL DEFAULT '',
  list_price      NUMERIC(18, 0) NOT NULL DEFAULT 0,
  buy_price       NUMERIC(18, 0) NOT NULL DEFAULT 0,
  increase_l      TEXT NOT NULL DEFAULT '',
  decrease_d      TEXT NOT NULL DEFAULT '',
  value_add_t     TEXT NOT NULL DEFAULT '',
  payment_p       TEXT NOT NULL DEFAULT 'نقدی',
  note            TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_product ON inquiries(product_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_inquiries_product_supplier
  ON inquiries (product_id, supplier_name)
  WHERE supplier_name <> '';
