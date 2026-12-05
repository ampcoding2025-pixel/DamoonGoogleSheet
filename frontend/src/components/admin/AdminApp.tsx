"use client";

import { FormEvent, useMemo, useState } from "react";
import { catalogApi } from "@/features/catalog/api";
import { useCatalog } from "@/features/catalog/CatalogProvider";
import type { AdminSection, Category, TreeNode } from "@/features/catalog/types";
import { formatMoney, hierarchyLevelLabel } from "@/lib/format";
import { PRICING_HINT_FA } from "@/lib/pricing";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Icon } from "@/components/ui/icons";
import { Modal } from "@/components/ui/Modal";
import { SECTIONS } from "./constants";

type ModalState = {
  title: string;
  fields: { name: string; label: string; value?: string; type?: string; required?: boolean; options?: { value: string; label: string }[] }[];
  onSubmit: (data: Record<string, string>) => Promise<void>;
} | null;

type TreeEdit = { categoryId: string; path: string[] } | null;

function walkPath(tree: TreeNode[], path: string[]) {
  let list = tree;
  const nodes: TreeNode[] = [];
  for (const id of path) {
    const node = list.find((n) => n.id === id);
    if (!node) break;
    nodes.push(node);
    list = node.children || [];
  }
  return { nodes, list: path.length ? nodes[nodes.length - 1]?.children || [] : tree };
}

export function AdminApp() {
  const { catalog, stats, loading, error, online, refresh, listProducts, getCategory } = useCatalog();
  const [section, setSection] = useState<AdminSection>("overview");
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [treeEdit, setTreeEdit] = useState<TreeEdit>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const match = (...parts: (string | undefined | null)[]) => {
    if (!query) return true;
    const q = query.toLowerCase();
    return parts.some((p) => String(p || "").toLowerCase().includes(q));
  };

  const run = async (fn: () => Promise<unknown>, ok = "ذخیره شد") => {
    try {
      await fn();
      await refresh();
      showToast(ok);
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    }
  };

  const openForm = (state: ModalState) => setModal(state);

  const onModalSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!modal) return;
    const fd = new FormData(e.currentTarget);
    const data = Object.fromEntries(fd.entries()) as Record<string, string>;
    await modal.onSubmit(data);
    setModal(null);
  };

  const products = useMemo(() => listProducts(), [listProducts, catalog]);

  const treeCat = treeEdit ? getCategory(treeEdit.categoryId) : null;
  const treeWalk = treeCat ? walkPath(treeCat.tree || [], treeEdit?.path || []) : null;

  const Nav = ({ mobile = false }: { mobile?: boolean }) => (
    <nav className="profile-menu" aria-label={mobile ? "منوی موبایل" : "منوی مدیریت"}>
      {SECTIONS.map((s) => (
        <button
          key={s.id}
          type="button"
          className={`profile-menu-item${section === s.id ? " active" : ""}`}
          onClick={() => {
            setSection(s.id);
            setQuery("");
            setTreeEdit(null);
          }}
        >
          <Icon name={s.icon} />
          <span>{s.title}</span>
          {s.key && stats ? <span className="nav-count">{stats[s.key]}</span> : null}
        </button>
      ))}
      <button
        type="button"
        className="profile-menu-item danger"
        onClick={() => {
          // No auth session yet — treat as leave admin / reset UI
          setSection("overview");
          setQuery("");
          setTreeEdit(null);
          showToast("Logged out");
          window.location.href = "/";
        }}
      >
        <span className="danger-icon">
          <Icon name="logout" />
        </span>
        <span>Logout</span>
      </button>
    </nav>
  );

  const panelShell = (
    title: string,
    hint: string,
    icon: string,
    onAdd: (() => void) | null,
    children: React.ReactNode
  ) => (
    <div className="admin-card">
      <div className="admin-card-head">
        <div>
          <h2 className="admin-card-title">
            <span className="icon">
              <Icon name={icon} />
            </span>
            {title}
          </h2>
          {hint ? <p className="admin-card-hint">{hint}</p> : null}
        </div>
        {onAdd ? (
          <button type="button" className="btn primary sm" onClick={onAdd}>
            + افزودن
          </button>
        ) : null}
      </div>
      <div className="panel-toolbar">
        <input
          type="search"
          placeholder="جستجو…"
          value={query}
          onChange={(e) => setQuery(e.target.value.trimStart())}
        />
      </div>
      <div className="admin-table-wrap">{children}</div>
    </div>
  );

  const renderOverview = () => {
    const categories = [...(catalog?.categories || [])].sort((a, b) => {
      const da = a.domain === "کمپرسور" ? 0 : 1;
      const db = b.domain === "کمپرسور" ? 0 : 1;
      if (da !== db) return da - db;
      return a.title.localeCompare(b.title, "fa");
    });

    return (
      <div className="plist-overview">
        <div className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2 className="admin-card-title">
                <span className="icon">
                  <Icon name="home" />
                </span>
                PLIST — لیست قیمت
              </h2>
              <p className="admin-card-hint">
                {online ? "داده از Postgres" : "آفلاین"}
                {error ? ` · ${error}` : ""} · {PRICING_HINT_FA}
              </p>
            </div>
            <button type="button" className="btn sm" onClick={() => void refresh()}>
              به‌روزرسانی
            </button>
          </div>
        </div>

        {!categories.length ? (
          <div className="admin-card">
            <div className="empty-admin">هنوز دسته‌ای ثبت نشده است</div>
          </div>
        ) : (
          categories.map((cat) => (
            <div className="admin-card" key={cat.id}>
              <div className="admin-card-head">
                <div>
                  <h2 className="admin-card-title">
                    <span className="icon">
                      <Icon name="folder" />
                    </span>
                    <span className="plist-cat-code mono">{cat.code || "—"}</span>
                    {cat.title}
                  </h2>
                  <p className="admin-card-hint">{cat.domain || "—"}</p>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  title="درخت دسته"
                  onClick={() => setTreeEdit({ categoryId: cat.id, path: [] })}
                >
                  <Icon name="tree" />
                </button>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>سر کد</th>
                      <th>عنوان</th>
                      <th>% افزایش L</th>
                      <th>% کاهش D-</th>
                      <th>% ارزش افزوده T</th>
                      <th>شرایط پرداخت P</th>
                      <th>تأمین‌کننده</th>
                      <th>به‌روزرسانی</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(cat.families || []).length === 0 ? (
                      <tr>
                        <td colSpan={8} className="empty-admin">
                          خانواده‌ای در این دسته نیست
                        </td>
                      </tr>
                    ) : (
                      (cat.families || []).map((f) => (
                        <tr key={f.id}>
                          <td className="mono">{f.code || "—"}</td>
                          <td>
                            <strong>{f.title || "—"}</strong>
                          </td>
                          <td>
                            <span className="role-mini l">{f.increaseL || "—"}</span>
                          </td>
                          <td>
                            <span className="role-mini d">{f.decreaseD || "—"}</span>
                          </td>
                          <td>
                            <span className="role-mini t">{f.valueAddT || "—"}</span>
                          </td>
                          <td>
                            <span className="role-mini p">{f.paymentP || "—"}</span>
                          </td>
                          <td>
                            {f.bestSupplier ? (
                              <span className="best-chip">{f.bestSupplier}</span>
                            ) : (
                              <span className="best-chip empty">بدون استعلام</span>
                            )}
                          </td>
                          <td className="muted-cell">{f.updated || "—"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>
    );
  };

  const renderCategories = () =>
    panelShell("دسته‌بندی‌ها", "دسته‌های میانی PLIST — آیکون درخت برای هایِرَکی", "folder", () => {
      openForm({
        title: "دسته جدید",
        fields: [
          { name: "title", label: "عنوان", required: true },
          { name: "code", label: "کد" },
          { name: "domain", label: "دامنه", value: "کمپرسور" },
        ],
        onSubmit: async (data) => {
          await run(() => catalogApi.upsertCategory(data));
        },
      });
    }, (
      <table className="admin-table">
        <thead>
          <tr>
            <th>عنوان</th>
            <th>کد</th>
            <th>دامنه</th>
            <th>درخت</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {(catalog?.categories || [])
            .filter((c) => match(c.title, c.code, c.domain))
            .map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.title}</strong>
                </td>
                <td className="mono">{c.code}</td>
                <td>{c.domain}</td>
                <td>
                  <button
                    type="button"
                    className="icon-btn"
                    title="درخت دسته"
                    onClick={() => setTreeEdit({ categoryId: c.id, path: [] })}
                  >
                    <Icon name="tree" />
                  </button>
                </td>
                <td>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() =>
                        openForm({
                          title: "ویرایش دسته",
                          fields: [
                            { name: "title", label: "عنوان", value: c.title, required: true },
                            { name: "code", label: "کد", value: c.code },
                            { name: "domain", label: "دامنه", value: c.domain },
                          ],
                          onSubmit: async (data) => {
                            await run(() => catalogApi.upsertCategory({ ...data, id: c.id }));
                          },
                        })
                      }
                    >
                      ویرایش
                    </button>
                    <button
                      type="button"
                      className="btn sm danger"
                      onClick={() => {
                        if (confirm("حذف دسته؟")) void run(() => catalogApi.deleteCategory(c.id), "حذف شد");
                      }}
                    >
                      حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    ));

  const renderFamilies = () => {
    const rows =
      catalog?.categories.flatMap((c) =>
        (c.families || []).map((f) => ({ ...f, categoryId: c.id, categoryTitle: c.title }))
      ) || [];
    return panelShell("خانواده‌ها", "برگ‌های درخت دسته (خانواده محصول)", "layers", null, (
      <table className="admin-table">
        <thead>
          <tr>
            <th>عنوان</th>
            <th>کد</th>
            <th>دسته</th>
            <th>D-</th>
            <th>تأمین‌کننده</th>
          </tr>
        </thead>
        <tbody>
          {rows
            .filter((f) => match(f.title, f.code, f.categoryTitle, f.bestSupplier))
            .map((f) => (
              <tr key={`${f.categoryId}-${f.id}`}>
                <td>
                  <strong>{f.title}</strong>
                </td>
                <td className="mono">{f.code}</td>
                <td>{f.categoryTitle}</td>
                <td>{f.decreaseD || "—"}</td>
                <td>{f.bestSupplier || "—"}</td>
              </tr>
            ))}
        </tbody>
      </table>
    ));
  };

  const renderProducts = () =>
    panelShell("محصولات", "SKUها از شیت‌های خانواده", "box", () => {
      const sheetId = Object.keys(catalog?.skuSheets || {})[0] || "mt-danfoss";
      openForm({
        title: "محصول جدید",
        fields: [
          { name: "code", label: "کد", required: true },
          { name: "title", label: "عنوان", required: true },
          { name: "unit", label: "واحد", value: "دستگاه" },
          { name: "listPrice", label: "قیمت لیست", type: "number" },
          { name: "sheetId", label: "شناسه شیت", value: sheetId },
        ],
        onSubmit: async (data) => {
          const { sheetId: sid, ...rest } = data;
          await run(() =>
            catalogApi.upsertProduct(sid || sheetId, {
              ...rest,
              listPrice: Number(rest.listPrice) || 0,
              inquiries: [],
              attrs: {},
            })
          );
        },
      });
    }, (
      <table className="admin-table">
        <thead>
          <tr>
            <th>کد</th>
            <th>عنوان</th>
            <th>قیمت</th>
            <th>شیت</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {products
            .filter((p) => match(p.code, p.title, p.sheetId, p.familyTitle))
            .map((p) => (
              <tr key={`${p.sheetId}-${p.code}`}>
                <td className="mono">{p.code}</td>
                <td>
                  <strong>{p.title}</strong>
                </td>
                <td>{formatMoney(p.listPrice)}</td>
                <td>{p.sheetId}</td>
                <td>
                  <button
                    type="button"
                    className="btn sm danger"
                    onClick={() => {
                      if (p.sheetId && confirm("حذف محصول؟")) {
                        void run(() => catalogApi.deleteProduct(p.sheetId!, p.code), "حذف شد");
                      }
                    }}
                  >
                    حذف
                  </button>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    ));

  const simpleNamedPanel = (
    _sectionId: AdminSection,
    title: string,
    icon: string,
    items: { id: string; name: string; extra?: string }[],
    upsert: (body: Record<string, unknown>) => Promise<unknown>,
    remove: (id: string) => Promise<unknown>
  ) =>
    panelShell(title, "", icon, () => {
      openForm({
        title: `${title} جدید`,
        fields: [{ name: "name", label: "نام", required: true }],
        onSubmit: async (data) => {
          await run(() => upsert(data));
        },
      });
    }, (
      <table className="admin-table">
        <thead>
          <tr>
            <th>نام</th>
            {items.some((i) => i.extra) ? <th></th> : null}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items
            .filter((i) => match(i.name, i.extra))
            .map((i) => (
              <tr key={i.id}>
                <td>
                  <strong>{i.name}</strong>
                  {i.extra ? <div className="muted-cell">{i.extra}</div> : null}
                </td>
                <td>
                  <div className="actions">
                    <button
                      type="button"
                      className="btn sm"
                      onClick={() =>
                        openForm({
                          title: `ویرایش ${title}`,
                          fields: [{ name: "name", label: "نام", value: i.name, required: true }],
                          onSubmit: async (data) => {
                            await run(() => upsert({ ...data, id: i.id }));
                          },
                        })
                      }
                    >
                      ویرایش
                    </button>
                    <button
                      type="button"
                      className="btn sm danger"
                      onClick={() => {
                        if (confirm("حذف؟")) void run(() => remove(i.id), "حذف شد");
                      }}
                    >
                      حذف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    ));

  const renderPanel = () => {
    if (loading) return <div className="empty-admin">در حال بارگذاری…</div>;
    switch (section) {
      case "overview":
        return renderOverview();
      case "categories":
        return renderCategories();
      case "families":
        return renderFamilies();
      case "products":
        return renderProducts();
      case "suppliers":
        return simpleNamedPanel(
          "suppliers",
          "تأمین‌کنندگان",
          "truck",
          (catalog?.suppliers || []).map((s) => ({ id: s.id, name: s.name, extra: s.paymentDefault })),
          (b) => catalogApi.upsertSupplier(b),
          (id) => catalogApi.deleteSupplier(id)
        );
      case "brands":
        return simpleNamedPanel(
          "brands",
          "برندها",
          "tag",
          (catalog?.brands || []).map((b) => ({ id: b.id, name: b.name })),
          (b) => catalogApi.upsertBrand(b),
          (id) => catalogApi.deleteBrand(id)
        );
      case "types":
        return simpleNamedPanel(
          "types",
          "انواع محصول",
          "schema",
          (catalog?.productTypes || []).map((t) => ({
            id: t.id,
            name: t.name,
            extra: t.source,
          })),
          (b) => catalogApi.upsertProductType({ ...b, attributes: [], hierarchyDefaults: [] }),
          (id) => catalogApi.deleteProductType(id)
        );
      case "units":
        return simpleNamedPanel(
          "units",
          "واحدها",
          "unit",
          (catalog?.units || []).map((u) => ({ id: u.id, name: u.name })),
          (b) => catalogApi.upsertUnit(b),
          (id) => catalogApi.deleteUnit(id)
        );
      case "payments":
        return simpleNamedPanel(
          "payments",
          "شرایط پرداخت",
          "pay",
          (catalog?.paymentTerms || []).map((p) => ({ id: p.id, name: p.name })),
          (b) => catalogApi.upsertPaymentTerm(b),
          (id) => catalogApi.deletePaymentTerm(id)
        );
      default:
        return null;
    }
  };

  return (
    <div className="admin-page">
      <SiteHeader />
      <main className="admin-page-main">
        <div className="admin-container">
          <aside className="profile-side" aria-label="منوی مدیریت">
            <div className="profile-avatar">
              <div className="profile-avatar-icon" aria-hidden>
                <Icon name="home" />
              </div>
              <div className="profile-avatar-meta min-w-0">
                <div className="eyebrow">هایپرصنعت</div>
                <div className="title">پنل مدیریت دامون</div>
                <div className="sub">{online ? "API آنلاین" : "API آفلاین"}</div>
              </div>
            </div>
            <Nav />
          </aside>

          <div className="admin-content">
            <div className="profile-side profile-side-mobile">
              <div className="profile-avatar">
                <div className="profile-avatar-icon" aria-hidden>
                  <Icon name="home" />
                </div>
                <div className="profile-avatar-meta">
                  <div className="eyebrow">هایپرصنعت</div>
                  <div className="title">پنل مدیریت دامون</div>
                </div>
              </div>
              <Nav mobile />
            </div>

            <section className="admin-stats">
              {[
                { label: "دسته‌بندی", value: stats?.categories ?? 0, icon: "folder", tone: "" },
                { label: "خانواده", value: stats?.families ?? 0, icon: "layers", tone: "tone-green" },
                { label: "محصول", value: stats?.products ?? 0, icon: "box", tone: "tone-orange" },
                { label: "تأمین‌کننده", value: stats?.suppliers ?? 0, icon: "truck", tone: "tone-red" },
              ].map((c) => (
                <div className="stat-card" key={c.label}>
                  <div className={`stat-card-icon ${c.tone}`}>
                    <Icon name={c.icon} />
                  </div>
                  <div className="min-w-0">
                    <div className="label">{c.label}</div>
                    <div className="value">
                      <strong>{c.value}</strong> مورد
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <section>{renderPanel()}</section>
          </div>
        </div>
      </main>

      <Modal open={!!modal} title={modal?.title || ""} onClose={() => setModal(null)} onSubmit={onModalSubmit}>
        <div className="form-grid">
          {modal?.fields.map((f) => (
            <div className="field" key={f.name}>
              <label htmlFor={f.name}>{f.label}</label>
              {f.options ? (
                <select id={f.name} name={f.name} defaultValue={f.value || ""} required={f.required}>
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={f.name}
                  name={f.name}
                  type={f.type || "text"}
                  defaultValue={f.value || ""}
                  required={f.required}
                />
              )}
            </div>
          ))}
        </div>
      </Modal>

      <Modal
        open={!!treeEdit && !!treeCat}
        title={treeCat ? `درخت دسته · ${treeCat.title}` : "درخت"}
        onClose={() => setTreeEdit(null)}
        wide
      >
        {treeCat && treeWalk && treeEdit && (
          <TreeEditor
            category={treeCat}
            path={treeEdit.path}
            nodes={treeWalk.list}
            pathNodes={treeWalk.nodes}
            onNavigate={(path) => setTreeEdit({ categoryId: treeCat.id, path })}
            onSaveMeta={async (discount, active) => {
              await run(() => catalogApi.setCategoryMeta(treeCat.id, { discount, active }));
            }}
            onAdd={async () => {
              const name = prompt("نام گره؟");
              if (!name) return;
              await run(() =>
                catalogApi.upsertTreeNode(treeCat.id, treeEdit.path, {
                  name,
                  code: "",
                  discount: "",
                  active: true,
                })
              );
            }}
            onDelete={async (nodeId) => {
              if (!confirm("حذف گره؟")) return;
              await run(
                () => catalogApi.deleteTreeNode(treeCat.id, treeEdit.path, nodeId),
                "حذف شد"
              );
            }}
          />
        )}
      </Modal>

      {toast ? <div className="admin-toast">{toast}</div> : null}
    </div>
  );
}

function TreeEditor({
  category,
  path,
  nodes,
  pathNodes,
  onNavigate,
  onSaveMeta,
  onAdd,
  onDelete,
}: {
  category: Category;
  path: string[];
  nodes: TreeNode[];
  pathNodes: TreeNode[];
  onNavigate: (path: string[]) => void;
  onSaveMeta: (discount: string, active: boolean) => Promise<void>;
  onAdd: () => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [discount, setDiscount] = useState(category.discount || "");
  const [active, setActive] = useState(category.active !== false ? "1" : "0");
  const sheetLabel = hierarchyLevelLabel(path.length + 2);

  const steps = [
    { label: hierarchyLevelLabel(0), name: category.domain || "کمپرسور", path: null as string[] | null },
    { label: hierarchyLevelLabel(1), name: category.title, path: [] as string[] },
    ...pathNodes.map((n, idx) => ({
      label: hierarchyLevelLabel(idx + 2),
      name: n.name,
      path: path.slice(0, idx + 1),
    })),
  ];

  return (
    <div className="tree-modal-layout">
      <aside className="v-stepper" aria-label="سطوح هایِرَکی">
        {steps.map((s, i) => {
          const isCurrent = i === steps.length - 1;
          return (
            <button
              key={`${s.label}-${i}`}
              type="button"
              className={`v-step${isCurrent ? " active" : ""}${i < steps.length - 1 ? " done" : ""}`}
              disabled={s.path === null}
              onClick={() => s.path && onNavigate(s.path)}
            >
              <span className="v-step-rail">
                <span className="v-step-dot">{i + 1}</span>
                {i < steps.length - 1 ? <span className="v-step-line" /> : null}
              </span>
              <span className="v-step-body">
                <span className="v-step-label">{s.label}</span>
                <span className="v-step-name">{s.name || "—"}</span>
              </span>
            </button>
          );
        })}
      </aside>

      <div className="tree-modal-panel">
        <div className="tree-modal-meta">
          <p className="admin-card-hint">
            مسیر: {[category.domain, category.title, ...pathNodes.map((n) => n.name)].filter(Boolean).join(" › ")}
          </p>
          <div className="form-grid">
            <div className="field">
              <label>تخفیف سطح دسته ٪</label>
              <input value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="-15" />
            </div>
            <div className="field">
              <label>وضعیت دسته</label>
              <select value={active} onChange={(e) => setActive(e.target.value)}>
                <option value="1">فعال</option>
                <option value="0">غیرفعال</option>
              </select>
            </div>
          </div>
          <button
            type="button"
            className="btn primary sm"
            onClick={() => void onSaveMeta(discount, active !== "0")}
          >
            ذخیره وضعیت / تخفیف دسته
          </button>
        </div>

        <div className="tree-modal-list-head">
          <h3>{sheetLabel}</h3>
          <button type="button" className="btn primary sm" onClick={() => void onAdd()}>
            + افزودن {sheetLabel}
          </button>
        </div>

        {!nodes.length ? (
          <div className="empty-admin">هنوز گره‌ای در این سطح نیست.</div>
        ) : (
          <div className="tree-node-list">
            {nodes.map((n) => (
              <div key={n.id} className={`tree-node-row${n.active === false ? " inactive" : ""}`}>
                <div className="tree-node-main">
                  <div className="tree-node-title">
                    <span className="mono">{n.code || "—"}</span>
                    <strong>{n.name || "بدون نام"}</strong>
                  </div>
                  <div className="tree-node-chips">
                    {n.discount ? (
                      <span className="role-mini d">{n.discount}</span>
                    ) : (
                      <span className="muted-cell">بدون تخفیف</span>
                    )}
                    <span className={`badge-soft ${n.active !== false ? "on" : "off"}`}>
                      {n.active !== false ? "فعال" : "غیرفعال"}
                    </span>
                    <span className="badge-soft">{n.children?.length || 0} زیرسطح</span>
                  </div>
                </div>
                <div className="actions">
                  <button
                    type="button"
                    className="btn sm"
                    onClick={() => onNavigate([...path, n.id])}
                  >
                    ورود
                  </button>
                  <button type="button" className="btn sm danger" onClick={() => void onDelete(n.id)}>
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
