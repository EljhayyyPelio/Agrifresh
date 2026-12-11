"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AddToCart from "./add-to-cart";
import { productArt } from "./product-art";
import { useWishlist } from "./wishlist";

const LOW_STOCK = 10;

function Heart({ filled }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4 2.2h4C14.6 6.1 16 5 18 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function stockBadge(p) {
  if (!p.available) return { cls: "stock out", text: "Sold out" };
  if (p.stockQty <= LOW_STOCK) return { cls: "stock low", text: `Only ${p.stockQty} left` };
  return { cls: "stock", text: `${p.stockQty} in stock` };
}

function Media({ p, big = false }) {
  const art = productArt(p.name, p.category?.id);
  return p.imageSrc ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.imageSrc} alt={`${p.name} from ${p.farm.name}`} width="400" height="300" loading="lazy" />
  ) : (
    <div className={big ? "art art-big" : "art"} style={{ background: art.background }} aria-hidden="true">
      <span className="art-emoji">{art.emoji}</span>
    </div>
  );
}

// One product card: heart, quick view and add-to-cart. Rendered on the server like before; the
// browser only wakes the buttons. `role` decides what the add control says.
export default function ProductCard({ p, role }) {
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const wish = useWishlist();
  const liked = wish.has(p.id);
  const badge = stockBadge(p);

  useEffect(() => {
    const el = dialog.current;
    if (open && el && !el.open) el.showModal();
  }, [open]);

  const heartLabel = liked ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`;

  return (
    <article className={p.available ? "card" : "card is-out"}>
      <div className="card-media">
        <button type="button" className="media-hit" onClick={() => setOpen(true)} aria-label={`Quick view: ${p.name}`}>
          <Media p={p} />
        </button>
        <span className={badge.cls}>{badge.text}</span>
        <button
          type="button"
          className="heart"
          aria-pressed={liked}
          aria-label={heartLabel}
          title={heartLabel}
          onClick={() => wish.toggle(p.id)}
        >
          <Heart filled={liked} />
        </button>
        <span className="quick-hint" aria-hidden="true">
          Quick view
        </span>
      </div>

      <div className="card-body">
        <p className="farm">
          <Link href={`/?farmId=${p.farm.id}`}>{p.farm.name}</Link>
        </p>
        <h3>
          <button type="button" className="title-btn" onClick={() => setOpen(true)}>
            {p.name}
          </button>
        </h3>
        {p.category && <p className="cat-tag">{p.category.name}</p>}
        <p className="price-row">
          <span className="price">{p.priceLabel}</span>
          <span className="unit">/ {p.unit}</span>
        </p>
        <AddToCart productId={p.id} name={p.name} max={p.stockQty} available={p.available} role={role} />
      </div>

      {open && (
        <dialog
          ref={dialog}
          className="qv"
          aria-label={`${p.name} details`}
          onClose={() => setOpen(false)}
          onClick={(e) => e.target === dialog.current && dialog.current.close()}
        >
          <div className="qv-inner">
            <button type="button" className="qv-close" aria-label="Close" onClick={() => dialog.current?.close()}>
              ×
            </button>
            <div className="qv-media">
              <Media p={p} big />
              <span className={badge.cls}>{badge.text}</span>
            </div>
            <div className="qv-body">
              <p className="farm">
                <Link href={`/?farmId=${p.farm.id}`}>{p.farm.name}</Link>
              </p>
              <h2>{p.name}</h2>
              {p.category && <p className="cat-tag">{p.category.name}</p>}
              <p className="price-row">
                <span className="price price-lg">{p.priceLabel}</span>
                <span className="unit">/ {p.unit}</span>
              </p>
              <p className="qv-desc">{p.description || `Fresh ${p.name.toLowerCase()} from ${p.farm.name}.`}</p>
              <ul className="qv-facts">
                <li>🚜 Picked and packed by the farm</li>
                <li>💵 Cash on delivery or at farm pickup</li>
              </ul>
              <AddToCart
                productId={p.id}
                name={p.name}
                max={p.stockQty}
                available={p.available}
                role={role}
                large
              />
              <button type="button" className="btn btn-secondary qv-wish" aria-pressed={liked} onClick={() => wish.toggle(p.id)}>
                <Heart filled={liked} /> {liked ? "Saved to wishlist" : "Save to wishlist"}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </article>
  );
}
