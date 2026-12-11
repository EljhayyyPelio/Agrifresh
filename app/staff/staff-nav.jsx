"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/staff", "Overview", "🏠"],
  ["/staff/legs", "Legs", "📋"],
  ["/staff/farms", "Farms", "🌾"],
  ["/staff/products", "Products", "🥕"],
  ["/staff/reports", "Reports", "📊"],
  ["/", "Catalog", "🛒"],
];

// DESIGN.md §5: nav order mirrors the demo script, and the pending count on Legs is the only
// "notification". Client-side only to mark the current page (aria-current) and carry that count.
export default function StaffNav({ pending = 0, role }) {
  const path = usePathname();
  const current = (href) =>
    href === "/" || href === "/staff" ? path === href : path.startsWith(href);
  const items =
    role === "admin"
      ? [...ITEMS.slice(0, 5), ["/staff/users", "Accounts", "👥"], ITEMS[5]]
      : ITEMS;

  return (
    <nav className="staff-nav" aria-label="Staff">
      {items.map(([href, label, icon]) => (
        <Link
          key={href}
          className="nav-link"
          href={href}
          aria-current={current(href) ? "page" : undefined}
          aria-label={href === "/staff/legs" && pending > 0 ? `Legs, ${pending} pending` : undefined}
        >
          <span className="nav-ico" aria-hidden="true">
            {icon}
          </span>
          {label}
          {href === "/staff/legs" && pending > 0 && (
            <span className="nav-count" aria-hidden="true">
              {pending}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
