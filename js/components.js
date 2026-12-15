import { BRAND } from "./config.js";
import { loadCart, cartCount, setQty, removeFromCart } from "./cart.js";
import { hydrateDoodles } from "./doodles.js";
import { hydrateImages, money } from "./ui.js";
import { getProductsByIds, friendlyError } from "../src/lib/api.js";

const BRAND_HTML = BRAND.BRAND_NAME.replace(/&/g, "&amp;");
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H4a1 1 0 0 1-1-1z"/>',
  shop: '<path d="M4 7h16l-1.2 12.2a1.5 1.5 0 0 1-1.5 1.3H6.7a1.5 1.5 0 0 1-1.5-1.3zM4 7l2-4h12l2 4M9 11a3 3 0 0 0 6 0"/>',
  cart: '<path d="M3 4h2l2.5 12.5a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L21 8H6"/><circle cx="9.5" cy="20.5" r="1.4"/><circle cx="17.5" cy="20.5" r="1.4"/>',
  chat: '<path d="M21 12a8.5 8.5 0 0 1-12.4 7.5L4 21l1.6-4.3A8.5 8.5 0 1 1 21 12z"/>',
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}
export function renderChrome() {
  const path = location.pathname.split("/").pop() || "index.html";
  const is = (f) => (path === f ? ' aria-current="page"' : "");
  const openCart = path === "checkout.html" ? "" : " data-open-cart";

  const header = document.createElement("header");
  header.className = "topbar";
  header.innerHTML = `
    <div class="wrap topbar__inner">
      <a class="brand" href="index.html">
        <svg class="brand__mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="20" fill="#F6C6D3"/>
          <circle cx="24" cy="24" r="12" fill="#FCE8B8"/>
          <circle cx="24" cy="24" r="5" fill="#CFE3CE"/>
        </svg>
        <span data-brand>${BRAND_HTML}</span>
      </a>
      <nav class="nav-desktop" aria-label="Main">
        <a href="index.html"${is("index.html") || is("")}>Home</a>
        <a href="shop.html"${is("shop.html")}>Shop</a>
        <a href="custom.html"${is("custom.html")}>Custom orders</a>
        <a href="about.html"${is("about.html")}>About</a>
        <a href="contact.html"${is("contact.html")}>Contact</a>
      </nav>
      <div class="topbar__actions">
        <a class="icon-btn" href="checkout.html" aria-label="Cart"${openCart}>${icon("cart")}
          <span class="cart-badge" data-cart-badge aria-hidden="true"></span>
        </a>
      </div>
    </div>`;
  document.body.prepend(header);

  const tabs = document.createElement("nav");
  tabs.className = "tabbar";
  tabs.setAttribute("aria-label", "Main");
  tabs.innerHTML = `
    <a href="index.html"${is("index.html") || is("")}>${icon("home")}Home</a>
    <a href="shop.html"${is("shop.html")}>${icon("shop")}Shop</a>
    <a href="checkout.html"${is("checkout.html")}${openCart}>${icon("cart")}Cart<span class="cart-badge" data-cart-badge aria-hidden="true"></span></a>
    <a href="contact.html"${is("contact.html")}>${icon("chat")}Contact</a>`;
  document.body.appendChild(tabs);
}

export function updateCartBadges(bounce = false) {
  const n = cartCount();
  document.querySelectorAll("[data-cart-badge]").forEach((b) => {
    b.textContent = n > 99 ? "99+" : String(n);
    b.classList.toggle("is-on", n > 0);
    if (bounce && n > 0) {
      b.classList.remove("is-bounce");
      void b.offsetWidth;
      b.classList.add("is-bounce");
    }
  });
}
export const imgFallback = (p, i = 0) =>
  [p.images[i] !== p.thumbs[i] ? p.images[i] : null, p.placeholder]
    .filter(Boolean)
    .join("|");

export const skeletonCards = (n = 8) =>
  Array.from(
    { length: n },
    () => `<div class="card card--skeleton" aria-hidden="true">
    <div class="card__media img-shell"></div>
    <div class="card__body"><span class="skel skel--sm"></span><span class="skel"></span><span class="skel skel--price"></span></div>
  </div>`,
  ).join("");

export function productCard(p, { delay = 0, eager = false } = {}) {
  const low = p.stock === 1;
  const oos = p.stock === 0;
  const custom = (p.badges || [])
    .map(
      (b) => `<span class="badge badge--${esc(b.tone)}">${esc(b.label)}</span>`,
    )
    .join("");
  return `
  <a class="card reveal" style="--reveal-delay:${delay}ms" href="product.html?slug=${encodeURIComponent(p.slug)}" aria-label="${p.name}, ${money(p.price)}">
    <div class="card__media img-shell">
      <div class="card__badges">
        ${p.isNew ? '<span class="badge badge--new">New</span>' : ""}
        ${oos ? '<span class="badge badge--oos">Sold out</span>' : low ? '<span class="badge badge--low">Only 1 left</span>' : ""}
        ${custom}
      </div>
      <img src="${p.thumbs[0]}" data-fallback="${imgFallback(p)}" alt="${p.name}" loading="${eager ? "eager" : "lazy"}"${eager ? ' fetchpriority="high"' : ""} decoding="async">
    </div>
    <div class="card__body">
      <span class="card__cat">${p.category}</span>
      <span class="card__name">${p.name}</span>
      <span class="card__price">${money(p.price)}</span>
    </div>
  </a>`;
}
export function renderFooter() {
  const f = document.createElement("footer");
  f.className = "footer";
  f.innerHTML = `
    <div class="wrap footer__grid">
      <div>
        <a class="brand mb-12" href="index.html">
          <svg class="brand__mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="20" fill="#F6C6D3"/><circle cx="24" cy="24" r="12" fill="#FCE8B8"/><circle cx="24" cy="24" r="5" fill="#CFE3CE"/>
          </svg>
          <span data-brand>${BRAND_HTML}</span>
        </a>
        <p data-tagline class="footer__tagline">${BRAND.TAGLINE}</p>
      </div>
      <div>
        <h4>Shop</h4>
        <ul>
          <li><a href="shop.html?cat=crochet">Crochet</a></li>
          <li><a href="shop.html?cat=bracelet">Bracelets</a></li>
          <li><a href="shop.html?new=1">New arrivals</a></li>
          <li><a href="custom.html">Custom orders</a></li>
        </ul>
      </div>
      <div>
        <h4>Say hi</h4>
        <ul>
          <li><a href="contact.html">Contact</a></li>
          <li><a href="index.html#faq">FAQ</a></li>
          <li><a href="about.html">About</a></li>
          <li><a data-ig-link href="https://instagram.com/" rel="noopener" target="_blank">Instagram</a></li>
        </ul>
      </div>
    </div>
    <div class="wrap footer__note">© <span data-brand>${BRAND_HTML}</span> · Made slowly, made with love</div>`;
  document.body.appendChild(f);
}

const LIVE_TTL = 20000;
const liveCache = new Map();

export async function getLiveProducts(ids, force = false) {
  const keys = ids.map(String);
  const now = Date.now();
  const stale = keys.some(
    (k) => !liveCache.has(k) || now - liveCache.get(k).at > LIVE_TTL,
  );
  if (keys.length && (force || stale)) {
    const fresh = await getProductsByIds(ids);
    const found = new Set(fresh.map((p) => String(p.id)));
    fresh.forEach((p) => liveCache.set(String(p.id), { p, at: now }));
    keys.forEach((k) => {
      if (!found.has(k)) liveCache.set(k, { p: null, at: now });
    });
  }
  const out = {};
  keys.forEach((k) => {
    if (liveCache.get(k)?.p) out[k] = liveCache.get(k).p;
  });
  return out;
}

export function cartSubtotal(cart, byId) {
  return cart.reduce((sum, l) => {
    const p = byId[String(l.id)];
    return p && p.stock > 0 ? sum + p.price * l.qty : sum;
  }, 0);
}

export function clampToStock(cart, byId) {
  let changed = false;
  cart.forEach((l) => {
    const p = byId[String(l.id)];
    if (p && p.stock > 0 && l.qty > p.stock) {
      setQty(l.id, p.stock, p.stock);
      changed = true;
    }
  });
  return changed;
}

export function cartLineHtml(line, p) {
  const id = esc(line.id);
  if (!p) {
    return `<div class="cart-item cart-item--gone">
      <div>
        <div class="cart-item__name">No longer available</div>
        <div class="cart-item__price">This piece was taken off the shop</div>
      </div>
      <button class="cart-item__remove" type="button" data-remove="${id}">Remove</button>
    </div>`;
  }
  const name = esc(p.name);
  const oos = p.stock <= 0;
  const low = p.stock === 1;
  const atMax = line.qty >= p.stock;
  const each =
    line.qty > 1
      ? `<span class="cart-item__each">${money(p.price)} each</span>`
      : "";
  const status = oos
    ? ' · <span class="text-danger">Sold out</span>'
    : low
      ? ' · <span class="text-danger">Only 1 left</span>'
      : "";
  const color = line.color
    ? `<span class="cart-item__color"> · ${esc(line.color)}</span>`
    : "";
  return `<div class="cart-item">
    <img src="${p.thumbs[0]}" data-fallback="${imgFallback(p)}" alt="">
    <div>
      <div class="cart-item__name">${name}${color}</div>
      <div class="cart-item__price">${money(p.price * line.qty)}${each}${status}</div>
      <div class="qty">
        <button type="button" data-dec="${id}" aria-label="Decrease quantity of ${name}"${line.qty <= 1 ? " disabled" : ""}>−</button>
        <output aria-label="Quantity">${line.qty}</output>
        <button type="button" data-inc="${id}" aria-label="Increase quantity of ${name}"${atMax || oos ? " disabled" : ""}>+</button>
      </div>
    </div>
    <button class="cart-item__remove" type="button" data-remove="${id}" aria-label="Remove ${name} from basket">Remove</button>
  </div>`;
}

export function bindCartControls(root, getById) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-inc],[data-dec],[data-remove]");
    if (!btn) return;
    const key = btn.dataset.inc ?? btn.dataset.dec ?? btn.dataset.remove;
    const line = loadCart().find((l) => String(l.id) === key);
    if (!line) return;
    if (btn.dataset.remove !== undefined) removeFromCart(line.id);
    else if (btn.dataset.inc !== undefined) {
      const p = getById()[String(line.id)];
      if (p) setQty(line.id, line.qty + 1, p.stock);
    } else setQty(line.id, line.qty - 1);
  });
}

export function renderCartDrawer() {
  const scrim = document.createElement("div");
  scrim.className = "drawer-scrim";
  scrim.setAttribute("aria-hidden", "true");
  const drawer = document.createElement("aside");
  drawer.className = "drawer";
  drawer.setAttribute("role", "dialog");
  drawer.setAttribute("aria-modal", "true");
  drawer.setAttribute("aria-label", "Shopping basket");
  drawer.innerHTML = `
    <div class="drawer__head">
      <h2>Your basket</h2>
      <button class="icon-btn" type="button" data-close-drawer aria-label="Close basket">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
    <div class="drawer__body" data-cart-lines></div>
    <div class="drawer__foot" data-cart-foot hidden>
      <div class="cart-subtotal"><span>Subtotal</span><span data-cart-subtotal>${money(0)}</span></div>
      <p class="cart-note" data-cart-note hidden>Remove the sold-out pieces to check out.</p>
      <a class="btn btn--primary" href="checkout.html">Go to checkout</a>
    </div>`;
  document.body.append(scrim, drawer);

  const body = drawer.querySelector("[data-cart-lines]");
  const foot = drawer.querySelector("[data-cart-foot]");
  const note = drawer.querySelector("[data-cart-note]");
  const subtotalEl = drawer.querySelector("[data-cart-subtotal]");
  let byId = {};
  let lastFocus = null;
  const isOpen = () => drawer.classList.contains("is-open");

  const emptyHtml = `<div class="empty">
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="24" cy="24" r="16"/><path d="M18 24h12"/></svg>
    <p>Your basket is empty — let's fix that!</p>
    <a class="btn btn--primary mt-16" href="shop.html">Browse the shop</a>
  </div>`;

  async function render(force = false) {
    const cart = loadCart();
    if (!cart.length) {
      byId = {};
      body.innerHTML = emptyHtml;
      foot.hidden = true;
      return;
    }
    try {
      byId = await getLiveProducts(
        cart.map((l) => l.id),
        force,
      );
    } catch (e) {
      body.innerHTML = `<p class="empty empty--tight">${esc(e.message || friendlyError(e))}</p>`;
      foot.hidden = true;
      return;
    }
    const current = loadCart();
    if (!current.length) return render();
    if (clampToStock(current, byId)) return;
    body.innerHTML = current
      .map((l) => cartLineHtml(l, byId[String(l.id)]))
      .join("");
    subtotalEl.textContent = money(cartSubtotal(current, byId));
    note.hidden = !current.some(
      (l) => byId[String(l.id)] && byId[String(l.id)].stock <= 0,
    );
    foot.hidden = false;
  }

  function open() {
    lastFocus = document.activeElement;
    if (!Object.keys(byId).length && loadCart().length)
      body.innerHTML = '<p class="empty empty--tight">Loading…</p>';
    drawer.classList.add("is-open");
    scrim.classList.add("is-open");
    document.documentElement.classList.add("no-scroll");
    drawer.querySelector("[data-close-drawer]").focus();
    render(true);
  }

  function close() {
    if (!isOpen()) return;
    drawer.classList.remove("is-open");
    scrim.classList.remove("is-open");
    document.documentElement.classList.remove("no-scroll");
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  bindCartControls(body, () => byId);
  scrim.addEventListener("click", close);
  drawer.querySelector("[data-close-drawer]").addEventListener("click", close);
  document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  document.addEventListener("click", (e) => {
    if (
      !e.target.closest("[data-open-cart]") ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.button !== 0
    )
      return;
    e.preventDefault();
    open();
  });
  document.addEventListener("cart:change", () => isOpen() && render());
}

export function initChrome() {
  renderChrome();
  renderFooter();
  renderCartDrawer();
  hydrateDoodles();
  hydrateImages();
  updateCartBadges();
  document.addEventListener("cart:change", () => updateCartBadges(true));
}
