import { productsByIds } from "@/lib/catalog";
import { route } from "@/lib/http";
import { cardProps } from "@/lib/storefront";

// Public, read-only: the wishlist page sends the ids it holds and gets today's name, price and
// stock back. Retired products and inactive farms simply do not come back.
export const GET = route(async (req) => {
  const raw = new URL(req.url).searchParams.get("ids") ?? "";
  const ids = raw
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);
  const items = await productsByIds(ids);
  return Response.json({ items: items.map((p) => cardProps(p)) });
});
