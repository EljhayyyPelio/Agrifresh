"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Brand from "./brand";
import SignOut from "./sign-out";
import { useWishlist } from "./wishlist";

const Icon = ({ children }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

// The header search keeps the text the visitor typed. It sits in its own Suspense boundary
// because reading the query string opts a client component out of static rendering.
function SearchBox() {
  const sp = useSearchParams();
  return (
    <form className="head-search" role="search" method="get" action="/">
      <label className="sr-only" htmlFor="head-q">
        Search produce or a farm
      </label>
      <input
        id="head-q"
        type="search"
        name="q"
        defaultValue={sp.get("q") ?? ""}
        maxLength={100}
        placeholder="Search pechay, mango, a farm…"
      />
      <button type="submit" className="head-search-btn" aria-label="Search">
        <Icon>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </Icon>
      </button>
    </form>
  );
}

function WishlistLink({ active }) {
  const { ids } = useWishlist();
  return (
    <Link className="icon-link" href="/wishlist" aria-current={active ? "page" : undefined} aria-label={`Wishlist, ${ids.length} saved`}>
      <Icon>
        <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.7 5 6 5c2 0 3.4 1.1 4 2.2h4C14.6 6.1 16 5 18 5c3.3 0 5.1 3.4 3.6 6.8C19.5 16.4 12 21 12 21z" />
      </Icon>
      <span className="icon-label">Wishlist</span>
      {ids.length > 0 && <span className="badge">{ids.length}</span>}
    </Link>
  );
}

// C1. One public header and footer for the catalog and the customer screens, rendered once by the
// (site) layout. Presentational: the layout passes the session it already holds.
export function SiteHeader({ user = null, signedIn = Boolean(user), cartCount = 0, current }) {
  const path = usePathname();
  const page =
    current ??
    (path === "/"
      ? "catalog"
      : path.startsWith("/cart")
        ? "cart"
        : path.startsWith("/orders")
          ? "orders"
          : path.startsWith("/wishlist")
            ? "wishlist"
            : path.startsWith("/login")
              ? "login"
              : path.startsWith("/register")
                ? "register"
                : path.startsWith("/account")
                  ? "account"
                  : "");
  const customer = user?.role === "customer" || (signedIn && !user);
  const staff = user?.role === "farmer" || user?.role === "admin";

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="announce">
        <p className="wrap">
          🚜 Straight from Leyte farms to your table · Cash on delivery or farm pickup
        </p>
      </div>
      <header className="site-head">
        <div className="wrap head-row">
          <Link href="/" className="brand">
            <Brand />
          </Link>

          <Suspense fallback={<div className="head-search" />}>
            <SearchBox />
          </Suspense>

          <nav className="site-nav" aria-label="Main">
            {signedIn && page !== "catalog" && (
              <Link className="nav-link nav-shop" href="/">
                Shop
              </Link>
            )}
            <WishlistLink active={page === "wishlist"} />
            {customer && (
              <>
                <Link
                  className="icon-link"
                  href="/cart"
                  aria-current={page === "cart" ? "page" : undefined}
                  aria-label={`Cart${cartCount ? `, ${cartCount} item${cartCount === 1 ? "" : "s"}` : ""}`}
                >
                  <Icon>
                    <path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1" />
                    <circle cx="9.5" cy="19.5" r="1.4" />
                    <circle cx="17" cy="19.5" r="1.4" />
                  </Icon>
                  <span className="icon-label">Cart</span>
                  {cartCount > 0 && <span className="badge badge-cart">{cartCount}</span>}
                </Link>
                <Link className="nav-link" href="/orders" aria-current={page === "orders" ? "page" : undefined}>
                  Orders
                </Link>
              </>
            )}
            {staff && (
              <Link className="nav-link" href="/staff/legs">
                Staff Workspace
              </Link>
            )}
            {signedIn ? (
              <>
                {user?.full_name && (
                  <Link
                    className="nav-link user-name"
                    href="/account"
                    aria-current={page === "account" ? "page" : undefined}
                  >
                    {user.full_name}
                  </Link>
                )}
                <span className="sign-out">
                  <SignOut />
                </span>
              </>
            ) : (
              <>
                <Link className="nav-link" href="/login" aria-current={page === "login" ? "page" : undefined}>
                  Log in
                </Link>
                <Link
                  className="btn btn-primary nav-register"
                  href="/register"
                  aria-current={page === "register" ? "page" : undefined}
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ user = null, signedIn = Boolean(user) }) {
  return (
    <footer className="site-foot">
      <div className="wrap foot-grid">
        <div className="foot-about">
          <p className="foot-brand">
            <Brand />
          </p>
          <p className="foot-note">
            Fresh produce from Leyte farms. Delivery or farm pickup, cash on delivery. One order can
            span several farms, and each farm confirms its own part.
          </p>
        </div>
        <nav className="foot-col" aria-label="Shop">
          <h2>Shop</h2>
          <Link href="/">All produce</Link>
          <Link href="/?categoryId=1">Leafy Greens</Link>
          <Link href="/?categoryId=3">Fruits</Link>
          <Link href="/wishlist">Wishlist</Link>
        </nav>
        <nav className="foot-col" aria-label="Account">
          <h2>Account</h2>
          {signedIn ? (
            <>
              <Link href="/orders">Your orders</Link>
              <Link href="/account">Your account</Link>
            </>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/register">Register</Link>
            </>
          )}
        </nav>
        <div className="foot-col">
          <h2>How you pay</h2>
          <p>💵 Cash when it arrives</p>
          <p>🚜 Or pay at the farm on pickup</p>
        </div>
      </div>
      <div className="wrap foot-bottom">
        <p>© {new Date().getFullYear()} AgriFresh · Made for Leyte farmers and families</p>
      </div>
    </footer>
  );
}
