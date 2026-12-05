import { prisma } from "../db/prisma.js";

function buildTree(nodes, parentId = null) {
  return nodes
    .filter((n) => (n.parentId || null) === parentId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa"))
    .map((n) => ({
      id: n.id,
      name: n.name,
      code: n.code || "",
      discount: n.discount || "",
      active: n.active !== false,
      children: buildTree(nodes, n.id),
    }));
}

function leavesFromTree(nodes, out = []) {
  for (const n of nodes || []) {
    if (!n.children?.length) out.push(n);
    else leavesFromTree(n.children, out);
  }
  return out;
}

export async function getCatalogSnapshot() {
  const [categories, allNodes, brands, suppliers, units, payments, types, sheets, products, inquiries] =
    await Promise.all([
      prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { title: "asc" }] }),
      prisma.categoryNode.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
      prisma.brand.findMany({ orderBy: { name: "asc" } }),
      prisma.supplier.findMany({ orderBy: { name: "asc" } }),
      prisma.unit.findMany({ orderBy: { name: "asc" } }),
      prisma.paymentTerm.findMany({ orderBy: { name: "asc" } }),
      prisma.productType.findMany({
        include: { attributes: { orderBy: { sortOrder: "asc" } } },
        orderBy: { name: "asc" },
      }),
      prisma.skuSheet.findMany({ orderBy: { id: "asc" } }),
      prisma.product.findMany({ orderBy: { code: "asc" } }),
      prisma.inquiry.findMany({ orderBy: { supplierName: "asc" } }),
    ]);

  const nodesByCat = {};
  allNodes.forEach((n) => {
    (nodesByCat[n.categoryId] ||= []).push(n);
  });

  const inquiriesByProduct = {};
  inquiries.forEach((q) => {
    (inquiriesByProduct[q.productId] ||= []).push({
      supplier: q.supplierName,
      listPrice: Number(q.listPrice) || 0,
      buyPrice: Number(q.buyPrice) || 0,
      increaseL: q.increaseL || "",
      decreaseD: q.decreaseD || "",
      valueAddT: q.valueAddT || "",
      paymentP: q.paymentP || "نقدی",
      note: q.note || "",
    });
  });

  const shapedCategories = categories.map((c) => {
    const tree = buildTree(nodesByCat[c.id] || []);
    const leaves = leavesFromTree(tree);
    const meta = Object.fromEntries((nodesByCat[c.id] || []).map((n) => [n.id, n]));
    return {
      id: c.id,
      code: c.code || "",
      title: c.title,
      domain: c.domainTitle || "کمپرسور",
      discount: c.discount || "",
      active: c.active !== false,
      tree,
      families: leaves.map((leaf) => {
        const m = meta[leaf.id] || {};
        return {
          id: leaf.id,
          code: leaf.code || m.code || "",
          title: leaf.name || m.name || "",
          increaseL: m.increaseL || "",
          decreaseD:
            leaf.discount !== "" && leaf.discount != null ? leaf.discount : m.discount || "",
          valueAddT: m.valueAddT || "",
          paymentP: m.paymentP || "نقدی",
          bestSupplier: m.bestSupplier || "",
          skuSheet: m.skuSheetKey || null,
          updated: m.updatedLabel || "",
          active: leaf.active !== false,
        };
      }),
    };
  });

  const skuSheets = {};
  sheets.forEach((sh) => {
    skuSheets[sh.id] = {
      familyCode: sh.familyCode || "",
      familyTitle: sh.familyTitle || "",
      typeAttributes: [],
      products: [],
    };
  });

  products.forEach((p) => {
    const sheetId = p.sheetId || "orphan";
    if (!skuSheets[sheetId]) {
      skuSheets[sheetId] = {
        familyCode: "",
        familyTitle: sheetId,
        typeAttributes: [],
        products: [],
      };
    }
    skuSheets[sheetId].products.push({
      code: p.code,
      title: p.title || "",
      unit: p.unitName || "دستگاه",
      brand: p.brandName || "",
      stock: p.stock || "0",
      listPrice: Number(p.listPrice) || 0,
      decreaseD: p.decreaseD || "",
      valueAddT: p.valueAddT || "",
      paymentP: p.paymentP || "نقدی",
      attrs: p.attrs || {},
      inquiries: inquiriesByProduct[p.id] || [],
    });
  });

  return {
    version: 2,
    categories: shapedCategories,
    skuSheets,
    suppliers: suppliers.map((s) => ({
      id: s.id,
      name: s.name,
      contact: s.contact || "",
      paymentDefault: s.paymentDefault || "نقدی",
      note: s.note || "",
      active: s.active !== false,
    })),
    brands: brands.map((b) => ({
      id: b.id,
      name: b.name,
      note: b.note || "",
      active: b.active !== false,
    })),
    productTypes: types.map((t) => ({
      id: t.id,
      name: t.name,
      source: t.source || "admin",
      hierarchyDefaults: t.hierarchyDefaults || [],
      attributes: (t.attributes || []).map((a) => ({
        id: a.attrKey,
        label: a.label,
        type: a.dataType || "text",
      })),
    })),
    units: units.map((u) => ({ id: u.id, name: u.name })),
    paymentTerms: payments.map((p) => ({ id: p.id, name: p.name })),
  };
}

export async function adminStats() {
  const [categories, families, products, suppliers, brands, types, units, payments] =
    await Promise.all([
      prisma.category.count(),
      prisma.categoryNode.count({ where: { children: { none: {} } } }),
      prisma.product.count(),
      prisma.supplier.count(),
      prisma.brand.count(),
      prisma.productType.count(),
      prisma.unit.count(),
      prisma.paymentTerm.count(),
    ]);
  return { categories, families, products, suppliers, brands, types, units, payments };
}

export async function listCategories() {
  const snap = await getCatalogSnapshot();
  return snap.categories;
}

export async function upsertCategory(cat) {
  const data = {
    domainTitle: cat.domain || "کمپرسور",
    code: cat.code || "",
    title: cat.title || "",
    discount: cat.discount || "",
    active: cat.active !== false,
  };
  if (cat.id) {
    await prisma.category.upsert({
      where: { id: cat.id },
      create: { id: cat.id, ...data },
      update: data,
    });
  } else {
    const created = await prisma.category.create({ data });
    cat.id = created.id;
  }
  return (await listCategories()).find((c) => c.id === cat.id);
}

export async function deleteCategory(id) {
  await prisma.category.delete({ where: { id } }).catch(() => null);
}

export async function setCategoryMeta(categoryId, meta) {
  const data = {};
  if (meta.title != null) data.title = meta.title;
  if (meta.code != null) data.code = meta.code;
  if (meta.domain != null) data.domainTitle = meta.domain;
  if (meta.discount != null) data.discount = meta.discount;
  if (meta.active != null) data.active = !!meta.active;
  await prisma.category.update({ where: { id: categoryId }, data });
  return (await listCategories()).find((c) => c.id === categoryId);
}

export async function upsertTreeNode(categoryId, pathIds, nodeData) {
  const parentId = pathIds?.length ? pathIds[pathIds.length - 1] : null;
  const id = nodeData.id;
  const data = {
    categoryId,
    parentId,
    code: nodeData.code || "",
    name: nodeData.name || "",
    discount: nodeData.discount ?? "",
    active: nodeData.active !== false,
  };
  const row = id
    ? await prisma.categoryNode.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      })
    : await prisma.categoryNode.create({ data });
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    discount: row.discount,
    active: row.active,
    children: [],
  };
}

export async function deleteTreeNode(categoryId, _pathIds, nodeId) {
  await prisma.categoryNode.deleteMany({ where: { id: nodeId, categoryId } });
}

export async function upsertFamily(categoryId, family) {
  const id = family.id;
  const data = {
    categoryId,
    parentId: null,
    code: family.code || "",
    name: family.title || "",
    discount: family.decreaseD ?? "",
    increaseL: family.increaseL ?? "",
    valueAddT: family.valueAddT ?? "",
    paymentP: family.paymentP ?? "نقدی",
    bestSupplier: family.bestSupplier ?? "",
    skuSheetKey: family.skuSheet ?? null,
    updatedLabel: family.updated || "همین حالا",
    active: family.active !== false,
  };
  if (family.skuSheet) {
    await prisma.skuSheet.upsert({
      where: { id: family.skuSheet },
      create: {
        id: family.skuSheet,
        familyCode: family.code || "",
        familyTitle: family.title || "",
      },
      update: {
        familyCode: family.code || "",
        familyTitle: family.title || "",
      },
    });
  }
  const row = id
    ? await prisma.categoryNode.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      })
    : await prisma.categoryNode.create({ data });
  return {
    id: row.id,
    code: row.code,
    title: row.name,
    increaseL: row.increaseL,
    decreaseD: row.discount,
    valueAddT: row.valueAddT,
    paymentP: row.paymentP,
    bestSupplier: row.bestSupplier,
    skuSheet: row.skuSheetKey,
    updated: row.updatedLabel,
    active: row.active,
  };
}

export async function deleteFamily(categoryId, familyId) {
  await prisma.categoryNode.deleteMany({ where: { id: familyId, categoryId } });
}

export async function upsertProduct(sheetId, product) {
  await prisma.skuSheet.upsert({
    where: { id: sheetId },
    create: { id: sheetId, familyCode: "", familyTitle: sheetId },
    update: {},
  });
  const row = await prisma.product.upsert({
    where: { code: product.code },
    create: {
      code: product.code,
      title: product.title || "",
      sheetId,
      unitName: product.unit || "دستگاه",
      brandName: product.brand || "",
      stock: product.stock ?? "0",
      listPrice: Number(product.listPrice) || 0,
      decreaseD: product.decreaseD ?? "",
      valueAddT: product.valueAddT ?? "",
      paymentP: product.paymentP ?? "نقدی",
      attrs: product.attrs || {},
    },
    update: {
      title: product.title || "",
      sheetId,
      unitName: product.unit || "دستگاه",
      brandName: product.brand || "",
      stock: product.stock ?? "0",
      listPrice: Number(product.listPrice) || 0,
      decreaseD: product.decreaseD ?? "",
      valueAddT: product.valueAddT ?? "",
      paymentP: product.paymentP ?? "نقدی",
      attrs: product.attrs || {},
    },
  });

  if (Array.isArray(product.inquiries)) {
    await prisma.inquiry.deleteMany({ where: { productId: row.id } });
    for (const q of product.inquiries) {
      const name = String(q.supplier || "").trim();
      if (!name) continue;
      let supplier = await prisma.supplier.findUnique({ where: { name } });
      if (!supplier) supplier = await prisma.supplier.create({ data: { name } });
      await prisma.inquiry.create({
        data: {
          productId: row.id,
          supplierId: supplier.id,
          supplierName: name,
          listPrice: Number(q.listPrice) || 0,
          buyPrice: Number(q.buyPrice) || 0,
          increaseL: q.increaseL ?? "",
          decreaseD: q.decreaseD ?? "",
          valueAddT: q.valueAddT ?? "",
          paymentP: q.paymentP ?? "نقدی",
          note: q.note || "",
        },
      });
    }
  }

  return {
    code: row.code,
    title: row.title,
    unit: row.unitName,
    brand: row.brandName,
    stock: row.stock,
    listPrice: Number(row.listPrice) || 0,
    decreaseD: row.decreaseD,
    valueAddT: row.valueAddT,
    paymentP: row.paymentP,
    attrs: row.attrs || {},
    inquiries: product.inquiries || [],
  };
}

export async function deleteProduct(sheetId, code) {
  await prisma.product.deleteMany({ where: { code, sheetId } });
}

export async function ensureSkuSheet(sheetId, meta = {}) {
  const sh = await prisma.skuSheet.upsert({
    where: { id: sheetId },
    create: {
      id: sheetId,
      familyCode: meta.familyCode || "",
      familyTitle: meta.familyTitle || sheetId,
    },
    update: {
      familyCode: meta.familyCode || undefined,
      familyTitle: meta.familyTitle || undefined,
    },
  });
  return {
    familyCode: sh.familyCode,
    familyTitle: sh.familyTitle,
    typeAttributes: [],
    products: [],
  };
}

async function upsertNamed(model, body, map = (b) => b) {
  const data = map(body);
  if (body.id) {
    return model.upsert({
      where: { id: body.id },
      create: { id: body.id, ...data },
      update: data,
    });
  }
  return model.create({ data });
}

export async function upsertSupplier(sup) {
  const row = await upsertNamed(prisma.supplier, sup, (b) => ({
    name: (b.name || "").trim(),
    contact: b.contact || "",
    paymentDefault: b.paymentDefault || "نقدی",
    note: b.note || "",
    active: b.active !== false,
  }));
  return {
    id: row.id,
    name: row.name,
    contact: row.contact,
    paymentDefault: row.paymentDefault,
    note: row.note,
    active: row.active,
  };
}
export async function deleteSupplier(id) {
  await prisma.supplier.delete({ where: { id } }).catch(() => null);
}

export async function upsertBrand(br) {
  const row = await upsertNamed(prisma.brand, br, (b) => ({
    name: (b.name || "").trim(),
    note: b.note || "",
    active: b.active !== false,
  }));
  return { id: row.id, name: row.name, note: row.note, active: row.active };
}
export async function deleteBrand(id) {
  await prisma.brand.delete({ where: { id } }).catch(() => null);
}

export async function upsertUnit(u) {
  const row = await upsertNamed(prisma.unit, u, (b) => ({ name: (b.name || "").trim() }));
  return { id: row.id, name: row.name };
}
export async function deleteUnit(id) {
  await prisma.unit.delete({ where: { id } }).catch(() => null);
}

export async function upsertPaymentTerm(p) {
  const row = await upsertNamed(prisma.paymentTerm, p, (b) => ({ name: (b.name || "").trim() }));
  return { id: row.id, name: row.name };
}
export async function deletePaymentTerm(id) {
  await prisma.paymentTerm.delete({ where: { id } }).catch(() => null);
}

export async function upsertProductType(type) {
  const id = type.id;
  const data = {
    name: type.name || "",
    source: type.source || "admin",
    hierarchyDefaults: type.hierarchyDefaults || [],
  };
  const row = id
    ? await prisma.productType.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      })
    : await prisma.productType.create({ data });

  await prisma.productTypeAttribute.deleteMany({ where: { typeId: row.id } });
  const attrs = type.attributes || [];
  for (let i = 0; i < attrs.length; i++) {
    const a = attrs[i];
    await prisma.productTypeAttribute.create({
      data: {
        typeId: row.id,
        attrKey: a.id || `a${i}`,
        label: a.label || a.id || "",
        dataType: a.type || "text",
        sortOrder: i,
      },
    });
  }
  return {
    id: row.id,
    name: row.name,
    source: row.source,
    hierarchyDefaults: row.hierarchyDefaults || [],
    attributes: attrs,
  };
}
export async function deleteProductType(id) {
  await prisma.productType.delete({ where: { id } }).catch(() => null);
}
