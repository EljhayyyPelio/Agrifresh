import Link from "next/link";
import ProductCard from "../product-card";
import { categoryEmoji } from "../product-art";
import { currentUser } from "@/lib/auth";
import {
  SORT_OPTIONS,
  catalogStats,
  listCategories,
  listCategoryCounts,
  listFarmCards,
  listProducts,
} from "@/lib/catalog";
import { cardProps, imageFiles } from "@/lib/storefront";

// S1. Server-rendered catalog: 24 per page. Search, category chips, farm links, sort and the
// filters are all plain links and a GET form, so the page browses without client JavaScript (D-7).
// The product cards are client components only to wake the buttons; their markup is rendered here.
export default async function Home({ searchParams }) {
  const params = await searchParams;
  const categoryId = Number(params.categoryId) || undefined;
  const farmId = Number(params.farmId) || undefined;
  const q = String(params.q ?? "").trim().slice(0, 100);
  const sort = SORT_OPTIONS.some(([k]) => k === params.sort) ? params.sort : "featured";
  const inStock = params.inStock === "1";
  const minPrice = String(params.minPrice ?? "").trim().slice(0, 8);
  const maxPrice = String(params.maxPrice ?? "").trim().slice(0, 8);
  const pageNo = Number(params.page) || 1;

  const user = await currentUser();
  const [catalog, categories, categoryCounts, farms, stats] = await Promise.all([
    listProducts({ categoryId, farmId, q, sort, inStock, minPrice, maxPrice, page: pageNo }),
    listCategories(),
    listCategoryCounts(),
    listFarmCards(),
    catalogStats(),
  ]);

  const filtered = Boolean(q || categoryId || farmId || inStock || minPrice || maxPrice || sort !== "featured");
  const showHero = !filtered && pageNo === 1;

  // Every control keeps the other filters and resets to page 1, so a search survives a chip
  // click and a category survives the next page.
  const state = { categoryId, farmId, q, sort, inStock, minPrice, maxPrice };
  const link = (change = {}) => {
    const next = { ...state, page: 1, ...change };
    const sp = new URLSearchParams();
    if (next.categoryId) sp.set("categoryId", next.categoryId);
    if (next.farmId) sp.set("farmId", next.farmId);
    if (next.q) sp.set("q", next.q);
    if (next.sort && next.sort !== "featured") sp.set("sort", next.sort);
    if (next.inStock) sp.set("inStock", "1");
    if (next.minPrice) sp.set("minPrice", next.minPrice);
    if (next.maxPrice) sp.set("maxPrice", next.maxPrice);
    if (next.page > 1) sp.set("page", next.page);
    const qs = sp.toString();
    return qs ? `/?${qs}#shop` : "/#shop";
  };

  const category = categories.find((c) => c.id === categoryId);
  const farm = farms.find((f) => f.id === farmId);
  const heading = q ? `Results for “${q}”` : farm ? farm.name : category ? category.name : "All produce";
  const images = imageFiles();

  // The pills under the heading say what is filtering the list, each with a one-click clear.
  const pills = [
    q && { label: `“${q}”`, href: link({ q: "" }) },
    category && { label: category.name, href: link({ categoryId: undefined }) },
    farm && { label: farm.name, href: link({ farmId: undefined }) },
    inStock && { label: "In stock only", href: link({ inStock: false }) },
    (minPrice || maxPrice) && {
      label: `₱${minPrice || "0"} – ${maxPrice ? `₱${maxPrice}` : "any"}`,
      href: link({ minPrice: "", maxPrice: "" }),
    },
  ].filter(Boolean);

  return (
    <main id="main">
      {showHero && (
        <>
          <section className="hero">
            <div className="wrap hero-grid">
              <div className="hero-copy">
                <p className="eyebrow">Fresh · Locally grown · Barato!</p>
                <h1>
                  Fresh from the <em>farm</em>, straight to your table.
                </h1>
                <p className="hero-line">Tikang han mga manaragna, tikada ha imo lamesa</p>
                <p className="lede">
                  Order vegetables, fruit and herbs directly from the beloved farms of Leyte. Pay
                  cash when it arrives, or pick it up at the farm.
                </p>
                <div className="hero-cta">
                  <a className="btn btn-primary btn-lg" href="#shop">
                    Shop fresh produce
                  </a>
                  <a className="btn btn-ghost btn-lg" href="#farms">
                    Meet the farms
                  </a>
                </div>
                <dl className="hero-stats">
                  <div>
                    <dt>Products</dt>
                    <dd>{stats.products.toLocaleString("en-PH")}</dd>
                  </div>
                  <div>
                    <dt>Farms</dt>
                    <dd>{stats.farms}</dd>
                  </div>
                  <div>
                    <dt>Categories</dt>
                    <dd>{categories.length}</dd>
                  </div>
                </dl>
              </div>
              <div className="hero-art" aria-hidden="true">
                <span className="blob" />
                <span className="hero-emoji e1">🥬</span>
                <span className="hero-emoji e2">🍅</span>
                <span className="hero-emoji e3">🥕</span>
                <span className="hero-emoji e4">🍍</span>
                <span className="hero-emoji e5">🥭</span>
                <span className="hero-emoji e6">🌽</span>
              </div>
            </div>
          </section>

          <section className="perks wrap" aria-label="Why AgriFresh">
            <ul>
              <li>
                <span aria-hidden="true">🚜</span>
                <div>
                  <strong>Direct from farmers</strong>
                  <p>No middlemen, so the farm sets the price.</p>
                </div>
              </li>
              <li>
                <span aria-hidden="true">🧺</span>
                <div>
                  <strong>One cart, many farms</strong>
                  <p>Each farm confirms and packs its own part.</p>
                </div>
              </li>
              <li>
                <span aria-hidden="true">💵</span>
                <div>
                  <strong>Cash on delivery</strong>
                  <p>Pay when it arrives or at the farm.</p>
                </div>
              </li>
              <li>
                <span aria-hidden="true">📍</span>
                <div>
                  <strong>Delivery or pickup</strong>
                  <p>Your choice at checkout.</p>
                </div>
              </li>
            </ul>
          </section>

          <section className="band wrap" aria-labelledby="cats-h">
            <div className="band-head">
              <h2 id="cats-h">Shop by category</h2>
            </div>
            <ul className="cat-tiles">
              {categoryCounts.map((c) => (
                <li key={c.id}>
                  <Link className="cat-tile" href={link({ categoryId: c.id })}>
                    <span className="cat-emoji" aria-hidden="true">
                      {categoryEmoji(c.id)}
                    </span>
                    <span className="cat-name">{c.name}</span>
                    <span className="cat-count">{c.count} products</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="band wrap" id="farms" aria-labelledby="farms-h">
            <div className="band-head">
              <h2 id="farms-h">Shop by farm</h2>
              <p className="muted">Every product carries the name of the farm that grew it.</p>
            </div>
            <ul className="farm-strip">
              {farms.map((f) => (
                <li key={f.id}>
                  <Link className="farm-card" href={link({ farmId: f.id })}>
                    <span className="farm-badge" aria-hidden="true">
                      {f.name
                        .split(" ")
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join("")}
                    </span>
                    <span className="farm-name">{f.name}</span>
                    <span className="farm-where">{f.address?.split(",").slice(-2).join(",").trim()}</span>
                    <span className="farm-count">{f.count} products</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section className="catalog wrap" id="shop" aria-labelledby="catalog-heading">
        <div className="catalog-bar">
          <div>
            <h2 id="catalog-heading">{heading}</h2>
            <p className="catalog-count">
              {catalog.items.length} of {catalog.total} products
            </p>
          </div>
          <nav className="chips" aria-label="Product categories">
            <Link className="chip" href={link({ categoryId: undefined })} aria-current={categoryId ? undefined : "page"}>
              All
            </Link>
            {categories.map((c) => (
              <Link
                key={c.id}
                className="chip"
                href={link({ categoryId: c.id })}
                aria-current={categoryId === c.id ? "page" : undefined}
              >
                <span aria-hidden="true">{categoryEmoji(c.id)}</span> {c.name}
              </Link>
            ))}
          </nav>
        </div>

        <form className="filters" method="get" action="/#shop">
          {categoryId && <input type="hidden" name="categoryId" value={categoryId} />}
          {farmId && <input type="hidden" name="farmId" value={farmId} />}
          {q && <input type="hidden" name="q" value={q} />}
          <label className="filter">
            <span>Sort by</span>
            <select name="sort" defaultValue={sort}>
              {SORT_OPTIONS.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="filter filter-price">
            <span>Price (₱)</span>
            <div>
              <input type="number" name="minPrice" min="0" step="1" inputMode="numeric" placeholder="Min" defaultValue={minPrice} aria-label="Minimum price" />
              <i aria-hidden="true">–</i>
              <input type="number" name="maxPrice" min="0" step="1" inputMode="numeric" placeholder="Max" defaultValue={maxPrice} aria-label="Maximum price" />
            </div>
          </div>
          <label className="filter filter-check">
            <input type="checkbox" name="inStock" value="1" defaultChecked={inStock} />
            <span>In stock only</span>
          </label>
          <button className="btn btn-primary" type="submit">
            Apply
          </button>
          {filtered && (
            <Link className="btn btn-quiet" href="/#shop">
              Reset
            </Link>
          )}
        </form>

        {pills.length > 0 && (
          <ul className="pills" aria-label="Active filters">
            {pills.map((p) => (
              <li key={p.label}>
                <Link className="pill" href={p.href} aria-label={`Remove filter ${p.label}`}>
                  {p.label} <span aria-hidden="true">×</span>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {catalog.items.length === 0 ? (
          <div className="empty">
            <h3>{q ? `Nothing matches “${q}”.` : "No products match these filters."}</h3>
            <p>Try another search, loosen the filters, or browse everything.</p>
            <Link className="btn btn-secondary" href="/#shop">
              Show all produce
            </Link>
          </div>
        ) : (
          <ul className="grid">
            {catalog.items.map((p) => (
              <li key={p.id}>
                <ProductCard p={cardProps(p, images)} role={user?.role} />
              </li>
            ))}
          </ul>
        )}

        {catalog.totalPages > 1 && (
          <nav className="pagination" aria-label="Catalog pages">
            {catalog.page > 1 ? (
              <Link className="page-link" href={link({ page: catalog.page - 1 })} rel="prev">
                Previous
              </Link>
            ) : (
              <span className="page-link disabled" aria-disabled="true">
                Previous
              </span>
            )}
            {pageItems(catalog.page, catalog.totalPages).map((n, i) =>
              n === null ? (
                <span key={`gap-${i}`} className="page-gap">
                  …
                </span>
              ) : n === catalog.page ? (
                <span key={n} className="page-link" aria-current="page">
                  {n}
                </span>
              ) : (
                <Link key={n} className="page-link" href={link({ page: n })}>
                  {n}
                </Link>
              ),
            )}
            {catalog.page < catalog.totalPages ? (
              <Link className="page-link" href={link({ page: catalog.page + 1 })} rel="next">
                Next
              </Link>
            ) : (
              <span className="page-link disabled" aria-disabled="true">
                Next
              </span>
            )}
          </nav>
        )}
      </section>

      {showHero && (
        <section className="how wrap" aria-labelledby="how-h">
          <h2 id="how-h">How AgriFresh works</h2>
          <ol>
            <li>
              <span className="step-n">1</span>
              <h3>Pick your produce</h3>
              <p>Search or browse. Every item shows the farm that grew it.</p>
            </li>
            <li>
              <span className="step-n">2</span>
              <h3>Check out once</h3>
              <p>One order, even from several farms. Choose delivery or farm pickup.</p>
            </li>
            <li>
              <span className="step-n">3</span>
              <h3>Each farm confirms</h3>
              <p>Every farm packs and confirms its own part, and you track each one.</p>
            </li>
            <li>
              <span className="step-n">4</span>
              <h3>Pay when it arrives</h3>
              <p>Cash on delivery, or at the farm when you pick it up.</p>
            </li>
          </ol>
        </section>
      )}
    </main>
  );
}

// 1 … current-1 current current+1 … last, with null marking an ellipsis.
function pageItems(current, total) {
  const keep = new Set(
    [1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total),
  );
  const numbers = [...keep].sort((a, b) => a - b);
  const items = [];
  numbers.forEach((n, i) => {
    if (i > 0 && n - numbers[i - 1] > 1) items.push(null);
    items.push(n);
  });
  return items;
}
