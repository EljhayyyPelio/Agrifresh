import Link from "next/link";
import { redirect } from "next/navigation";
import StatusChip from "../status-chip";
import { DayChart } from "./reports/charts";
import { currentUser } from "@/lib/auth";
import { when } from "@/lib/datetime";
import { listLegs, pendingLegCount } from "@/lib/legs";
import { money, toCents } from "@/lib/money";
import { parseRange, salesReport, stockAlerts } from "@/lib/reports";

// Staff overview: the numbers a farmer or admin wants before opening the queue. Every figure comes
// from the same functions the Legs and Reports screens use, so the dashboard cannot disagree with
// them, and scope (own farms vs every farm) is applied there, not here.
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const greeting = () => {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Manila" }).format(new Date()),
  );
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
};

export default async function StaffOverviewPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (user.role === "customer") redirect("/orders");

  const range = parseRange({ from: day(-29), to: day(0) });
  const [pending, sales, waiting, alerts] = await Promise.all([
    pendingLegCount(user),
    salesReport(user, range),
    listLegs(user, { status: "pending", limit: 5 }),
    stockAlerts(user, 20),
  ]);
  const first = user.full_name?.split(" ")[0] ?? "there";
  const lowShown = alerts.slice(0, 6);

  return (
    <main className="overview">
      <header className="ov-hero">
        <div>
          <p className="ov-eyebrow">{user.role === "admin" ? "Admin workspace" : "Farm workspace"}</p>
          <h1>
            {greeting()}, {first} <span aria-hidden="true">👋</span>
          </h1>
          <p className="ov-sub">
            {user.role === "admin"
              ? "Here is how every farm on AgriFresh is doing."
              : "Here is how your farms are doing."}{" "}
            Figures cover the last 30 days.
          </p>
        </div>
        <div className="ov-actions">
          <Link className="btn btn-primary" href="/staff/legs?status=pending">
            Work the queue
          </Link>
          <Link className="btn btn-secondary" href="/staff/products/new">
            Add a product
          </Link>
        </div>
      </header>

      <ul className="kpis">
        <li className="kpi kpi-warn">
          <span className="kpi-icon" aria-hidden="true">⏳</span>
          <div>
            <p className="kpi-label">Legs waiting</p>
            <p className="kpi-value">{pending}</p>
            <Link className="kpi-link" href="/staff/legs?status=pending">
              Open the queue →
            </Link>
          </div>
        </li>
        <li className="kpi">
          <span className="kpi-icon" aria-hidden="true">💰</span>
          <div>
            <p className="kpi-label">Revenue</p>
            <p className="kpi-value">{money(toCents(sales.revenue))}</p>
            <Link className="kpi-link" href="/staff/reports">
              Full reports →
            </Link>
          </div>
        </li>
        <li className="kpi">
          <span className="kpi-icon" aria-hidden="true">📦</span>
          <div>
            <p className="kpi-label">Legs placed (not cancelled)</p>
            <p className="kpi-value">{sales.legs.toLocaleString("en-PH")}</p>
            {sales.orders && <p className="kpi-note">{sales.orders.count.toLocaleString("en-PH")} orders</p>}
          </div>
        </li>
        <li className="kpi kpi-low">
          <span className="kpi-icon" aria-hidden="true">🥬</span>
          <div>
            <p className="kpi-label">Low-stock products</p>
            <p className="kpi-value">
              {alerts.length}
              {alerts.length === 20 ? "+" : ""}
            </p>
            <Link className="kpi-link" href="/staff/products">
              Manage products →
            </Link>
          </div>
        </li>
      </ul>

      <div className="ov-grid">
        <section className="panel ov-chart" aria-labelledby="ov-sales">
          <div className="panel-head">
            <h2 className="panel-title" id="ov-sales">Sales by day</h2>
            <Link className="ov-more" href="/staff/reports">
              View reports
            </Link>
          </div>
          {sales.days.length === 0 ? (
            <p className="muted">No sales in the last 30 days.</p>
          ) : (
            <DayChart rows={sales.days} />
          )}
        </section>

        <section className="panel" aria-labelledby="ov-wait">
          <div className="panel-head">
            <h2 className="panel-title" id="ov-wait">Oldest waiting legs</h2>
            <Link className="ov-more" href="/staff/legs?status=pending">
              See all
            </Link>
          </div>
          {waiting.length === 0 ? (
            <p className="ov-clear">✅ All caught up. Nothing is waiting.</p>
          ) : (
            <ul className="ov-list">
              {waiting.map((leg) => (
                <li key={leg.id}>
                  <Link href={`/staff/legs/${leg.id}`} className="ov-row">
                    <span className="ov-main">
                      <strong>Leg #{leg.id}</strong>
                      <span className="muted small">
                        {leg.customer.name}
                        {user.role === "admin" ? ` · ${leg.farm.name}` : ""}
                      </span>
                    </span>
                    <span className="ov-side">
                      <span className="num">{money(toCents(leg.total))}</span>
                      <span className="muted small">{when(leg.createdAt)}</span>
                    </span>
                    <StatusChip status={leg.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="ov-low">
          <div className="panel-head">
            <h2 className="panel-title" id="ov-low">Running low</h2>
            <Link className="ov-more" href="/staff/products">
              Products
            </Link>
          </div>
          {lowShown.length === 0 ? (
            <p className="ov-clear">✅ Every product is well stocked.</p>
          ) : (
            <ul className="ov-list">
              {lowShown.map((a) => (
                <li key={a.productId} className="ov-stock">
                  <span className="ov-main">
                    <strong>{a.product}</strong>
                    <span className="muted small">{a.farm}</span>
                  </span>
                  <span className="meter" aria-hidden="true">
                    <i style={{ width: `${Math.max(6, Math.min(100, a.stock * 5))}%` }} />
                  </span>
                  <span className="ov-left">
                    {a.stock} {a.unit} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
