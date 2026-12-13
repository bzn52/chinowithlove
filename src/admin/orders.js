import { supabase } from "../lib/supabase.js";
import { BRAND } from "../../js/config.js";
import {
  esc,
  money,
  fmtDate,
  statusBadge,
  ORDER_STATUSES,
  STATUS_LABEL,
  PAYMENT_LABEL,
  waLink,
  telLink,
  openDialog,
  dialogHead,
  confirmDialog,
  toast,
  errText,
  changed,
  copyText,
} from "./ui.js";

const FLOW = ["new", "confirmed", "shipped", "delivered"];
const NEXT = {
  new: { to: "confirmed", label: "Confirm order" },
  confirmed: { to: "shipped", label: "Mark as shipped" },
  shipped: { to: "delivered", label: "Mark as delivered" },
};

let root = null;
let orders = [];
let filter = "all";
let query = "";
let searchTimer;

const itemName = (i) => (i.products && i.products.name) || "Removed product";
const itemsText = (o) =>
  (o.order_items || []).map((i) => `${i.qty}× ${itemName(i)}`).join(", ");

function summaryText(o) {
  const lines = (o.order_items || []).map(
    (i) => `- ${i.qty} × ${itemName(i)} (${money(i.price_at_purchase)} each)`,
  );
  return [
    `Order #${o.id} · ${o.customer_name}`,
    `Phone: ${o.phone}`,
    `Address: ${o.address}`,
    `Payment: ${PAYMENT_LABEL[o.payment_method] || o.payment_method}`,
    "",
    ...lines,
    "",
    `Total: ${money(o.total)}`,
    o.notes ? `Note: ${o.notes}` : "",
  ]
    .filter((l, i, a) => l !== "" || a[i - 1] !== "")
    .join("\n");
}

function matches(o) {
  if (filter !== "all" && o.status !== filter) return false;
  const q = query.trim().toLowerCase().replace(/^#/, "");
  if (!q) return true;
  const digits = q.replace(/\D/g, "");
  return (
    String(o.id) === q ||
    o.customer_name.toLowerCase().includes(q) ||
    (digits.length >= 3 && o.phone.replace(/\D/g, "").includes(digits)) ||
    itemsText(o).toLowerCase().includes(q)
  );
}

function renderFilters() {
  const count = (s) =>
    s === "all" ? orders.length : orders.filter((o) => o.status === s).length;
  root.querySelector("[data-order-filters]").innerHTML = [
    "all",
    ...ORDER_STATUSES,
  ]
    .map(
      (s) =>
        `<button class="chip${s === filter ? " is-active" : ""}" type="button" aria-pressed="${s === filter}" data-order-filter="${s}">${s === "all" ? "All" : STATUS_LABEL[s]}<span class="chip__count">${count(s)}</span></button>`,
    )
    .join("");
}

function renderList() {
  const list = orders.filter(matches);
  root.querySelector("[data-order-list]").innerHTML = list.length
    ? list
        .map(
          (
            o,
          ) => `<button type="button" class="order-row" data-open-order="${o.id}">
        <span class="order-row__id"><strong>#${o.id}</strong><small>${fmtDate(o.created_at)}</small></span>
        <span class="order-row__main"><strong>${esc(o.customer_name)}</strong><small>${esc(itemsText(o))}</small></span>
        <span class="order-row__total"><strong>${money(o.total)}</strong><small>${esc(PAYMENT_LABEL[o.payment_method] || o.payment_method)}</small></span>
        ${statusBadge(o.status)}
      </button>`,
        )
        .join("")
    : `<p class="empty">${orders.length ? "No orders match that." : "No orders yet. They will show up here as soon as someone checks out."}</p>`;
}

function orderHtml(o) {
  const idx = FLOW.indexOf(o.status);
  const steps =
    o.status === "cancelled"
      ? ""
      : `<ol class="steps">${FLOW.map(
          (s, i) =>
            `<li class="${i < idx ? "is-done" : i === idx ? "is-current" : ""}">${STATUS_LABEL[s]}</li>`,
        ).join("")}</ol>`;
  const lines = (o.order_items || [])
    .map(
      (i) => `<li>
      <span>${esc(itemName(i))}</span>
      <span class="muted">${i.qty} × ${money(i.price_at_purchase)}</span>
      <strong>${money(i.qty * i.price_at_purchase)}</strong>
    </li>`,
    )
    .join("");
  const next = NEXT[o.status];
  const canCancel = ["new", "confirmed", "shipped"].includes(o.status);
  const hello = `Hi ${o.customer_name}! This is ${BRAND.BRAND_NAME} about your order #${o.id}.`;

  return `<div class="dialog__form" data-order-view>
    ${dialogHead(`Order #${o.id}`, ` ${statusBadge(o.status)}`)}
    <div class="dialog__body">
      ${steps}
      <div class="detail-grid">
        <section class="detail">
          <h4>Customer</h4>
          <p><strong>${esc(o.customer_name)}</strong></p>
          <p>${esc(o.phone)}</p>
          <div class="row-actions">
            <a class="btn btn--ghost btn--sm" href="${telLink(o.phone)}">Call</a>
            <a class="btn btn--ghost btn--sm" href="${waLink(o.phone, hello)}" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </section>
        <section class="detail">
          <h4>Ship to</h4>
          <p class="pre">${esc(o.address)}</p>
          <button class="link-more" type="button" data-order-act="copy-address">Copy address</button>
        </section>
        <section class="detail">
          <h4>Order</h4>
          <p>Placed ${fmtDate(o.created_at)}</p>
          <p>Payment: ${esc(PAYMENT_LABEL[o.payment_method] || o.payment_method)}</p>
        </section>
        ${o.notes ? `<section class="detail"><h4>Customer note</h4><p class="pre">${esc(o.notes)}</p></section>` : ""}
      </div>
      <ul class="lines">
        ${lines || '<li><span class="muted">No items recorded.</span></li>'}
        <li class="lines__total"><span>Total</span><strong>${money(o.total)}</strong></li>
      </ul>
      ${o.status === "cancelled" ? '<p class="muted">The pieces from this order went back into stock. Reopening takes them out of stock again.</p>' : ""}
      <p class="msg msg--error" data-order-msg></p>
    </div>
    <div class="dialog__foot">
      ${canCancel ? '<button class="btn btn--ghost text-danger push-left" type="button" data-order-act="cancel">Cancel order</button>' : ""}
      <button class="btn btn--ghost" type="button" data-order-act="copy-summary">Copy summary</button>
      ${next ? `<button class="btn btn--primary" type="button" data-order-act="next">${next.label}</button>` : ""}
      ${o.status === "cancelled" ? '<button class="btn btn--primary" type="button" data-order-act="reopen">Reopen order</button>' : ""}
    </div>
  </div>`;
}

function showOrder(o) {
  const dlg = openDialog(orderHtml(o));
  const view = dlg.querySelector("[data-order-view]");
  view.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-order-act]");
    if (!btn) return;
    const act = btn.dataset.orderAct;
    if (act === "copy-address") copyText(o.address);
    else if (act === "copy-summary") copyText(summaryText(o));
    else if (act === "next") await setStatus(o, NEXT[o.status].to);
    else if (act === "reopen") await setStatus(o, "new");
    else if (act === "cancel") await setStatus(o, "cancelled");
  });
}

async function setStatus(o, status) {
  if (status === "cancelled") {
    const ok = await confirmDialog({
      title: `Cancel order #${o.id}?`,
      message:
        "The pieces in this order go back into stock so they can be sold again.",
      confirmLabel: "Cancel order",
      danger: true,
    });
    if (!ok) return;
  }

  let { error } = await supabase.rpc("set_order_status", {
    p_order_id: o.id,
    p_status: status,
  });
  const missing =
    error &&
    (error.code === "PGRST202" ||
      /could not find the function/i.test(error.message));
  if (missing && status !== "cancelled" && o.status !== "cancelled") {
    ({ error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", o.id));
  } else if (missing) {
    error = new Error(
      "Cancelling needs the admin SQL. Run supabase/migrations/20261211010000_admin_panel.sql in the Supabase SQL editor.",
    );
  }

  if (error) {
    const msgEl = document.querySelector("[data-order-msg]");
    if (msgEl) {
      msgEl.textContent = errText(error);
      msgEl.classList.add("is-on");
    }
    return;
  }

  o.status = status;
  toast(`Order #${o.id} is now ${STATUS_LABEL[status].toLowerCase()}`);
  showOrder(o);
  renderFilters();
  renderList();
  changed();
}

export async function load(el, payload = {}) {
  root = el;
  if (
    payload.filter &&
    (payload.filter === "all" || ORDER_STATUSES.includes(payload.filter))
  )
    filter = payload.filter;
  else if (!payload.id) filter = "all";

  if (!root.dataset.bound) {
    root.dataset.bound = "1";
    root.addEventListener("click", (e) => {
      const f = e.target.closest("[data-order-filter]");
      if (f) {
        filter = f.dataset.orderFilter;
        renderFilters();
        renderList();
        return;
      }
      const row = e.target.closest("[data-open-order]");
      if (row) {
        const o = orders.find((x) => x.id === Number(row.dataset.openOrder));
        if (o) showOrder(o);
      }
    });
    root.addEventListener("input", (e) => {
      if (!e.target.matches("[data-order-search]")) return;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        query = e.target.value;
        renderList();
      }, 200);
    });
  }

  root.innerHTML = '<p class="muted">Loading…</p>';
  const { data, error } = await supabase
    .from("orders")
    .select(
      "*, order_items(id, qty, price_at_purchase, product_id, products(name, slug))",
    )
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    root.innerHTML = `<p class="empty">${esc(errText(error))}</p>`;
    return;
  }
  orders = data;

  root.innerHTML = `<div class="toolbar-row">
      <div class="filter-row" data-order-filters></div>
      <input class="input-search" type="search" placeholder="Search name, phone or order number" aria-label="Search orders" data-order-search value="${esc(query)}">
    </div>
    <div data-order-list></div>`;
  renderFilters();
  renderList();

  if (payload.id) {
    const o = orders.find((x) => x.id === payload.id);
    if (o) showOrder(o);
  }
}
