import {
  adminStats,
  deleteBrand,
  deleteCategory,
  deleteFamily,
  deletePaymentTerm,
  deleteProduct,
  deleteProductType,
  deleteSupplier,
  deleteUnit,
  deleteTreeNode,
  getCategory,
  getSkuSheets,
  getTreePathNodes,
  hierarchyLevelLabel,
  isApiOnline,
  listBrands,
  listCategories,
  listFamilies,
  listPaymentTerms,
  listProductTypes,
  listProducts,
  listSuppliers,
  listTreeNodes,
  listUnits,
  setCategoryMeta,
  storeReady,
  upsertBrand,
  upsertCategory,
  upsertFamily,
  upsertPaymentTerm,
  upsertProduct,
  upsertProductType,
  upsertSupplier,
  upsertTreeNode,
  upsertUnit,
} from "./store.js";
import { formatMoney } from "./data.js";

const ICONS = {
  home: '<path d="M3.5 10.2 12 3.5l8.5 6.7V19a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M12 16.5v1.5"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  layers: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  box: '<path d="M3 9.5h18l-1.6 8.6a2 2 0 0 1-2 1.6H6.6a2 2 0 0 1-2-1.6z"/><path d="M8 9.5 10.5 4M16 9.5 13.5 4M2.5 9.5h19"/>',
  truck: '<path d="M3 7a2 2 0 0 1 2-2h9v11H5a2 2 0 0 1-2-2z"/><path d="M14 10h4.5L21 13.5V16a2 2 0 0 1-2 2h-1"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/>',
  tag: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="m9.5 14.5 5-5"/>',
  schema: '<path d="M12 6.5c-1.8-1.6-4.6-2.4-8.5-2.5v14c3.9.1 6.7.9 8.5 2.5 1.8-1.6 4.6-2.4 8.5-2.5V4c-3.9.1-6.7.9-8.5 2.5z"/><path d="M12 6.5v14"/>',
  unit: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9 9h6M9 12h6M9 15h4"/>',
  pay: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 14h3"/>',
  logout: '<path d="M13.5 4H17a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3.5"/><path d="M3.5 12h11M11 8.5l3.5 3.5-3.5 3.5"/>',
  ticket: '<path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5a2.5 2.5 0 0 0 0 5V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.5a2.5 2.5 0 0 0 0-5z"/><path d="m9.5 14.5 5-5M9.75 9.75h.01M14.25 14.25h.01"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  tree: '<path d="M12 3v6M12 9h4a2 2 0 0 1 2 2v2M12 9H8a2 2 0 0 0-2 2v2M6 17v2M18 17v2M6 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM18 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>',
};

const SECTIONS = [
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

const state = {
  section: "overview",
  query: "",
  editing: null,
  /** Category hierarchy editor: { categoryId, path: string[] } */
  treeEdit: null,
};

function svgIcon(name, attrs = "") {
  const paths = ICONS[name] || ICONS.list;
  const wrap = document.createElement("span");
  wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${attrs}>${paths}</svg>`;
  return wrap.firstChild;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== undefined && v !== null && v !== false) node.setAttribute(k, String(v));
  });
  (Array.isArray(children) ? children : [children]).forEach((c) => {
    if (c == null || c === false) return;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  });
  return node;
}

function field(label, input, full = false) {
  return el("div", { class: `field${full ? " full" : ""}` }, [el("label", {}, label), input]);
}

function textInput(name, value = "", opts = {}) {
  const input = el("input", {
    name,
    type: opts.type || "text",
    value: value ?? "",
    placeholder: opts.placeholder || "",
    required: opts.required || false,
  });
  if (opts.readonly) input.readOnly = true;
  return input;
}

function checkboxInput(checked = true) {
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = !!checked;
  return input;
}

function selectInput(name, value, options) {
  const sel = el("select", { name });
  options.forEach((opt) => {
    const o = el("option", { value: opt.value }, opt.label);
    if (String(opt.value) === String(value ?? "")) o.selected = true;
    sel.append(o);
  });
  return sel;
}

function toast(msg) {
  const t = el("div", { class: "admin-toast" }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

function openModal(title, fieldsNode, onSubmit) {
  document.getElementById("modalTitle").textContent = title;
  const form = document.getElementById("modalForm");
  form.innerHTML = "";
  form.append(fieldsNode);
  form.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = Object.fromEntries(fd.entries());
    try {
      onSubmit(data, form);
      closeModal();
      render();
      toast("ذخیره شد");
    } catch (err) {
      alert(err.message || String(err));
    }
  };
  document.getElementById("modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.add("hidden");
  document.getElementById("modalForm").innerHTML = "";
}

function renderNavInto(host) {
  if (!host) return;
  const stats = adminStats();
  host.innerHTML = "";
  SECTIONS.forEach((s) => {
    host.append(
      el("button", {
        type: "button",
        class: `profile-menu-item${state.section === s.id ? " active" : ""}`,
        onClick: () => {
          state.section = s.id;
          state.query = "";
          closeTreeModal();
          render();
        },
      }, [
        svgIcon(s.icon),
        el("span", {}, s.title),
        s.key ? el("span", { class: "nav-count" }, String(stats[s.key] ?? 0)) : null,
      ]),
    );
  });
  host.append(
    el("button", {
      type: "button",
      class: "profile-menu-item danger",
      onClick: () => { window.location.href = "./index.html"; },
    }, [
      el("span", { class: "danger-icon" }, svgIcon("logout")),
      el("span", {}, "خروج"),
    ]),
  );
}

function renderNav() {
  renderNavInto(document.getElementById("adminNav"));
  renderNavInto(document.getElementById("adminNavMobile"));
}

function renderStats() {
  const stats = adminStats();
  const host = document.getElementById("adminStats");
  host.innerHTML = "";
  const cards = [
    { label: "دسته‌بندی", value: stats.categories, icon: "folder", tone: "" },
    { label: "خانواده", value: stats.families, icon: "layers", tone: "tone-green" },
    { label: "محصول", value: stats.products, icon: "box", tone: "tone-orange" },
    { label: "تأمین‌کننده", value: stats.suppliers, icon: "truck", tone: "tone-red" },
  ];
  cards.forEach((c) => {
    host.append(el("div", { class: "stat-card" }, [
      el("div", { class: `stat-card-icon ${c.tone}` }, svgIcon(c.icon)),
      el("div", { class: "min-w-0" }, [
        el("div", { class: "label" }, c.label),
        el("div", { class: "value" }, [el("strong", {}, String(c.value)), " مورد"]),
      ]),
    ]));
  });
}

function panelShell(title, hint, toolbarExtra, tableNode, onAdd, icon = "list") {
  const panel = el("div", { class: "admin-card" });
  panel.append(
    el("div", { class: "admin-card-head" }, [
      el("div", {}, [
        el("h2", { class: "admin-card-title" }, [
          el("span", { class: "icon" }, svgIcon(icon)),
          title,
        ]),
        hint ? el("p", { class: "admin-card-hint" }, hint) : null,
      ]),
      onAdd
        ? el("button", { type: "button", class: "btn primary sm", onClick: onAdd }, "+ افزودن")
        : null,
    ]),
  );
  if (toolbarExtra) {
    panel.append(el("div", { class: "panel-toolbar" }, toolbarExtra));
  }
  panel.append(el("div", { class: "admin-table-wrap" }, tableNode));
  return panel;
}

function searchBox() {
  const input = el("input", {
    type: "search",
    placeholder: "جستجو…",
    value: state.query,
  });
  input.addEventListener("input", () => {
    state.query = input.value.trim();
    renderPanelOnly();
  });
  return input;
}

function matchQuery(...parts) {
  if (!state.query) return true;
  const q = state.query.toLowerCase();
  return parts.some((p) => String(p || "").toLowerCase().includes(q));
}

function actions(editFn, delFn) {
  return el("div", { class: "actions" }, [
    el("button", { type: "button", class: "btn sm", onClick: editFn }, "ویرایش"),
    el("button", { type: "button", class: "btn sm danger", onClick: delFn }, "حذف"),
  ]);
}

function settingsMenu(items) {
  const wrap = el("div", { class: "settings-menu" });
  const btn = el("button", {
    type: "button",
    class: "icon-btn settings-btn",
    title: "تنظیمات",
    "aria-label": "تنظیمات",
    onClick: (e) => {
      e.stopPropagation();
      document.querySelectorAll(".settings-menu.open").forEach((m) => {
        if (m !== wrap) m.classList.remove("open");
      });
      wrap.classList.toggle("open");
    },
  }, svgIcon("settings"));

  const menu = el("div", { class: "settings-dropdown" },
    items.filter(Boolean).map((item) =>
      el("button", {
        type: "button",
        class: `settings-dropdown-item${item.danger ? " danger" : ""}`,
        onClick: (e) => {
          e.stopPropagation();
          wrap.classList.remove("open");
          item.onClick();
        },
      }, item.label),
    ),
  );

  wrap.append(btn, menu);
  return wrap;
}

function breadcrumb(items) {
  const nav = el("nav", { class: "breadcrumb", "aria-label": "مسیر صفحه" });
  items.forEach((item, idx) => {
    if (idx > 0) {
      nav.append(el("span", { class: "breadcrumb-sep", "aria-hidden": "true" }, "/"));
    }
    if (item.onClick || item.href) {
      const link = item.href
        ? el("a", { class: "breadcrumb-link", href: item.href }, item.label)
        : el("button", {
          type: "button",
          class: "breadcrumb-link",
          onClick: item.onClick,
        }, item.label);
      nav.append(link);
    } else {
      nav.append(el("span", { class: "breadcrumb-current" }, item.label));
    }
  });
  return nav;
}

function goOverview() {
  state.section = "overview";
  state.query = "";
  closeTreeModal();
  render();
}

function openCategoryTree(categoryId) {
  state.treeEdit = { categoryId, path: [] };
  renderTreeModal();
}

function closeTreeModal() {
  document.getElementById("treeModalBackdrop").classList.add("hidden");
  state.treeEdit = null;
}

function renderTreeModal() {
  const catId = state.treeEdit?.categoryId;
  const path = state.treeEdit?.path || [];
  const cat = getCategory(catId);
  const body = document.getElementById("treeModalBody");
  const title = document.getElementById("treeModalTitle");
  if (!cat || !body) {
    closeTreeModal();
    return;
  }

  const pathNodes = getTreePathNodes(catId, path);
  const sheetDepth = path.length + 2;
  const sheetLabel = hierarchyLevelLabel(sheetDepth);
  const nodes = listTreeNodes(catId, path);

  title.textContent = `درخت دسته · ${cat.title}`;
  body.innerHTML = "";

  const wrap = el("div", { class: "tree-modal-layout" });

  // Vertical stepper
  const stepper = el("aside", { class: "v-stepper", "aria-label": "سطوح هایِرَکی" });
  const stepItems = [
    { label: hierarchyLevelLabel(0), name: cat.domain || "کمپرسور", path: null, root: true },
    { label: hierarchyLevelLabel(1), name: cat.title, path: [] },
    ...pathNodes.map((n, idx) => ({
      label: hierarchyLevelLabel(idx + 2),
      name: n.name,
      path: path.slice(0, idx + 1),
    })),
  ];
  stepItems.forEach((s, i) => {
    const isCurrent = i === stepItems.length - 1;
    stepper.append(
      el("button", {
        type: "button",
        class: `v-step${isCurrent ? " active" : ""}${i < stepItems.length - 1 ? " done" : ""}`,
        disabled: s.root,
        onClick: () => {
          if (s.path === null) return;
          state.treeEdit.path = s.path;
          renderTreeModal();
        },
      }, [
        el("span", { class: "v-step-rail" }, [
          el("span", { class: "v-step-dot" }, String(i + 1)),
          i < stepItems.length - 1 ? el("span", { class: "v-step-line" }) : null,
        ]),
        el("span", { class: "v-step-body" }, [
          el("span", { class: "v-step-label" }, s.label),
          el("span", { class: "v-step-name" }, s.name || "—"),
        ]),
      ]),
    );
  });

  // Content panel
  const panel = el("div", { class: "tree-modal-panel" });
  panel.append(
    el("div", { class: "tree-modal-meta" }, [
      el("p", { class: "admin-card-hint" },
        `مسیر: ${[cat.domain || "کمپرسور", cat.title, ...pathNodes.map((n) => n.name)].filter(Boolean).join(" › ")}`),
      el("div", { class: "form-grid" }, [
        field("تخفیف سطح دسته ٪", textInput("catDiscount", cat.discount || "", { placeholder: "-15" })),
        field("وضعیت دسته", selectInput("catActive", cat.active === false ? "0" : "1", [
          { value: "1", label: "فعال" },
          { value: "0", label: "غیرفعال" },
        ])),
      ]),
      el("button", {
        type: "button",
        class: "btn primary sm",
        onClick: () => {
          const discount = panel.querySelector('[name="catDiscount"]').value;
          const active = panel.querySelector('[name="catActive"]').value !== "0";
          setCategoryMeta(catId, { discount, active });
          toast("ذخیره شد");
          renderTreeModal();
          render();
        },
      }, "ذخیره وضعیت / تخفیف دسته"),
    ]),
  );

  panel.append(
    el("div", { class: "tree-modal-list-head" }, [
      el("h3", {}, sheetLabel),
      el("button", {
        type: "button",
        class: "btn primary sm",
        onClick: () => editTreeNode(catId, path, null, true),
      }, `+ افزودن ${sheetLabel}`),
    ]),
  );

  if (!nodes.length) {
    panel.append(el("div", { class: "empty-admin" }, "هنوز گره‌ای در این سطح نیست."));
  } else {
    const list = el("div", { class: "tree-node-list" });
    nodes.forEach((n) => {
      list.append(
        el("div", { class: `tree-node-row${n.active === false ? " inactive" : ""}` }, [
          el("div", { class: "tree-node-main" }, [
            el("div", { class: "tree-node-title" }, [
              el("span", { class: "mono" }, n.code || "—"),
              el("strong", {}, n.name || "بدون نام"),
            ]),
            el("div", { class: "tree-node-chips" }, [
              n.discount ? el("span", { class: "role-mini d" }, n.discount) : el("span", { class: "muted-cell" }, "بدون تخفیف"),
              el("span", { class: `badge-soft ${n.active !== false ? "on" : "off"}` }, n.active !== false ? "فعال" : "غیرفعال"),
              el("span", { class: "badge-soft" }, `${n.children?.length || 0} زیرسطح`),
            ]),
          ]),
          el("div", { class: "actions" }, [
            el("button", {
              type: "button",
              class: "btn sm",
              onClick: () => {
                state.treeEdit.path = [...path, n.id];
                renderTreeModal();
              },
            }, "سطح بعد"),
            el("button", {
              type: "button",
              class: "icon-btn",
              title: "ویرایش",
              onClick: () => editTreeNode(catId, path, n, true),
            }, svgIcon("settings")),
            el("button", {
              type: "button",
              class: "icon-btn",
              title: "حذف",
              onClick: () => {
                if (!confirm(`حذف «${n.name}»؟`)) return;
                deleteTreeNode(catId, path, n.id);
                renderTreeModal();
                render();
              },
            }, "×"),
          ]),
        ]),
      );
    });
    panel.append(list);
  }

  wrap.append(stepper, panel);
  body.append(wrap);
  document.getElementById("treeModalBackdrop").classList.remove("hidden");
}

function sectionBreadcrumb(sectionId) {
  const section = SECTIONS.find((s) => s.id === sectionId);
  if (sectionId === "overview") {
    return breadcrumb([{ label: "پیشخوان" }]);
  }
  return breadcrumb([
    { label: "پیشخوان", onClick: goOverview },
    { label: section?.title || "صفحه" },
  ]);
}

function table(headers, rows) {
  const t = el("table", { class: "admin-table" });
  t.append(el("thead", {}, el("tr", {}, headers.map((h) => el("th", {}, h)))));
  const tb = el("tbody");
  if (!rows.length) {
    tb.append(el("tr", {}, [
          el("td", { colSpan: String(headers.length), class: "empty-admin" }, "موردی برای نمایش وجود ندارد"),
    ]));
  } else {
    rows.forEach((cells) => tb.append(el("tr", {}, cells.map((c) => el("td", {}, c)))));
  }
  t.append(tb);
  return t;
}

/* ---------- Sections ---------- */

function renderOverview() {
  const wrap = el("div", { class: "plist-overview" });
  const couponCode = "FkrS2Bqv";

  wrap.append(el("div", { class: "overview-notices" }, [
    el("section", { class: "overview-notice-card noti-card" }, [
      el("div", { class: "overview-notice-head" }, [
        el("h2", { class: "overview-notice-title" }, [
          el("span", { class: "overview-notice-title-icon" }, svgIcon("ticket")),
          "کدهای تخفیف",
        ]),
        el("span", { class: "overview-notice-link" }, "مشاهده همه"),
      ]),
      el("div", { class: "coupon-content" }, [
        el("div", { class: "coupon-illustration", "aria-hidden": "true" }, svgIcon("ticket")),
        el("div", { class: "coupon-main" }, [
          el("div", { class: "coupon-label" }, "اولین خرید"),
          el("div", { class: "coupon-code-row" }, [
            el("span", { class: "coupon-code", dir: "ltr" }, couponCode),
            el("button", {
              type: "button",
              class: "coupon-copy-btn",
              onClick: async () => {
                try {
                  await navigator.clipboard.writeText(couponCode);
                  toast("کد تخفیف کپی شد");
                } catch (error) {
                  alert(`کپی کد تخفیف انجام نشد: ${error.message || String(error)}`);
                }
              },
            }, [svgIcon("copy"), el("span", {}, "کپی کنید")]),
          ]),
        ]),
      ]),
    ]),
    el("section", { class: "overview-notice-card latest-messages" }, [
      el("div", { class: "overview-notice-head" }, [
        el("h2", { class: "overview-notice-title" }, [
          el("span", { class: "overview-notice-title-icon" }, svgIcon("bell")),
          "آخرین پیام ها",
        ]),
        el("span", { class: "overview-notice-link" }, "مشاهده همه"),
      ]),
      el("div", { class: "latest-messages-list" }, [
        el("span", { class: "messages-empty-icon", "aria-hidden": "true" }, svgIcon("bell")),
        el("span", {}, "پیامی برای نمایش وجود ندارد"),
        el("span", { class: "messages-empty-hint" }, "پیام‌های جدید در این بخش نمایش داده می‌شوند"),
      ]),
    ]),
  ]));

  const categories = listCategories();
  if (!categories.length) {
    wrap.append(el("div", { class: "admin-card" }, [
      el("div", { class: "empty-admin" }, "هنوز دسته‌ای ثبت نشده است"),
    ]));
    return wrap;
  }

  categories.forEach((cat) => {
    const families = cat.families || [];
    const rows = families.map((f) => [
      el("span", { class: "mono" }, f.code || "—"),
      f.title || "—",
      el("span", { class: "role-mini l" }, f.increaseL || "—"),
      el("span", { class: "role-mini d" }, f.decreaseD || "—"),
      el("span", { class: "role-mini t" }, f.valueAddT || "—"),
      el("span", { class: "role-mini p" }, f.paymentP || "—"),
      f.bestSupplier
        ? el("span", { class: "best-chip" }, f.bestSupplier)
        : el("span", { class: "best-chip empty" }, "بدون استعلام"),
      el("span", { class: "muted-cell" }, f.updated || "—"),
      settingsMenu([
        {
          label: "مدیریت خانواده",
          onClick: () => {
            state.section = "families";
            state.query = f.code || f.title || "";
            render();
          },
        },
        f.skuSheet
          ? {
            label: "محصولات",
            onClick: () => {
              state.section = "products";
              state.query = f.title || "";
              render();
            },
          }
          : null,
      ]),
    ]);

    wrap.append(
      el("div", { class: "admin-card" }, [
        el("div", { class: "admin-card-head" }, [
          el("h2", { class: "admin-card-title" }, [
            el("span", { class: "icon" }, svgIcon("folder")),
            el("span", { class: "plist-cat-code mono" }, cat.code || "—"),
            cat.title,
          ]),
          settingsMenu([
            {
              label: "درخت هایِرَکی",
              onClick: () => openCategoryTree(cat.id),
            },
            {
              label: "ویرایش مشخصات دسته",
              onClick: () => {
                state.section = "categories";
                state.query = cat.title || "";
                render();
              },
            },
          ]),
        ]),
        el("div", { class: "admin-table-wrap" },
          table(
            ["سر کد", "عنوان", "L", "D-", "T", "P", "بهترین تأمین‌کننده", "به‌روزرسانی", ""],
            rows,
          ),
        ),
      ]),
    );
  });

  return wrap;
}

function renderCategories() {
  const rows = listCategories()
    .filter((c) => matchQuery(c.title, c.code, c.id))
    .map((c) => [
      el("span", { class: "mono" }, c.code || "—"),
      c.title,
      String((c.tree || c.families || []).length),
      el("span", { class: `badge-soft ${c.active !== false ? "on" : "off"}` }, c.active !== false ? "فعال" : "غیرفعال"),
      c.discount ? el("span", { class: "role-mini d" }, c.discount) : "—",
      el("div", { class: "actions" }, [
        el("button", {
          type: "button",
          class: "icon-btn",
          title: "درخت دسته‌بندی",
          "aria-label": "درخت دسته‌بندی",
          onClick: () => openCategoryTree(c.id),
        }, svgIcon("tree")),
        settingsMenu([
          { label: "ویرایش مشخصات", onClick: () => editCategory(c) },
          {
            label: "حذف",
            danger: true,
            onClick: () => {
              if (!confirm(`حذف دسته «${c.title}» و درختش؟`)) return;
              deleteCategory(c.id);
              render();
            },
          },
        ]),
      ]),
    ]);
  return panelShell(
    "دسته‌بندی‌ها",
    "از شیت: PLIST گروه میانی است؛ Total_Goods هایِرَکی ۵ سطحی (دسته اصلی → … → زیر گروه ۳). اینجا درخت نامحدود با تخفیف و فعال/غیرفعال.",
    [searchBox()],
    table(["کد", "عنوان", "فرزندان", "وضعیت", "تخفیف", "عملیات"], rows),
    () => editCategory(null),
    "folder",
  );
}

function editCategory(c) {
  const isNew = !c;
  openModal(isNew ? "دسته جدید" : "ویرایش دسته", el("div", { class: "form-grid" }, [
    field("شناسه", textInput("id", c?.id || "", { readonly: !isNew, placeholder: "مثلاً cat-scroll" })),
    field("کد", textInput("code", c?.code || "", { placeholder: "107 ~ 109" })),
    field("عنوان", textInput("title", c?.title || "", { required: true }), true),
    field("دامنه (دسته اصلی شیت)", textInput("domain", c?.domain || "کمپرسور")),
    field("تخفیف دسته ٪", textInput("discount", c?.discount || "", { placeholder: "مثلاً -15" })),
    field("وضعیت", selectInput("active", c?.active === false ? "0" : "1", [
      { value: "1", label: "فعال" },
      { value: "0", label: "غیرفعال" },
    ])),
  ]), (data) => {
    upsertCategory({
      id: data.id || c?.id || undefined,
      code: data.code,
      title: data.title,
      domain: data.domain,
      discount: data.discount,
      active: data.active !== "0",
      families: c?.families || [],
      tree: c?.tree,
    });
  });
}


function editTreeNode(categoryId, parentPath, node, reopenTree = false) {
  const isNew = !node;
  const depth = (parentPath?.length || 0) + 2;
  const keepTree = reopenTree ? { ...state.treeEdit } : null;
  openModal(
    isNew ? `افزودن ${hierarchyLevelLabel(depth)}` : `ویرایش ${hierarchyLevelLabel(depth)}`,
    el("div", { class: "form-grid" }, [
      field("نام", textInput("name", node?.name || "", { required: true }), true),
      field("کد", textInput("code", node?.code || "")),
      field("تخفیف ٪", textInput("discount", node?.discount || "", { placeholder: "مثلاً -15" })),
      field("وضعیت", selectInput("active", node?.active === false ? "0" : "1", [
        { value: "1", label: "فعال" },
        { value: "0", label: "غیرفعال" },
      ])),
    ]),
    (data) => {
      upsertTreeNode(categoryId, parentPath, {
        id: node?.id,
        name: data.name,
        code: data.code,
        discount: data.discount,
        active: data.active !== "0",
        children: node?.children,
      });
      if (keepTree) {
        state.treeEdit = keepTree;
        queueMicrotask(() => renderTreeModal());
      }
    },
  );
}

function renderFamilies() {
  const cats = listCategories();
  const rows = listFamilies()
    .filter((f) => matchQuery(f.title, f.code, f.categoryTitle, f.bestSupplier))
    .map((f) => [
      el("span", { class: "mono" }, f.code),
      f.title,
      f.categoryTitle,
      el("span", { class: "badge-soft" }, f.skuSheet || "بدون SKU"),
      f.bestSupplier || "—",
      actions(
        () => editFamily(f),
        () => {
          if (!confirm(`حذف خانواده «${f.title}»؟`)) return;
          deleteFamily(f.categoryId, f.id);
          render();
        },
      ),
    ]);
  return panelShell(
    "خانواده‌های محصول",
    "ردیف‌های PLIST داخل هر دسته — لینک به شیت SKU اختیاری است.",
    [searchBox()],
    table(["کد", "عنوان", "دسته", "شیت SKU", "بهترین تأمین‌کننده", "عملیات"], rows),
    () => editFamily(null),
    "layers",
  );

  function editFamily(f) {
    const sheetOptions = [
      { value: "", label: "— بدون شیت —" },
      ...Object.keys(getSkuSheets()).map((id) => ({ value: id, label: id })),
    ];
    openModal(f ? "ویرایش خانواده" : "خانواده جدید", el("div", { class: "form-grid" }, [
      field("دسته", selectInput("categoryId", f?.categoryId || cats[0]?.id, cats.map((c) => ({ value: c.id, label: c.title })))),
      field("کد", textInput("code", f?.code || "", { required: true })),
      field("عنوان", textInput("title", f?.title || "", { required: true }), true),
      field("شیت SKU", selectInput("skuSheet", f?.skuSheet || "", sheetOptions)),
      field("یا شناسه شیت جدید", textInput("skuSheetNew", "", { placeholder: "مثلاً mtz-danfoss" })),
      field("٪ افزایش L", textInput("increaseL", f?.increaseL || "")),
      field("٪ کاهش D-", textInput("decreaseD", f?.decreaseD || "")),
      field("٪ ارزش‌افزوده T", textInput("valueAddT", f?.valueAddT || "")),
      field("شرایط پرداخت P", selectInput("paymentP", f?.paymentP || "نقدی", listPaymentTerms().map((p) => ({ value: p.name, label: p.name })))),
      field("بهترین تأمین‌کننده", selectInput("bestSupplier", f?.bestSupplier || "", [
        { value: "", label: "—" },
        ...listSuppliers().map((s) => ({ value: s.name, label: s.name })),
      ])),
    ]), (data) => {
      const sheet = (data.skuSheetNew || data.skuSheet || "").trim() || null;
      upsertFamily(data.categoryId, {
        id: f?.id,
        code: data.code,
        title: data.title,
        skuSheet: sheet,
        increaseL: data.increaseL,
        decreaseD: data.decreaseD,
        valueAddT: data.valueAddT,
        paymentP: data.paymentP,
        bestSupplier: data.bestSupplier,
      });
    });
  }
}

function renderProducts() {
  const sheets = Object.keys(getSkuSheets());
  const rows = listProducts()
    .filter((p) => matchQuery(p.code, p.title, p.familyTitle, p.brand))
    .map((p) => [
      el("span", { class: "mono" }, p.code),
      p.title,
      p.familyTitle || p.sheetId,
      p.brand || "—",
      formatMoney(p.listPrice),
      String((p.inquiries || []).length),
      actions(
        () => editProduct(p),
        () => {
          if (!confirm(`حذف محصول ${p.code}؟`)) return;
          deleteProduct(p.sheetId, p.code);
          render();
        },
      ),
    ]);
  return panelShell(
    "محصولات (SKU)",
    "کالاهای داخل شیت‌های خانواده — با استعلام تأمین‌کننده.",
    [searchBox()],
    table(["کد", "نام", "خانواده", "برند", "قیمت لیست", "استعلام‌ها", "عملیات"], rows),
    () => editProduct(null),
    "box",
  );

  function editProduct(p) {
    const brands = listBrands();
    const units = listUnits();
    const suppliers = listSuppliers();
    const inquiries = p?.inquiries ? clone(p.inquiries) : [
      { supplier: suppliers[0]?.name || "", listPrice: 0, buyPrice: 0, increaseL: "", decreaseD: "", valueAddT: "", paymentP: "نقدی" },
    ];

    const form = el("div", { class: "form-grid" }, [
      field("شیت / خانواده", selectInput("sheetId", p?.sheetId || sheets[0], sheets.map((id) => ({ value: id, label: id })))),
      field("کد کالا", textInput("code", p?.code || "", { required: true, readonly: !!p })),
      field("نام محصول", textInput("title", p?.title || "", { required: true }), true),
      field("برند", selectInput("brand", p?.brand || "", [{ value: "", label: "—" }, ...brands.map((b) => ({ value: b.name, label: b.name }))])),
      field("واحد", selectInput("unit", p?.unit || "دستگاه", units.map((u) => ({ value: u.name, label: u.name })))),
      field("قیمت لیست", textInput("listPrice", p?.listPrice ?? "", { type: "number" })),
      field("موجودی", textInput("stock", p?.stock ?? "0")),
      field("٪ کاهش D-", textInput("decreaseD", p?.decreaseD || "")),
      field("٪ ارزش‌افزوده T", textInput("valueAddT", p?.valueAddT || "")),
      field("شرایط پرداخت P", selectInput("paymentP", p?.paymentP || "نقدی", listPaymentTerms().map((x) => ({ value: x.name, label: x.name })))),
    ]);

    const inqHost = el("div", { class: "attr-editor full" });
    const redrawInq = () => {
      inqHost.innerHTML = "";
      inqHost.append(el("strong", {}, "استعلام تأمین‌کنندگان"));
      inquiries.forEach((q, idx) => {
        inqHost.append(
          el("div", { class: "attr-row", style: "grid-template-columns:1.2fr 1fr 1fr auto" }, [
            selectInput(`inq_sup_${idx}`, q.supplier, suppliers.map((s) => ({ value: s.name, label: s.name }))),
            textInput(`inq_list_${idx}`, q.listPrice ?? "", { type: "number", placeholder: "قیمت لیست" }),
            textInput(`inq_buy_${idx}`, q.buyPrice ?? "", { type: "number", placeholder: "قیمت خرید" }),
            el("button", {
              type: "button",
              class: "btn danger",
              onClick: () => { inquiries.splice(idx, 1); redrawInq(); },
            }, "حذف"),
          ]),
          el("div", { class: "attr-row", style: "grid-template-columns:repeat(4,1fr)" }, [
            textInput(`inq_L_${idx}`, q.increaseL ?? "", { placeholder: "٪ L" }),
            textInput(`inq_D_${idx}`, q.decreaseD ?? "", { placeholder: "٪ D-" }),
            textInput(`inq_T_${idx}`, q.valueAddT ?? "", { placeholder: "٪ T" }),
            selectInput(`inq_P_${idx}`, q.paymentP || "نقدی", listPaymentTerms().map((x) => ({ value: x.name, label: x.name }))),
          ]),
        );
      });
      inqHost.append(
        el("button", {
          type: "button",
          class: "btn",
          onClick: () => {
            inquiries.push({
              supplier: suppliers[0]?.name || "",
              listPrice: 0,
              buyPrice: 0,
              increaseL: "",
              decreaseD: "",
              valueAddT: "",
              paymentP: "نقدی",
            });
            redrawInq();
          },
        }, "+ استعلام"),
      );
    };
    redrawInq();
    form.append(el("div", { class: "field full" }, [inqHost]));

    openModal(p ? `ویرایش ${p.code}` : "محصول جدید", form, (data, formEl) => {
      const nextInquiries = [];
      let i = 0;
      while (formEl.querySelector(`[name="inq_sup_${i}"]`)) {
        nextInquiries.push({
          supplier: formEl.querySelector(`[name="inq_sup_${i}"]`).value,
          listPrice: Number(formEl.querySelector(`[name="inq_list_${i}"]`).value) || 0,
          buyPrice: Number(formEl.querySelector(`[name="inq_buy_${i}"]`).value) || 0,
          increaseL: formEl.querySelector(`[name="inq_L_${i}"]`).value,
          decreaseD: formEl.querySelector(`[name="inq_D_${i}"]`).value,
          valueAddT: formEl.querySelector(`[name="inq_T_${i}"]`).value,
          paymentP: formEl.querySelector(`[name="inq_P_${i}"]`).value,
        });
        i += 1;
      }
      upsertProduct(data.sheetId, {
        code: data.code,
        title: data.title,
        brand: data.brand,
        unit: data.unit,
        listPrice: data.listPrice,
        stock: data.stock,
        decreaseD: data.decreaseD,
        valueAddT: data.valueAddT,
        paymentP: data.paymentP,
        attrs: p?.attrs || {},
        inquiries: nextInquiries,
      });
    });
  }
}

function clone(v) {
  return JSON.parse(JSON.stringify(v));
}

function renderSuppliers() {
  const rows = listSuppliers()
    .filter((s) => matchQuery(s.name, s.contact, s.note))
    .map((s) => [
      s.name,
      s.contact || "—",
      s.paymentDefault || "—",
      el("span", { class: `badge-soft ${s.active ? "on" : "off"}` }, s.active ? "فعال" : "غیرفعال"),
      actions(
        () => editSupplier(s),
        () => {
          if (!confirm(`حذف تأمین‌کننده «${s.name}»؟`)) return;
          deleteSupplier(s.id);
          render();
        },
      ),
    ]);
  return panelShell(
    "تأمین‌کنندگان",
    "رجیستری تأمین‌کننده‌ها برای استعلام‌ها و بهترین خرید.",
    [searchBox()],
    table(["نام", "تماس", "پرداخت پیش‌فرض", "وضعیت", "عملیات"], rows),
    () => editSupplier(null),
    "truck",
  );
}

function editSupplier(s) {
  openModal(s ? "ویرایش تأمین‌کننده" : "تأمین‌کننده جدید", el("div", { class: "form-grid" }, [
    field("نام", textInput("name", s?.name || "", { required: true }), true),
    field("تماس", textInput("contact", s?.contact || "")),
    field("پرداخت پیش‌فرض", selectInput("paymentDefault", s?.paymentDefault || "نقدی", listPaymentTerms().map((p) => ({ value: p.name, label: p.name })))),
    field("یادداشت", textInput("note", s?.note || ""), true),
    field("وضعیت", selectInput("active", s?.active === false ? "0" : "1", [
      { value: "1", label: "فعال" },
      { value: "0", label: "غیرفعال" },
    ])),
  ]), (data) => {
    upsertSupplier({
      id: s?.id,
      name: data.name,
      contact: data.contact,
      paymentDefault: data.paymentDefault,
      note: data.note,
      active: data.active !== "0",
    });
  });
}

function renderBrands() {
  const rows = listBrands()
    .filter((b) => matchQuery(b.name, b.note))
    .map((b) => [
      b.name,
      b.note || "—",
      el("span", { class: `badge-soft ${b.active ? "on" : "off"}` }, b.active ? "فعال" : "غیرفعال"),
      actions(
        () => editBrand(b),
        () => {
          if (!confirm(`حذف برند «${b.name}»؟`)) return;
          deleteBrand(b.id);
          render();
        },
      ),
    ]);
  return panelShell(
    "برندها",
    "برندهای شناسایی‌شده از عنوان خانواده‌ها و محصولات (دانفوس، بیتزر، …).",
    [searchBox()],
    table(["برند", "یادداشت", "وضعیت", "عملیات"], rows),
    () => editBrand(null),
    "tag",
  );
}

function editBrand(b) {
  openModal(b ? "ویرایش برند" : "برند جدید", el("div", { class: "form-grid" }, [
    field("نام برند", textInput("name", b?.name || "", { required: true }), true),
    field("یادداشت", textInput("note", b?.note || ""), true),
    field("وضعیت", selectInput("active", b?.active === false ? "0" : "1", [
      { value: "1", label: "فعال" },
      { value: "0", label: "غیرفعال" },
    ])),
  ]), (data) => {
    upsertBrand({
      id: b?.id,
      name: data.name,
      note: data.note,
      active: data.active !== "0",
    });
  });
}

function renderTypes() {
  const rows = listProductTypes()
    .filter((t) => matchQuery(t.name, t.id, t.source))
    .map((t) => [
      el("span", { class: "mono" }, t.id),
      t.name,
      t.source || "—",
      String(t.attributes?.length || 0),
      (t.hierarchyDefaults || []).join(" › ") || "—",
      actions(
        () => editType(t),
        () => {
          if (!confirm(`حذف نوع «${t.name}»؟`)) return;
          deleteProductType(t.id);
          render();
        },
      ),
    ]);
  return panelShell(
    "انواع محصول",
    "اسکیما و فیلدهای اختصاصی (مثل MT دانفوس یا MCB زیمنس).",
    [searchBox()],
    table(["شناسه", "نام", "منبع", "فیلدها", "هایِرَکی پیش‌فرض", "عملیات"], rows),
    () => editType(null),
    "schema",
  );
}

function editType(t) {
  const attrs = t?.attributes ? clone(t.attributes) : [{ id: "", label: "", type: "text" }];
  const hierarchy = t?.hierarchyDefaults ? [...t.hierarchyDefaults] : [""];

  const form = el("div", { class: "form-grid" }, [
    field("شناسه", textInput("id", t?.id || "", { readonly: !!t, placeholder: "mt-danfoss", required: true })),
    field("نام", textInput("name", t?.name || "", { required: true })),
    field("منبع", textInput("source", t?.source || "admin")),
  ]);

  const hierHost = el("div", { class: "hierarchy-edit" });
  const redrawHier = () => {
    hierHost.innerHTML = "";
    hierarchy.forEach((name, idx) => {
      hierHost.append(el("div", { class: "level-row" }, [
        textInput(`h_${idx}`, name, { placeholder: `سطح ${idx + 1}` }),
        el("button", {
          type: "button",
          class: "btn danger",
          onClick: () => { hierarchy.splice(idx, 1); if (!hierarchy.length) hierarchy.push(""); redrawHier(); },
        }, "حذف"),
      ]));
    });
    hierHost.append(el("button", {
      type: "button",
      class: "btn",
      onClick: () => { hierarchy.push(""); redrawHier(); },
    }, "+ سطح"));
  };
  redrawHier();
  form.append(el("div", { class: "field full" }, [el("label", {}, "هایِرَکی پیش‌فرض"), hierHost]));

  const attrHost = el("div", { class: "attr-editor" });
  const redrawAttrs = () => {
    attrHost.innerHTML = "";
    attrHost.append(el("strong", {}, "فیلدهای اختصاصی نوع"));
    attrs.forEach((a, idx) => {
      attrHost.append(el("div", { class: "attr-row" }, [
        textInput(`a_label_${idx}`, a.label, { placeholder: "برچسب" }),
        selectInput(`a_type_${idx}`, a.type || "text", [
          { value: "text", label: "متن" },
          { value: "number", label: "عدد" },
        ]),
        el("button", {
          type: "button",
          class: "btn danger",
          onClick: () => { attrs.splice(idx, 1); redrawAttrs(); },
        }, "حذف"),
      ]));
    });
    attrHost.append(el("button", {
      type: "button",
      class: "btn",
      onClick: () => { attrs.push({ id: "", label: "", type: "text" }); redrawAttrs(); },
    }, "+ فیلد"));
  };
  redrawAttrs();
  form.append(el("div", { class: "field full" }, [attrHost]));

  openModal(t ? "ویرایش نوع" : "نوع جدید", form, (data, formEl) => {
    const nextHier = [];
    let hi = 0;
    while (formEl.querySelector(`[name="h_${hi}"]`)) {
      const v = formEl.querySelector(`[name="h_${hi}"]`).value.trim();
      if (v) nextHier.push(v);
      hi += 1;
    }
    const nextAttrs = [];
    let ai = 0;
    while (formEl.querySelector(`[name="a_label_${ai}"]`)) {
      const label = formEl.querySelector(`[name="a_label_${ai}"]`).value.trim();
      const type = formEl.querySelector(`[name="a_type_${ai}"]`).value;
      if (label) {
        nextAttrs.push({
          id: (t?.attributes?.[ai]?.id) || label.replace(/\s+/g, "_").toLowerCase(),
          label,
          type,
        });
      }
      ai += 1;
    }
    upsertProductType({
      id: data.id,
      name: data.name,
      source: data.source,
      hierarchyDefaults: nextHier,
      attributes: nextAttrs,
    });
  });
}

function renderSimpleList(kind) {
  const cfg = {
    units: {
      title: "واحدها",
      hint: "واحد اندازه‌گیری کالا (دستگاه، عدد، …).",
      list: listUnits,
      upsert: upsertUnit,
      remove: deleteUnit,
      label: "واحد",
    },
    payments: {
      title: "شرایط پرداخت",
      hint: "گزینه‌های نقش P — نقدی، یک ماهه، …",
      list: listPaymentTerms,
      upsert: upsertPaymentTerm,
      remove: deletePaymentTerm,
      label: "شرایط",
    },
  }[kind];

  const rows = cfg.list()
    .filter((x) => matchQuery(x.name))
    .map((x) => [
      x.name,
      actions(
        () => {
          openModal(`ویرایش ${cfg.label}`, el("div", { class: "form-grid" }, [
            field("نام", textInput("name", x.name, { required: true }), true),
          ]), (data) => cfg.upsert({ id: x.id, name: data.name }));
        },
        () => {
          if (!confirm("حذف شود؟")) return;
          cfg.remove(x.id);
          render();
        },
      ),
    ]);

  return panelShell(
    cfg.title,
    cfg.hint,
    [searchBox()],
    table(["نام", "عملیات"], rows),
    () => {
      openModal(`${cfg.label} جدید`, el("div", { class: "form-grid" }, [
        field("نام", textInput("name", "", { required: true }), true),
      ]), (data) => cfg.upsert({ name: data.name }));
    },
    kind === "units" ? "unit" : "pay",
  );
}

function renderPanelOnly() {
  const host = document.getElementById("adminPanel");
  host.innerHTML = "";
  let node;
  switch (state.section) {
    case "overview": node = renderOverview(); break;
    case "categories": node = renderCategories(); break;
    case "families": node = renderFamilies(); break;
    case "products": node = renderProducts(); break;
    case "suppliers": node = renderSuppliers(); break;
    case "brands": node = renderBrands(); break;
    case "types": node = renderTypes(); break;
    case "units": node = renderSimpleList("units"); break;
    case "payments": node = renderSimpleList("payments"); break;
    default: node = renderOverview();
  }
  host.append(sectionBreadcrumb(state.section), node);
}

function render() {
  renderNav();
  renderStats();
  renderPanelOnly();
}

document.getElementById("modalClose").onclick = closeModal;
document.getElementById("modalCancel").onclick = closeModal;
document.getElementById("modalBackdrop").addEventListener("click", (e) => {
  if (e.target.id === "modalBackdrop") closeModal();
});
document.getElementById("treeModalClose").onclick = closeTreeModal;
document.getElementById("treeModalBackdrop").addEventListener("click", (e) => {
  if (e.target.id === "treeModalBackdrop") closeTreeModal();
});
document.addEventListener("click", () => {
  document.querySelectorAll(".settings-menu.open").forEach((m) => m.classList.remove("open"));
});

storeReady.then(() => {
  if (isApiOnline()) console.info("[admin] catalog from PostgreSQL API");
  render();
});
window.addEventListener("catalog:changed", () => render());
