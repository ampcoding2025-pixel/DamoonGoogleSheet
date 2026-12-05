"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { catalogApi } from "./api";
import type { AdminStats, Catalog, Category, Product } from "./types";

type CatalogContextValue = {
  catalog: Catalog | null;
  stats: AdminStats | null;
  loading: boolean;
  error: string | null;
  online: boolean;
  refresh: () => Promise<void>;
  listProducts: () => Product[];
  getCategory: (id: string) => Category | null;
};

const CatalogContext = createContext<CatalogContextValue | null>(null);

const emptyStats = (): AdminStats => ({
  categories: 0,
  families: 0,
  products: 0,
  suppliers: 0,
  brands: 0,
  types: 0,
  units: 0,
  payments: 0,
});

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      await catalogApi.health();
      setOnline(true);
      const [c, s] = await Promise.all([catalogApi.getCatalog(), catalogApi.getStats()]);
      setCatalog(c);
      setStats(s);
    } catch (err) {
      setOnline(false);
      setError(err instanceof Error ? err.message : "API unavailable");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      catalog,
      stats: stats || (catalog
        ? {
            categories: catalog.categories.length,
            families: catalog.categories.reduce((n, c) => n + (c.families?.length || 0), 0),
            products: Object.values(catalog.skuSheets).reduce(
              (n, sh) => n + (sh.products?.length || 0),
              0
            ),
            suppliers: catalog.suppliers.length,
            brands: catalog.brands.length,
            types: catalog.productTypes.length,
            units: catalog.units.length,
            payments: catalog.paymentTerms.length,
          }
        : emptyStats()),
      loading,
      error,
      online,
      refresh,
      listProducts: () => {
        if (!catalog) return [];
        const rows: Product[] = [];
        Object.entries(catalog.skuSheets).forEach(([sheetId, sheet]) => {
          (sheet.products || []).forEach((p) => {
            rows.push({
              ...p,
              sheetId,
              familyCode: sheet.familyCode,
              familyTitle: sheet.familyTitle,
            });
          });
        });
        return rows;
      },
      getCategory: (id) => catalog?.categories.find((c) => c.id === id) || null,
    }),
    [catalog, stats, loading, error, online, refresh]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used within CatalogProvider");
  return ctx;
}
