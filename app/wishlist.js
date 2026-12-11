"use client";

import { useSyncExternalStore } from "react";

// The wishlist lives in the browser (localStorage) and holds product ids only. The names and
// prices on the wishlist page are fetched live, so nothing stale or money-shaped is stored.
const KEY = "agrifresh:wishlist";
const EMPTY = Object.freeze([]);
const listeners = new Set();
let cache = { raw: null, ids: EMPTY };

function read() {
  try {
    const raw = window.localStorage.getItem(KEY) ?? "[]";
    if (raw === cache.raw) return cache.ids;
    const parsed = JSON.parse(raw);
    const ids = Array.isArray(parsed) ? parsed.filter((n) => Number.isInteger(n) && n > 0) : [];
    cache = { raw, ids };
    return ids;
  } catch {
    return cache.ids;
  }
}

function write(ids) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Private mode or storage full: keep the heart working for this tab only.
    cache = { raw: null, ids };
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  const onStorage = (e) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useWishlist() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  return {
    ids,
    has: (id) => ids.includes(id),
    toggle: (id) => write(ids.includes(id) ? ids.filter((n) => n !== id) : [...ids, id]),
    remove: (id) => write(ids.filter((n) => n !== id)),
    clear: () => write([]),
  };
}
