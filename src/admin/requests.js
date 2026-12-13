import { supabase } from "../lib/supabase.js";
import { BRAND } from "../../js/config.js";
import {
  esc,
  fmtDate,
  statusBadge,
  REQUEST_STATUSES,
  STATUS_LABEL,
  waLink,
  telLink,
  openDialog,
  dialogHead,
  confirmDialog,
  toast,
  errText,
  changed,
} from "./ui.js";

let root = null;
let requests = [];
let filter = "all";

function renderFilters() {
  const count = (s) =>
    s === "all"
      ? requests.length
      : requests.filter((r) => r.status === s).length;
  root.querySelector("[data-request-filters]").innerHTML = [
    "all",
    ...REQUEST_STATUSES,
  ]
    .map(
      (s) =>
        `<button class="chip${s === filter ? " is-active" : ""}" type="button" aria-pressed="${s === filter}" data-request-filter="${s}">${s === "all" ? "All" : STATUS_LABEL[s]}<span class="chip__count">${count(s)}</span></button>`,
    )
    .join("");
}

function cardHtml(r) {
  const hello = `Hi ${r.name}! Thanks for your custom order request at ${BRAND.BRAND_NAME}. `;
  return `<article class="panel request" data-request="${r.id}">
    <div class="request__head">
      <div><strong>#${r.id} · ${esc(r.name)}</strong><small class="muted">${fmtDate(r.created_at)} · ${esc(r.phone)}</small></div>
      ${statusBadge(r.status)}
    </div>
    <p class="pre">${esc(r.description)}</p>
    <div class="request__foot">
      <label class="request__status">
        <span class="sr-only">Status</span>
        <select class="select-pill" data-request-status="${r.id}" aria-label="Status for request ${r.id}">
          ${REQUEST_STATUSES.map((s) => `<option value="${s}"${r.status === s ? " selected" : ""}>${STATUS_LABEL[s]}</option>`).join("")}
        </select>
      </label>
      <div class="row-actions">
        ${r.reference_image ? `<button class="btn btn--ghost btn--sm" type="button" data-request-ref="${r.id}">View reference</button>` : ""}
        <a class="btn btn--ghost btn--sm" href="${telLink(r.phone)}">Call</a>
        <a class="btn btn--ghost btn--sm" href="${waLink(r.phone, hello)}" target="_blank" rel="noopener">WhatsApp</a>
        <button class="btn btn--ghost btn--sm text-danger" type="button" data-request-del="${r.id}">Delete</button>
      </div>
    </div>
  </article>`;
}

function renderList() {
  const list = requests.filter((r) => filter === "all" || r.status === filter);
  root.querySelector("[data-request-list]").innerHTML = list.length
    ? list.map(cardHtml).join("")
    : `<p class="empty">${requests.length ? "No requests with that status." : "No custom requests yet. They arrive from the custom orders page."}</p>`;
}

async function showReference(r) {
  const { data, error } = await supabase.storage
    .from("custom-request-refs")
    .createSignedUrl(r.reference_image, 3600);
  if (error) {
    toast(errText(error));
    return;
  }
  openDialog(`<div class="dialog__form">
    ${dialogHead(`Reference for request #${r.id}`)}
    <div class="dialog__body"><img class="reference" src="${esc(data.signedUrl || data.signedURL)}" alt="Reference photo from ${esc(r.name)}"></div>
  </div>`);
}

async function setStatus(r, status) {
  const { error } = await supabase
    .from("custom_requests")
    .update({ status })
    .eq("id", r.id);
  if (error) {
    toast(errText(error));
    renderList();
    return;
  }
  r.status = status;
  toast(`Request #${r.id} is now ${STATUS_LABEL[status].toLowerCase()}`);
  renderFilters();
  renderList();
  changed();
}

async function remove(r) {
  const ok = await confirmDialog({
    title: `Delete request #${r.id}?`,
    message: `This removes the request from ${esc(r.name)} for good.`,
    confirmLabel: "Delete",
    danger: true,
  });
  if (!ok) return;
  const { error } = await supabase
    .from("custom_requests")
    .delete()
    .eq("id", r.id);
  if (error) {
    toast(errText(error));
    return;
  }
  requests = requests.filter((x) => x.id !== r.id);
  toast("Request deleted");
  renderFilters();
  renderList();
  changed();
}

export async function load(el, payload = {}) {
  root = el;
  if (
    payload.filter &&
    (payload.filter === "all" || REQUEST_STATUSES.includes(payload.filter))
  )
    filter = payload.filter;
  else filter = "all";

  if (!root.dataset.bound) {
    root.dataset.bound = "1";
    root.addEventListener("click", (e) => {
      const f = e.target.closest("[data-request-filter]");
      if (f) {
        filter = f.dataset.requestFilter;
        renderFilters();
        renderList();
        return;
      }
      const ref = e.target.closest("[data-request-ref]");
      if (ref)
        showReference(
          requests.find((r) => r.id === Number(ref.dataset.requestRef)),
        );
      const del = e.target.closest("[data-request-del]");
      if (del)
        remove(requests.find((r) => r.id === Number(del.dataset.requestDel)));
    });
    root.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-request-status]");
      if (sel)
        setStatus(
          requests.find((r) => r.id === Number(sel.dataset.requestStatus)),
          sel.value,
        );
    });
  }

  root.innerHTML = '<p class="muted">Loading…</p>';
  const { data, error } = await supabase
    .from("custom_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) {
    root.innerHTML = `<p class="empty">${esc(errText(error))}</p>`;
    return;
  }
  requests = data;
  root.innerHTML = `<div class="toolbar-row"><div class="filter-row" data-request-filters></div></div><div data-request-list></div>`;
  renderFilters();
  renderList();
}
