import { readdirSync } from "node:fs";
import path from "node:path";
import { money, toCents } from "./money";

// Server-only helpers shared by the catalog page and the wishlist lookup route.

// The seed points image_url at /images/products/<slug>.jpg and the files are optional, so read
// the folder once per render and show a photo only when it exists.
export function imageFiles() {
  try {
    return new Set(readdirSync(path.join(process.cwd(), "public", "images", "products")));
  } catch {
    return new Set();
  }
}

// The plain object a product card needs. Money is formatted here, on the server (Q18).
export function cardProps(p, images = imageFiles()) {
  const file = p.imageUrl ? p.imageUrl.split("/").pop() : null;
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    unit: p.unit,
    priceLabel: money(toCents(p.price)),
    stockQty: p.stockQty,
    available: p.available,
    imageSrc: file && images.has(file) ? p.imageUrl : null,
    category: p.category,
    farm: p.farm,
  };
}
