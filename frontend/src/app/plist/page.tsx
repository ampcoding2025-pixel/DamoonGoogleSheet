"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { useCatalog } from "@/features/catalog/CatalogProvider";
import { formatMoney } from "@/lib/format";

export default function PlistPage() {
  const { catalog, loading, online, listProducts } = useCatalog();
  const [familyId, setFamilyId] = useState<string | null>(null);

  const families = useMemo(
    () =>
      catalog?.categories.flatMap((c) =>
        (c.families || []).map((f) => ({ ...f, categoryTitle: c.title, categoryId: c.id }))
      ) || [],
    [catalog]
  );

  const family = families.find((f) => f.id === familyId) || null;
  const sheet = family?.skuSheet ? catalog?.skuSheets[family.skuSheet] : null;
  const products = sheet?.products || listProducts().filter((p) => p.familyCode === family?.code);

  return (
    <div className="app-shell" style={{ minHeight: "100vh" }}>
      <SiteHeader homeHref="/" />
      <header className="topbar" style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <p className="brand-kicker" style={{ margin: 0, color: "#707EAE", fontSize: 13 }}>
            PLIST · {online ? "API" : "آفلاین"}
          </p>
          <h1 style={{ margin: "4px 0 0", fontSize: "1.35rem" }}>
            {family ? family.title : "لیست قیمت کمپرسور"}
          </h1>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {familyId ? (
            <button type="button" className="btn ghost" onClick={() => setFamilyId(null)}>
              بازگشت
            </button>
          ) : null}
          <Link href="/" className="btn primary">
            پنل مدیریت
          </Link>
        </div>
      </header>

      <main style={{ maxWidth: 1100, margin: "0 auto", padding: "16px 20px 40px" }}>
        {loading ? <p>در حال بارگذاری…</p> : null}

        {!familyId && (
          <div className="admin-card">
            <div className="admin-card-head">
              <h2 className="admin-card-title">خانواده‌های PLIST</h2>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>خانواده</th>
                    <th>دسته</th>
                    <th>کد</th>
                    <th>D-</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {families.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.title}</strong>
                      </td>
                      <td>{f.categoryTitle}</td>
                      <td className="mono">{f.code}</td>
                      <td>{f.decreaseD || "—"}</td>
                      <td>
                        <button type="button" className="btn sm primary" onClick={() => setFamilyId(f.id)}>
                          مشاهده
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {familyId && (
          <div className="admin-card">
            <div className="admin-card-head">
              <h2 className="admin-card-title">محصولات · {family?.title}</h2>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>کد</th>
                    <th>عنوان</th>
                    <th>قیمت لیست</th>
                    <th>موجودی</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.code}>
                      <td className="mono">{p.code}</td>
                      <td>{p.title}</td>
                      <td>{formatMoney(p.listPrice)}</td>
                      <td>{p.stock}</td>
                    </tr>
                  ))}
                  {!products.length ? (
                    <tr>
                      <td colSpan={4} className="empty-admin">
                        محصولی برای این خانواده ثبت نشده است.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
