import { supabase } from "../lib/supabase.js";
import { esc, money, fmtDate, statusBadge, errText, goTo } from "./ui.js";

const DAY = 86400000;

function lastSevenDays(orders) {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i -= 1) {
    const start = new Date(today.getTime() - i * DAY);
    const end = new Date(start.getTime() + DAY);
    const day = orders.filter(
      (o) =>
        o.status !== "cancelled" &&
        new Date(o.created_at) >= start &&
        new Date(o.created_at) < end,
    );
    days.push({
      label: start.toLocaleDateString(undefined, { weekday: "short" }),
      count: day.length,
      total: day.reduce((s, o) => s + Number(o.total), 0),
    });
  }
  return days;
}

export async function load(root) {
  if (!root.dataset.bound) {
    root.dataset.bound = "1";
    root.addEventListener("click", (e) => {
      const el = e.target.closest("[data-goto]");
      if (!el) return;
      goTo({
        tab: el.dataset.goto,
        filter: el.dataset.filter,
        id: el.dataset.id ? Number(el.dataset.id) : undefined,
        action: el.dataset.action,
      });
    });
  }
  root.innerHTML = '<p class="muted">Loading…</p>';

  const [orders, products, requests] = await Promise.all([
    supabase
      .from("orders")
      .select("id, customer_name, total, status, created_at")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("products")
      .select("id, name, stock, is_active")
      .order("name"),
    supabase.from("custom_requests").select("id, status"),
  ]);
  const err = orders.error || products.error || requests.error;
  if (err) {
    root.innerHTML = `<p class="empty">${esc(errText(err))}</p>`;
    return;
  }

  const all = orders.data;
  const live = all.filter((o) => o.status !== "cancelled");
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const sum = (list) => list.reduce((s, o) => s + Number(o.total), 0);
  const active = products.data.filter((p) => p.is_active);
  const low = active
    .filter((p) => p.stock <= 1)
    .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name));
  const newOrders = all.filter((o) => o.status === "new").length;
  const toShip = all.filter((o) => o.status === "confirmed").length;
  const pending = requests.data.filter((r) => r.status === "new").length;
  const days = lastSevenDays(all);
  const peak = Math.max(1, ...days.map((d) => d.count));

  const stat = (
    value,
    label,
    attrs,
    alert = false,
  ) => `<button type="button" class="stat panel${alert ? " stat--alert" : ""}" ${attrs}>
      <span class="stat__value">${value}</span><span class="stat__label">${label}</span>
    </button>`;

  root.innerHTML = `
    <div class="admin-actions">
      <button class="btn btn--primary" type="button" data-goto="products" data-action="new">Add product</button>
      <button class="btn btn--ghost" type="button" data-goto="orders">View all orders</button>
    </div>

    <div class="stats">
      ${stat(newOrders, "New orders", 'data-goto="orders" data-filter="new"', newOrders > 0)}
      ${stat(toShip, "To ship", 'data-goto="orders" data-filter="confirmed"')}
      ${stat(money(sum(live.filter((o) => new Date(o.created_at) >= monthStart))), "Sales this month", 'data-goto="orders"')}
      ${stat(money(sum(live)), "Sales all time", 'data-goto="orders"')}
      ${stat(pending, "Custom requests", 'data-goto="requests" data-filter="new"', pending > 0)}
      ${stat(active.length, "Products on the shop", 'data-goto="products"')}
    </div>

    <div class="admin-grid">
      <section class="panel">
        <h3>Orders, last 7 days</h3>
        <div class="spark" role="img" aria-label="Orders per day for the last 7 days">
          ${days
            .map(
              (d) => `<div class="spark__col">
            <span>${d.count}</span>
            <div class="spark__track"><div class="spark__bar" data-level="${Math.round((d.count / peak) * 10)}"></div></div>
            <span>${esc(d.label)}</span>
          </div>`,
            )
            .join("")}
        </div>
      </section>

      <section class="panel">
        <h3>Running low</h3>
        ${
          low.length
            ? `<ul class="list-plain">${low
                .slice(0, 8)
                .map(
                  (p) => `<li class="list-plain__row">
              <span>${esc(p.name)}</span>
              <span class="row-actions">
                ${p.stock === 0 ? '<span class="badge badge--oos">Sold out</span>' : '<span class="badge badge--low">Only 1 left</span>'}
                <button class="btn btn--ghost btn--sm" type="button" data-goto="products" data-id="${p.id}">Restock</button>
              </span>
            </li>`,
                )
                .join("")}</ul>`
            : '<p class="muted">Everything on the shop is in stock.</p>'
        }
      </section>

      <section class="panel admin-grid__wide">
        <h3>Recent orders</h3>
        ${
          all.length
            ? all
                .slice(0, 6)
                .map(
                  (
                    o,
                  ) => `<button type="button" class="order-row" data-goto="orders" data-id="${o.id}">
              <span class="order-row__id"><strong>#${o.id}</strong><small>${fmtDate(o.created_at)}</small></span>
              <span class="order-row__main"><strong>${esc(o.customer_name)}</strong></span>
              <span class="order-row__total"><strong>${money(o.total)}</strong></span>
              ${statusBadge(o.status)}
            </button>`,
                )
                .join("")
            : '<p class="muted">No orders yet. They will show up here as soon as someone checks out.</p>'
        }
      </section>
    </div>`;
}
