import { db } from "./db";

// C1, P1 and P2 share one query shape and one mapping, so the catalog and the product screens can
// never disagree about what a product looks like. Page size is fixed at 24 (D-7).
const PAGE_SIZE = 24;

const COLUMNS = `p.id, p.name, p.description, p.unit, p.price, p.stock_qty, p.image_url, p.is_active,
  c.id AS category_id, c.name AS category_name, f.id AS farm_id, f.name AS farm_name`;
const FROM = `FROM products p
  JOIN farms f ON f.id = p.farm_id
  LEFT JOIN categories c ON c.id = p.category_id`;
const item = (r) => ({
  id: r.id,
  name: r.name,
  description: r.description,
  unit: r.unit,
  price: r.price,
  stockQty: r.stock_qty,
  imageUrl: r.image_url,
  available: r.stock_qty > 0,
  isActive: r.is_active === 1,
  category: r.category_id ? { id: r.category_id, name: r.category_name } : null,
  farm: { id: r.farm_id, name: r.farm_name },
});

// Whitelist: the sort key from the URL picks one of these fixed fragments, it is never interpolated.
const SORTS = {
  featured: "p.id",
  newest: "p.created_at DESC, p.id",
  price_asc: "p.price ASC, p.id",
  price_desc: "p.price DESC, p.id",
  name: "p.name ASC, p.id",
};
export const SORT_OPTIONS = [
  ["featured", "Featured"],
  ["newest", "Newest first"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["name", "Name: A to Z"],
];

export async function listProducts({ categoryId, farmId, page, q, sort, inStock, minPrice, maxPrice } = {}) {
  const where = ["p.is_active = 1", "f.is_active = 1"];
  const params = [];
  const term = String(q ?? "").trim().slice(0, 100);
  if (categoryId) {
    where.push("p.category_id = ?");
    params.push(categoryId);
  }
  if (farmId) {
    where.push("p.farm_id = ?");
    params.push(farmId);
  }
  if (term) {
    // One box searches the produce and the farm (Q37). The wildcards are escaped, so a typed
    // "%" or "_" is a character rather than a pattern.
    // shortcut: LIKE '%term%' cannot use an index; 400 products scan in 1-3 ms. Move to
    // FULLTEXT on products.name when the catalog reaches tens of thousands.
    const like = `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push("(p.name LIKE ? OR f.name LIKE ?)");
    params.push(like, like);
  }
  if (inStock) where.push("p.stock_qty > 0");
  const min = Number(minPrice);
  const max = Number(maxPrice);
  if (minPrice !== undefined && minPrice !== "" && Number.isFinite(min) && min >= 0) {
    where.push("p.price >= ?");
    params.push(min);
  }
  if (maxPrice !== undefined && maxPrice !== "" && Number.isFinite(max) && max >= 0) {
    where.push("p.price <= ?");
    params.push(max);
  }
  const orderBy = Object.hasOwn(SORTS, sort) ? SORTS[sort] : SORTS.featured;
  const from = `${FROM} WHERE ${where.join(" AND ")}`;

  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${from}`, params);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(1, Number(page) || 1), totalPages);

  const [rows] = await db.query(
    `SELECT ${COLUMNS} ${from} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE, (current - 1) * PAGE_SIZE],
  );

  return {
    items: rows.map(item),
    page: current,
    pageSize: PAGE_SIZE,
    total,
    totalPages,
  };
}

// S10. Every product the caller may manage, retired ones included: on the management screen
// is_active is a filter, not a condition. Admin sees every farm (FR-39), a farmer their farms.
// `q` searches the product or its farm, the same pair S1 searches. The list and its pager share
// one filter, so a page and its count cannot disagree.
function managedScope(user, show, q) {
  const where = [];
  const params = [];
  if (user.role === "farmer") {
    where.push("p.farm_id IN (SELECT farm_id FROM farm_members WHERE user_id = ?)");
    params.push(user.id);
  }
  if (show === "active") where.push("p.is_active = 1");
  if (show === "retired") where.push("p.is_active = 0");
  if (q) {
    where.push("(p.name LIKE ? OR f.name LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  return { where: where.length ? `WHERE ${where.join(" AND ")}` : "", params };
}

export async function countManagedProducts(user, show = "active", q = "") {
  const s = managedScope(user, show, q);
  const [rows] = await db.query(`SELECT COUNT(*) AS n ${FROM} ${s.where}`, s.params);
  return Number(rows[0].n);
}

export async function listManagedProducts(user, show = "active", q = "", { limit, offset = 0 } = {}) {
  const s = managedScope(user, show, q);
  const [rows] = await db.query(
    `SELECT ${COLUMNS} ${FROM} ${s.where} ORDER BY p.name, p.id${limit ? " LIMIT ? OFFSET ?" : ""}`,
    limit ? [...s.params, limit, offset] : s.params,
  );
  return rows.map(item);
}

// P2 and the S11 form. Another farm's product is null, so the route answers 404 without
// confirming that it exists (FR-46).
export async function getProduct(id, user) {
  const [rows] = await db.query(`SELECT ${COLUMNS} ${FROM} WHERE p.id = ?`, [id]);
  const row = rows[0];
  if (!row) return null;
  if (user.role === "farmer" && !(user.farms ?? []).some((f) => Number(f.id) === Number(row.farm_id))) {
    return null;
  }
  return item(row);
}

// The S11 farm picker: a farmer's own active farms, every active farm for an admin.
export async function listFarmChoices(user) {
  const [rows] = await db.query(
    `SELECT f.id, f.name FROM farms f
     ${user.role === "farmer" ? "JOIN farm_members m ON m.farm_id = f.id AND m.user_id = ?" : ""}
     WHERE f.is_active = 1 ORDER BY f.name`,
    user.role === "farmer" ? [user.id] : [],
  );
  return rows;
}

// P1/P2 validation (FR-43, FR-44). P2 is a patch: only the keys the body carries are checked and
// written, and farmId is never patchable, so a product cannot change farm (FR-46). The value keys
// are column names because both routes build their statement from them.
const PRICE = /^\d{1,8}(\.\d{1,2})?$/;

export function productFields(body, patch = false) {
  const given = (key) => !patch || Object.hasOwn(body, key);
  const values = {};
  const fields = {};

  if (given("name")) {
    values.name = String(body.name ?? "").trim();
    if (!values.name) fields.name = "Required.";
    else if (values.name.length > 150) fields.name = "Up to 150 characters.";
  }
  if (given("description")) values.description = String(body.description ?? "").trim() || null;
  if (given("unit")) {
    values.unit = String(body.unit ?? "").trim();
    if (!values.unit) fields.unit = "Required.";
    else if (values.unit.length > 20) fields.unit = "Up to 20 characters.";
  }
  if (given("price")) {
    values.price = String(body.price ?? "").trim();
    if (!PRICE.test(values.price)) fields.price = "A decimal amount, e.g. 15.00.";
  }
  if (given("stockQty")) {
    values.stock_qty = Number(body.stockQty);
    if (!Number.isInteger(values.stock_qty) || values.stock_qty < 0 || values.stock_qty > 2147483647) {
      fields.stockQty = "A whole number, zero or more.";
    }
  }
  if (given("categoryId")) {
    const raw = body.categoryId;
    values.category_id = raw == null || raw === "" ? null : Number(raw);
    if (values.category_id !== null && (!Number.isInteger(values.category_id) || values.category_id < 1)) {
      fields.categoryId = "A category id, or null.";
    }
  }
  if (given("imageUrl")) {
    values.image_url = String(body.imageUrl ?? "").trim() || null;
    if (values.image_url && values.image_url.length > 255) fields.imageUrl = "Up to 255 characters.";
  }
  if (patch && Object.hasOwn(body, "isActive")) {
    if (typeof body.isActive !== "boolean") fields.isActive = "true or false.";
    else values.is_active = body.isActive ? 1 : 0;
  }
  return { values, fields };
}

export async function listCategories() {
  const [rows] = await db.query("SELECT id, name FROM categories ORDER BY id");
  return rows;
}

// Storefront extras. All read-only and parameterised; none of them touch an order or a cart.

// Categories with how many orderable products each one holds (the home page tiles).
export async function listCategoryCounts() {
  const [rows] = await db.query(
    `SELECT c.id, c.name, COUNT(p.id) AS n
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
       AND p.farm_id IN (SELECT id FROM farms WHERE is_active = 1)
     GROUP BY c.id, c.name ORDER BY c.id`,
  );
  return rows.map((r) => ({ id: r.id, name: r.name, count: Number(r.n) }));
}

// Active farms with their orderable product count (the "Shop by farm" strip).
export async function listFarmCards() {
  const [rows] = await db.query(
    `SELECT f.id, f.name, f.address, COUNT(p.id) AS n
     FROM farms f
     LEFT JOIN products p ON p.farm_id = f.id AND p.is_active = 1
     WHERE f.is_active = 1
     GROUP BY f.id, f.name, f.address ORDER BY f.name`,
  );
  return rows.map((r) => ({ id: r.id, name: r.name, address: r.address, count: Number(r.n) }));
}

export async function catalogStats() {
  const [[row]] = await db.query(
    `SELECT (SELECT COUNT(*) FROM products p JOIN farms f ON f.id = p.farm_id
             WHERE p.is_active = 1 AND f.is_active = 1) AS products,
            (SELECT COUNT(*) FROM farms WHERE is_active = 1) AS farms`,
  );
  return { products: Number(row.products), farms: Number(row.farms) };
}

// The wishlist keeps only product ids in the browser; names and prices are always read live.
export async function productsByIds(ids) {
  const list = [...new Set(ids)].filter((n) => Number.isInteger(n) && n > 0).slice(0, 48);
  if (list.length === 0) return [];
  const [rows] = await db.query(
    `SELECT ${COLUMNS} ${FROM} WHERE p.id IN (?) AND p.is_active = 1 AND f.is_active = 1 ORDER BY p.name`,
    [list],
  );
  return rows.map(item);
}
