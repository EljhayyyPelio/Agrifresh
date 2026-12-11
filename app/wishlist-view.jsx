"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ProductCard from "./product-card";
import { useWishlist } from "./wishlist";

export default function WishlistView({ role }) {
  const wish = useWishlist();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const key = wish.ids.join(",");

  useEffect(() => {
    if (!key) {
      setItems([]);
      return;
    }
    let live = true;
    fetch(`/api/catalog/lookup?ids=${key}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b) => live && (setItems(b.items), setError("")))
      .catch(() => live && setError("Could not load your wishlist. Reload the page."));
    return () => {
      live = false;
    };
  }, [key]);

  if (error) return <p className="alert" role="alert">{error}</p>;
  if (items === null) return <p className="muted">Loading your wishlist…</p>;
  if (items.length === 0) {
    return (
      <div className="empty">
        <h2>Nothing saved yet</h2>
        <p>Tap the heart on any product to keep it here.</p>
        <Link className="btn btn-primary" href="/">
          Browse produce
        </Link>
      </div>
    );
  }
  // Keep only what is still orderable; a retired product quietly drops off the list.
  const shown = items.filter((p) => wish.ids.includes(p.id));
  return (
    <>
      <div className="wish-bar">
        <p className="muted">
          {shown.length} saved item{shown.length === 1 ? "" : "s"}
        </p>
        <button type="button" className="btn btn-quiet" onClick={wish.clear}>
          Clear all
        </button>
      </div>
      <ul className="grid">
        {shown.map((p) => (
          <li key={p.id}>
            <ProductCard p={p} role={role} />
          </li>
        ))}
      </ul>
    </>
  );
}
