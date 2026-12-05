import { WORKFLOW_STEPS } from "./schema.js";
import {
  formatMoney,
  parseMoney,
  pickBestInquiry,
} from "./data.js";
import { listCategories, getSkuSheets, storeReady, isApiOnline } from "./store.js";

const state = {
  view: "home", // home | family | product
  familyId: null,
  productCode: null,
  stepIndex: 0,
  productDraft: null,
  expandedInquiry: null, // index of drilled-down supplier row
};

/** Product rail steps — type + L/D/T/P live inside supplier inquiry, not as steps */
function productSteps() {
  return WORKFLOW_STEPS.filter((s) => s.id !== "type");
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === "class") node.className = v;
    else if (k === "style" && typeof v === "string") node.setAttribute("style", v);
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v !== undefined && v !== null && v !== false) node.setAttribute(k, String(v));
  });
  (Array.isArray(children) ? children : [children]).forEach((c) => {
    if (c == null || c === false) return;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  });
  return node;
}

function findFamily(id) {
  for (const cat of listCategories()) {
    const f = (cat.families || []).find((x) => x.id === id);
    if (f) return { cat, family: f };
  }
  return null;
}

function getSkuSheet(family) {
  if (!family?.skuSheet) return null;
  return getSkuSheets()[family.skuSheet] || null;
}

function getProduct(family, code) {
  const sheet = getSkuSheet(family);
  return sheet?.products.find((p) => p.code === code) || null;
}

function showView(name) {
  state.view = name;
  document.getElementById("viewHome").classList.toggle("hidden", name !== "home");
  document.getElementById("viewFamily").classList.toggle("hidden", name !== "family");
  document.getElementById("viewProduct").classList.toggle("hidden", name !== "product");
  document.getElementById("backBtn").classList.toggle("hidden", name === "home");
}

function renderHome() {
  showView("home");
  document.getElementById("pageTitle").textContent = "لیست قیمت کمپرسور";
  document.getElementById("domainPill").textContent = "PLIST_Compressor";

  const host = document.getElementById("viewHome");
  host.innerHTML = "";
  host.append(
    el("div", { class: "plist-toolbar" }, [
      el("p", {}, "خانه = همان PLIST. روی هر خانواده کلیک کنید تا PLIST محصولاتش باز شود. در لیست فقط بهترین تأمین‌کننده دیده می‌شود."),
    ]),
  );

  listCategories().forEach((cat) => {
    const card = el("div", { class: "plist-card" });
    card.append(
      el("div", { class: "plist-cat" }, [
        el("code", {}, cat.code),
        el("span", {}, cat.title),
      ]),
    );

    const table = el("table", { class: "plist-table" });
    table.append(
      el("thead", {}, el("tr", {}, [
        el("th", {}, "سر کد"),
        el("th", {}, "عنوان"),
        el("th", {}, "L"),
        el("th", {}, "D-"),
        el("th", {}, "T"),
        el("th", {}, "P"),
        el("th", {}, "بهترین تأمین‌کننده"),
        el("th", {}, "به‌روزرسانی"),
      ])),
    );
    const tbody = el("tbody");
    cat.families.forEach((f) => {
      tbody.append(
        el("tr", {
          class: "clickable",
          onClick: () => openFamily(f.id),
        }, [
          el("td", { class: "code" }, f.code),
          el("td", {}, f.title),
          el("td", {}, el("span", { class: "role-mini l" }, f.increaseL || "—")),
          el("td", {}, el("span", { class: "role-mini d" }, f.decreaseD || "—")),
          el("td", {}, el("span", { class: "role-mini t" }, f.valueAddT || "—")),
          el("td", {}, el("span", { class: "role-mini p" }, f.paymentP || "—")),
          el("td", {}, f.bestSupplier
            ? el("span", { class: "best-chip" }, ["★ ", f.bestSupplier])
            : el("span", { class: "best-chip empty" }, "بدون استعلام")),
          el("td", {}, f.updated || "—"),
        ]),
      );
    });
    table.append(tbody);
    card.append(table);
    host.append(card);
  });
}

function openFamily(familyId) {
  state.familyId = familyId;
  state.productCode = null;
  renderFamily();
}

function renderFamily() {
  const found = findFamily(state.familyId);
  if (!found) return renderHome();
  const { family } = found;
  const sheet = getSkuSheet(family);

  showView("family");
  document.getElementById("pageTitle").textContent = `PLIST · ${family.title}`;
  document.getElementById("domainPill").textContent = family.code;

  const host = document.getElementById("viewFamily");
  host.innerHTML = "";

  host.append(
    el("div", { class: "plist-toolbar" }, [
      el("p", {}, sheet
        ? "لیست SKU این خانواده. فقط بهترین استعلام در جدول است — برای مقایسه همه تأمین‌کنندگان روی محصول کلیک کنید."
        : "برای این خانواده هنوز فایل SKU محلی نداریم. می‌توانید از استپر خالی شروع کنید یا خانواده MT دانفوس را باز کنید."),
    ]),
  );

  // Family-level PLIST summary
  host.append(
    el("div", { class: "plist-card" }, [
      el("div", { class: "plist-cat" }, [
        el("code", {}, family.code),
        el("span", {}, "خلاصه نقش‌ها (سطح خانواده)"),
      ]),
      el("div", { style: "padding:14px;display:flex;gap:10px;flex-wrap:wrap" }, [
        el("span", { class: "role-mini l" }, `L ${family.increaseL || "—"}`),
        el("span", { class: "role-mini d" }, `D ${family.decreaseD || "—"}`),
        el("span", { class: "role-mini t" }, `T ${family.valueAddT || "—"}`),
        el("span", { class: "role-mini p" }, `P ${family.paymentP || "—"}`),
        family.bestSupplier
          ? el("span", { class: "best-chip" }, ["بهترین: ", family.bestSupplier])
          : null,
      ]),
    ]),
  );

  if (!sheet) {
    host.append(
      el("div", { class: "empty-state" }, [
        el("p", {}, "دادهٔ SKU این خانواده هنوز از شیت ایمپورت نشده."),
        el("div", { class: "inline-actions", style: "justify-content:center;margin-top:14px" }, [
          el("button", {
            type: "button",
            class: "btn primary",
            onClick: () => openFamily("11107"),
          }, "نمونه کامل: منیروپ MT دانفوس"),
        ]),
      ]),
    );
    return;
  }

  const card = el("div", { class: "plist-card" });
  card.append(el("div", { class: "plist-cat" }, [
    el("code", {}, sheet.familyCode),
    el("span", {}, `${sheet.products.length} محصول`),
  ]));

  const table = el("table", { class: "plist-table" });
  table.append(el("thead", {}, el("tr", {}, [
    el("th", {}, "کد"),
    el("th", {}, "نام محصول"),
    el("th", {}, "واحد"),
    el("th", {}, "موجودی"),
    el("th", {}, "قیمت لیست"),
    el("th", {}, "بهترین خرید"),
    el("th", {}, "بهترین تأمین‌کننده"),
  ])));

  const tbody = el("tbody");
  sheet.products.forEach((p) => {
    const best = pickBestInquiry(p.inquiries);
    tbody.append(
      el("tr", {
        class: "clickable",
        onClick: () => openProduct(family.id, p.code),
      }, [
        el("td", { class: "code" }, p.code),
        el("td", {}, p.title),
        el("td", {}, p.unit),
        el("td", {}, p.stock),
        el("td", {}, formatMoney(p.listPrice)),
        el("td", {}, best?.buy != null ? formatMoney(best.buy) : "—"),
        el("td", {}, best
          ? el("span", { class: "best-chip" }, ["★ ", best.supplier])
          : el("span", { class: "best-chip empty" }, "—")),
      ]),
    );
  });
  table.append(tbody);
  card.append(table);
  host.append(card);
}

function ensureInquiryRoles(q, product) {
  if (q.increaseL == null) q.increaseL = product.increaseL ?? "";
  if (q.decreaseD == null) q.decreaseD = product.decreaseD ?? "";
  if (q.valueAddT == null) q.valueAddT = product.valueAddT ?? "";
  if (q.paymentP == null) q.paymentP = q.payment || product.paymentP || "نقدی";
  return q;
}

function openProduct(familyId, productCode) {
  state.familyId = familyId;
  state.productCode = productCode;
  state.stepIndex = 0; // first product step = مشخصات محصول
  state.expandedInquiry = null;
  const found = findFamily(familyId);
  const { cat, family } = found;
  const product = getProduct(family, productCode);
  state.productDraft = JSON.parse(JSON.stringify(product));
  (state.productDraft.inquiries || []).forEach((q) => ensureInquiryRoles(q, state.productDraft));
  // seed unlimited category path from PLIST category › family
  if (!state.productDraft.hierarchy?.length) {
    state.productDraft.hierarchy = [
      { name: "کمپرسور" },
      { name: cat.title },
      { name: family.title },
    ];
  }
  renderProduct();
}

function inquiryRoleFields(q, onChange) {
  return el("div", { class: "inquiry-drill" }, [
    el("div", { class: "inquiry-drill-title" }, "نقش‌های استعلام این تأمین‌کننده"),
    el("div", { class: "form-grid" }, [
      field("٪ افزایش L", textInput(q.increaseL ?? "", (v) => { q.increaseL = v; onChange(); })),
      field("٪ کاهش D-", textInput(q.decreaseD ?? "", (v) => { q.decreaseD = v; onChange(); })),
      field("٪ ارزش‌افزوده T", textInput(q.valueAddT ?? "", (v) => { q.valueAddT = v; onChange(); })),
      field("شرایط پرداخت P", textInput(q.paymentP ?? "", (v) => { q.paymentP = v; onChange(); })),
    ]),
  ]);
}

function buildSupplierList() {
  const wrap = el("div", { class: "supplier-list-wrap" });
  const inquiries = state.productDraft?.inquiries || [];
  const best = pickBestInquiry(inquiries);

  if (!inquiries.length) {
    wrap.append(el("div", { class: "empty-state" }, "هنوز استعلامی ثبت نشده."));
  } else {
    const list = el("div", { class: "supplier-list" });
    inquiries.forEach((q, idx) => {
      const buy = parseMoney(q.buyPrice);
      const isBest = best && best.supplier === q.supplier && best.buy === buy;
      const open = state.expandedInquiry === idx;
      const row = el("div", { class: `supplier-row${open ? " open" : ""}${isBest ? " is-best" : ""}` });

      row.append(
        el("button", {
          type: "button",
          class: "supplier-row-main",
          onClick: () => {
            state.expandedInquiry = open ? null : idx;
            renderProduct();
          },
        }, [
          el("span", { class: `drill-arrow${open ? " open" : ""}`, "aria-hidden": "true" }, "▾"),
          el("div", { class: "supplier-row-meta" }, [
            el("div", { class: "supplier-row-name" }, [
              q.supplier || "بدون نام",
              isBest ? el("span", { class: "tag-best" }, "بهترین خرید") : null,
            ]),
            el("div", { class: "supplier-row-sub" }, [
              `خرید: ${formatMoney(q.buyPrice)}`,
              " · ",
              `لیست: ${formatMoney(q.listPrice)}`,
              " · ",
              `P: ${q.paymentP || "—"}`,
            ]),
          ]),
          el("div", { class: "supplier-row-chips" }, [
            el("span", { class: "role-mini l" }, `L ${q.increaseL || "—"}`),
            el("span", { class: "role-mini d" }, `D ${q.decreaseD || "—"}`),
            el("span", { class: "role-mini t" }, `T ${q.valueAddT || "—"}`),
          ]),
        ]),
      );

      if (open) {
        row.append(
          el("div", { class: "supplier-row-body" }, [
            el("div", { class: "form-grid" }, [
              field("نام تأمین‌کننده", textInput(q.supplier || "", (v) => {
                q.supplier = v;
                renderProduct();
              })),
              field("قیمت لیست", textInput(q.listPrice ?? "", (v) => {
                q.listPrice = Number(v) || 0;
                renderProduct();
              }, { type: "number" })),
              field("قیمت خرید", textInput(q.buyPrice ?? "", (v) => {
                q.buyPrice = Number(v) || 0;
                renderProduct();
              }, { type: "number" })),
            ]),
            inquiryRoleFields(q, () => renderProduct()),
          ]),
        );
      }
      list.append(row);
    });
    wrap.append(list);
  }

  wrap.append(
    el("div", { class: "inline-actions", style: "margin-top:14px" }, [
      el("button", {
        type: "button",
        class: "btn",
        onClick: () => {
          const p = state.productDraft;
          p.inquiries = p.inquiries || [];
          p.inquiries.push({
            supplier: `تأمین‌کننده ${p.inquiries.length + 1}`,
            listPrice: p.listPrice || 0,
            buyPrice: 0,
            increaseL: p.increaseL || "",
            decreaseD: p.decreaseD || "",
            valueAddT: p.valueAddT || "",
            paymentP: p.paymentP || "نقدی",
          });
          state.expandedInquiry = p.inquiries.length - 1;
          renderProduct();
        },
      }, "+ افزودن استعلام تأمین‌کننده"),
    ]),
  );
  return wrap;
}

function renderCompareTable() {
  const host = document.getElementById("compareTableHost");
  host.innerHTML = "";
  host.append(el("div", { style: "padding:12px 16px 16px" }, buildSupplierList()));
}

function field(label, input) {
  return el("div", { class: "field" }, [el("label", {}, label), input]);
}

function textInput(value, onInput, opts = {}) {
  const input = el("input", {
    type: opts.type || "text",
    value: value ?? "",
    placeholder: opts.placeholder || "",
  });
  if (opts.readonly) input.readOnly = true;
  input.addEventListener("input", (e) => onInput(e.target.value));
  return input;
}

function isStepDone(stepId) {
  const p = state.productDraft;
  if (!p) return false;
  switch (stepId) {
    case "type":
      return true;
    case "master":
      return Boolean(p.code && p.title);
    case "category":
      return Array.isArray(p.hierarchy) && p.hierarchy.length > 0 && p.hierarchy.every((h) => String(h.name || "").trim());
    case "tech":
      return Object.values(p.attrs || {}).some((v) => String(v).trim());
    case "supplier":
      return (p.inquiries || []).some((q) => parseMoney(q.buyPrice));
    case "stock":
      return p.stock != null;
    default:
      return false;
  }
}

function renderProduct() {
  const found = findFamily(state.familyId);
  if (!found || !state.productDraft) return renderHome();
  const { family } = found;
  const p = state.productDraft;
  const steps = productSteps();
  if (state.stepIndex < 0) state.stepIndex = 0;
  if (state.stepIndex >= steps.length) state.stepIndex = steps.length - 1;
  const step = steps[state.stepIndex];

  showView("product");
  document.getElementById("pageTitle").textContent = p.title;
  document.getElementById("domainPill").textContent = p.code;

  // rail
  const rail = document.getElementById("stepRail");
  rail.innerHTML = "";
  steps.forEach((s, i) => {
    const done = isStepDone(s.id);
    rail.append(
      el("button", {
        type: "button",
        class: `step-item${i === state.stepIndex ? " active" : ""}${done ? " done" : ""}`,
        onClick: () => { state.stepIndex = i; renderProduct(); },
      }, [
        el("div", { class: "step-index" }, done && i !== state.stepIndex ? "✓" : String(i + 1)),
        el("div", {}, [
          el("div", { class: "step-item-title" }, s.title),
          el("div", { class: "step-item-role" }, `${s.role.fa} · ${s.role.label}`),
        ]),
      ]),
    );
  });

  const banner = document.getElementById("roleBanner");
  banner.innerHTML = "";
  banner.append(
    el("div", { class: "role-chip", style: `background:${step.role.color}` }, [
      el("span", {}, step.role.fa),
      el("small", {}, `نقش ${step.role.label}`),
    ]),
    el("span", {
      class: `access-tag${step.role.access === "read" ? " read" : ""}`,
    }, step.role.access === "read" ? "فقط خواندن" : "نوشتن این مرحله"),
    (() => {
      const best = pickBestInquiry(p.inquiries);
      return best
        ? el("span", { class: "best-chip" }, ["بهترین الآن: ", best.supplier, " · ", formatMoney(best.buy)])
        : el("span", { class: "best-chip empty" }, "بدون بهترین خرید");
    })(),
  );

  document.getElementById("stepGuidance").innerHTML = "";
  document.getElementById("stepGuidance").append(
    el("h2", {}, step.title),
    el("p", {}, step.guidance),
  );

  const panel = document.getElementById("stepPanel");
  panel.innerHTML = "";
  panel.append(renderStepPanel(step.id, family, p));

  const prev = document.getElementById("prevBtn");
  const next = document.getElementById("nextBtn");
  prev.disabled = state.stepIndex <= 0;
  next.textContent = state.stepIndex >= steps.length - 1 ? "پایان" : "بعدی";
  prev.onclick = () => {
    if (state.stepIndex > 0) {
      state.stepIndex -= 1;
      renderProduct();
    }
  };
  next.onclick = () => {
    if (state.stepIndex < steps.length - 1) {
      state.stepIndex += 1;
      renderProduct();
    } else {
      document.getElementById("compareDock").scrollIntoView({ behavior: "smooth" });
    }
  };

  document.getElementById("progressPill").textContent =
    `${steps.filter((s) => isStepDone(s.id)).length} از ${steps.length} کامل`;

  renderCompareTable();
}

function renderStepPanel(stepId, family, p) {
  if (stepId === "master") {
    return el("div", { class: "card" }, [
      el("h3", {}, "مشخصات محصول"),
      el("div", { class: "form-grid" }, [
        field("کد", textInput(p.code, (v) => { p.code = v; })),
        field("واحد", textInput(p.unit, (v) => { p.unit = v; })),
        el("div", { class: "field full" }, [
          el("label", {}, "نام"),
          textInput(p.title, (v) => { p.title = v; }),
        ]),
        field("قیمت لیست", textInput(p.listPrice, (v) => { p.listPrice = Number(v) || 0; }, { type: "number" })),
        field("خانواده PLIST", textInput(family.title, () => {}, { readonly: true })),
      ]),
    ]);
  }
  if (stepId === "category") {
    if (!Array.isArray(p.hierarchy) || !p.hierarchy.length) {
      p.hierarchy = [{ name: "" }];
    }
    const list = el("div", { class: "hierarchy-list" });
    p.hierarchy.forEach((level, idx) => {
      list.append(
        el("div", { class: "level-row" }, [
          el("div", { class: "level-badge" }, String(idx + 1)),
          textInput(level.name, (v) => {
            level.name = v;
            // live path preview only — full re-render on add/remove
            const path = document.getElementById("categoryPathPreview");
            if (path) {
              path.textContent = p.hierarchy.map((h) => h.name || "…").filter(Boolean).join(" › ");
            }
          }, { placeholder: idx === 0 ? "دسته اصلی (مثلاً کمپرسور)" : `زیر‌دسته سطح ${idx + 1}` }),
          el("button", {
            type: "button",
            class: "btn danger",
            onClick: () => {
              if (p.hierarchy.length <= 1) return;
              p.hierarchy.splice(idx, 1);
              renderProduct();
            },
          }, "حذف"),
        ]),
      );
    });
    return el("div", { class: "card-grid" }, [
      el("div", { class: "card" }, [
        el("h3", {}, "تعریف دسته بندی محصول"),
        el("p", { class: "hint" }, "هر ردیف یک سطح از هایِرَکی است. تعداد سطوح نامحدود است — برخلاف ۵ ستون ثابت Total_Goods."),
        list,
        el("div", { class: "inline-actions", style: "margin-top:12px" }, [
          el("button", {
            type: "button",
            class: "btn",
            onClick: () => {
              p.hierarchy.push({ name: "" });
              renderProduct();
            },
          }, "+ افزودن سطح دسته"),
        ]),
      ]),
      el("div", { class: "card" }, [
        el("h3", {}, "مسیر دسته بندی"),
        el("p", { class: "hint" }, "پیش‌نمایش مسیر نهایی محصول در کاتالوگ:"),
        el("div", {
          id: "categoryPathPreview",
          class: "metric",
          style: "font-size:1rem;font-weight:700;margin-top:8px",
        }, p.hierarchy.map((h) => h.name || "…").join(" › ")),
      ]),
    ]);
  }
  if (stepId === "tech") {
    const sheet = getSkuSheet(family);
    const grid = el("div", { class: "form-grid" });
    (sheet?.typeAttributes || []).forEach((a) => {
      grid.append(field(a.label, textInput(p.attrs?.[a.id] || "", (v) => {
        p.attrs = p.attrs || {};
        p.attrs[a.id] = v;
      })));
    });
    return el("div", { class: "card" }, [
      el("h3", {}, "مشخصات اختصاصی"),
      grid,
    ]);
  }
  if (stepId === "supplier") {
    return el("div", { class: "card" }, [
      el("h3", {}, "استعلام تأمین‌کنندگان"),
      el("p", { class: "hint" }, "روی فلش هر ردیف کلیک کنید تا جزئیات و نقش‌های L / D- / T / P همان استعلام باز شود."),
      (() => {
        const best = pickBestInquiry(p.inquiries);
        return el("div", { class: "metric", style: "margin-bottom:14px" }, [
          el("div", { class: "label" }, "بهترین خرید فعلی"),
          el("div", { class: "value", style: "font-size:1.1rem" },
            best ? `${best.supplier} · ${formatMoney(best.buy)}` : "—"),
        ]);
      })(),
      buildSupplierList(),
    ]);
  }
  if (stepId === "stock") {
    return el("div", { class: "card" }, [
      el("h3", {}, "موجودی"),
      field("موجودی (سپیدار — خواندنی)", textInput(p.stock, () => {}, { readonly: true })),
    ]);
  }
  return el("div", {}, "");
}

function goBack() {
  if (state.view === "product") {
    state.productCode = null;
    renderFamily();
  } else if (state.view === "family") {
    state.familyId = null;
    renderHome();
  }
}

document.getElementById("backBtn").addEventListener("click", goBack);

storeReady.then(() => {
  if (isApiOnline()) console.info("[app] catalog from PostgreSQL API");
  renderHome();
});
window.addEventListener("catalog:changed", () => {
  if (state.view === "home") renderHome();
  else if (state.view === "family") renderFamily();
});
