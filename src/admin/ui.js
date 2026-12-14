import { toast, money } from "../../js/ui.js";
import { clearCatalogCache } from "../lib/api.js";

export { toast, money };

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const dateFmt = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
export const fmtDate = (iso) => dateFmt.format(new Date(iso));

export const ORDER_STATUSES = [
  "new",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
];
export const REQUEST_STATUSES = [
  "new",
  "quoted",
  "in_progress",
  "done",
  "cancelled",
];
export const STATUS_LABEL = {
  new: "New",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  quoted: "Quoted",
  in_progress: "In progress",
  done: "Done",
};
export const PAYMENT_LABEL = {
  whatsapp: "WhatsApp",
  cod: "Cash on delivery",
  esewa: "eSewa",
  khalti: "Khalti",
  card: "Card",
};
export const statusBadge = (s) =>
  `<span class="status status--${esc(s)}">${esc(STATUS_LABEL[s] || s)}</span>`;

const COUNTRY_CODE = "977";
export function waLink(phone, text = "") {
  const raw = String(phone || "").trim();
  let digits = raw.replace(/\D/g, "");
  if (raw.startsWith("00")) digits = digits.slice(2);
  else if (!raw.startsWith("+")) {
    if (digits.startsWith("0")) digits = COUNTRY_CODE + digits.slice(1);
    else if (digits.length === 10 && digits.startsWith("9"))
      digits = COUNTRY_CODE + digits;
  }
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const telLink = (phone) =>
  `tel:${String(phone || "").replace(/[^\d+]/g, "")}`;

export const changed = () => {
  clearCatalogCache();
  document.dispatchEvent(new CustomEvent("admin:changed"));
};
export const goTo = (detail) =>
  document.dispatchEvent(new CustomEvent("admin:goto", { detail }));

export function errText(e) {
  const msg = (e && e.message) || String(e);
  if (e && e.code === "23505")
    return "That value is already used by another record.";
  if (/row-level security|permission denied/i.test(msg))
    return "Not allowed. Sign in as an admin and make sure the admin SQL has been run.";
  if (/Failed to fetch|NetworkError/i.test(msg))
    return "Could not reach Supabase. Check your connection.";
  return msg || "Something went wrong. Please try again.";
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied");
  } catch {
    toast("Could not copy");
  }
}

export const dialogEl = document.querySelector("[data-dialog]");
const confirmEl = document.querySelector("[data-confirm]");

export const dialogHead = (title, extra = "") => `<div class="dialog__head">
  <h2>${esc(title)}${extra}</h2>
  <button class="icon-btn" type="button" data-dialog-close aria-label="Close">
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
  </button>
</div>`;

let onCloseCallback = null;

export function openDialog(html, { wide = false, onClose = null } = {}) {
  dialogEl.classList.toggle("dialog--wide", wide);
  dialogEl.innerHTML = html;
  onCloseCallback = onClose;
  if (!dialogEl.open) dialogEl.showModal();
  return dialogEl;
}

export function closeDialog() {
  if (dialogEl.open) dialogEl.close();
}

dialogEl.addEventListener("click", (e) => {
  if (e.target === dialogEl || e.target.closest("[data-dialog-close]"))
    closeDialog();
});

dialogEl.addEventListener("close", () => {
  dialogEl.innerHTML = "";
  const cb = onCloseCallback;
  onCloseCallback = null;
  if (cb) cb();
});

confirmEl.addEventListener("click", (e) => {
  if (e.target === confirmEl) confirmEl.close("cancel");
});

export function confirmDialog({
  title,
  message,
  confirmLabel = "Confirm",
  danger = false,
}) {
  return new Promise((resolve) => {
    confirmEl.innerHTML = `<form method="dialog" class="dialog__form">
      <div class="dialog__head"><h2>${esc(title)}</h2></div>
      <div class="dialog__body"><p>${message}</p></div>
      <div class="dialog__foot">
        <button class="btn btn--ghost" value="cancel">Cancel</button>
        <button class="btn ${danger ? "btn--danger" : "btn--primary"}" value="ok">${esc(confirmLabel)}</button>
      </div>
    </form>`;
    confirmEl.returnValue = "";
    confirmEl.addEventListener(
      "close",
      () => resolve(confirmEl.returnValue === "ok"),
      { once: true },
    );
    confirmEl.showModal();
  });
}
