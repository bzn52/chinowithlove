import "bootstrap-icons/font/bootstrap-icons.css";
import { inject } from "@vercel/analytics";
import { BRAND } from "./config.js";
import {
  loadCart,
  cartCount,
  setQty,
  removeFromCart,
  addToCart,
} from "./cart.js";
import { hydrateDoodles } from "./doodles.js";
import { hydrateImages, money, toast } from "./ui.js";
import { getProductsByIds, friendlyError } from "../src/lib/api.js";

const DEV = import.meta.env.DEV;
const CAT_URL = DEV
  ? { crochet: "crochet.html", bracelet: "bracelets.html" }
  : { crochet: "/crochet", bracelet: "/bracelets" };
const productUrl = (slug) =>
  DEV
    ? `/product.html?slug=${encodeURIComponent(slug)}`
    : `/product/${encodeURIComponent(slug)}`;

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
  home: "house-heart",
  shop: "shop",
  cart: "bag-heart",
  chat: "chat-heart",
};
function icon(name) {
  return `<i class="bi bi-${ICONS[name] || "circle"}" aria-hidden="true"></i>`;
}
export function renderChrome() {
  const page =
    location.pathname
      .split("/")
      .filter(Boolean)
      .pop()
      ?.replace(/\.html$/, "") || "index";
  const section = page === "product" ? "shop" : page;
  const is = (f) =>
    section === f.replace(/\.html$/, "") ? ' aria-current="page"' : "";
  const openCart = page === "checkout" ? "" : " data-open-cart";

  const header = document.createElement("header");
  header.className = "topbar";
  header.innerHTML = `
    <div class="wrap topbar__inner">
      <a class="brand" href="index.html">
        <img class="brand__mark" src="/logo.png" alt="" width="44" height="44" decoding="async">
        <span data-brand>${BRAND_HTML}</span>
      </a>
      <nav class="nav-desktop" aria-label="Main">
        <a href="index.html"${is("index.html")}>Home</a>
        <div class="nav-drop">
          <a href="shop.html"${is("shop.html")}>Shop <i class="bi bi-chevron-down" aria-hidden="true"></i></a>
          <div class="nav-drop__menu">
            <a href="shop.html"><i class="bi bi-shop" aria-hidden="true"></i><span><strong>All pieces</strong><small>Browse everything</small></span></a>
            <a href="${CAT_URL.crochet}"><i class="bi bi-flower1" aria-hidden="true"></i><span><strong>Crochet</strong><small>Soft, handmade pieces</small></span></a>
            <a href="${CAT_URL.bracelet}"><i class="bi bi-gem" aria-hidden="true"></i><span><strong>Bracelets</strong><small>Beaded and strung</small></span></a>
            <a href="${DEV ? "shop.html" : "/shop"}"><i class="bi bi-stars" aria-hidden="true"></i><span><strong>New arrivals</strong><small>Fresh off the hook</small></span></a>
          </div>
        </div>
        <a href="custom.html"${is("custom.html")}>Custom orders</a>
        <a href="about.html"${is("about.html")}>About</a>
        <a href="contact.html"${is("contact.html")}>Contact</a>
      </nav>
      <div class="topbar__actions">
        <a class="icon-btn topbar__desk" href="shop.html?focus=search" rel="nofollow" aria-label="Search"><i class="bi bi-search" aria-hidden="true"></i></a>
        <a class="topbar__wa topbar__desk" href="https://wa.me/${BRAND.WHATSAPP_NUMBER}" rel="noopener" target="_blank"><i class="bi bi-whatsapp" aria-hidden="true"></i>Chat</a>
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
    <a href="index.html"${is("index.html")}>${icon("home")}Home</a>
    <a href="shop.html"${is("shop.html")}>${icon("shop")}Shop</a>
    <a href="custom.html"${is("custom.html")}><i class="bi bi-brush" aria-hidden="true"></i>Custom</a>
    <a href="contact.html"${is("contact.html")}>${icon("chat")}Contact</a>
    <button type="button" data-open-menu aria-haspopup="dialog" aria-expanded="false" aria-controls="menu-sheet"><i class="bi bi-list" aria-hidden="true"></i>Menu</button>`;
  document.body.appendChild(tabs);
  renderMenuSheet(is);
}

function renderMenuSheet(is) {
  const ig = `https://instagram.com/${BRAND.INSTAGRAM_HANDLE}`;
  const tt = `https://www.tiktok.com/@${BRAND.TIKTOK_HANDLE}`;
  const wa = `https://wa.me/${BRAND.WHATSAPP_NUMBER}`;
  const scrim = document.createElement("div");
  scrim.className = "drawer-scrim";
  scrim.setAttribute("aria-hidden", "true");
  const sheet = document.createElement("div");
  sheet.className = "menu-sheet";
  sheet.id = "menu-sheet";
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-label", "Menu");
  sheet.innerHTML = `
    <div class="menu-sheet__head">
      <span class="menu-sheet__brand"><img src="/logo.png" alt="" width="32" height="32" decoding="async"><strong>Menu</strong></span>
      <button class="icon-btn" type="button" data-close-menu aria-label="Close menu"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
    </div>
    <p class="menu-sheet__label">Shop</p>
    <nav class="menu-tiles" aria-label="Shop">
      <a class="menu-tile menu-tile--pink" href="shop.html"${is("shop.html")}><i class="bi bi-shop" aria-hidden="true"></i><span>All pieces</span></a>
      <a class="menu-tile menu-tile--sage" href="${DEV ? "shop.html" : "/shop"}"><i class="bi bi-stars" aria-hidden="true"></i><span>New arrivals</span></a>
      <a class="menu-tile menu-tile--butter" href="${CAT_URL.crochet}"><i class="bi bi-flower1" aria-hidden="true"></i><span>Crochet</span></a>
      <a class="menu-tile menu-tile--lav" href="${CAT_URL.bracelet}"><i class="bi bi-gem" aria-hidden="true"></i><span>Bracelets</span></a>
    </nav>
    <p class="menu-sheet__label">Explore</p>
    <nav class="menu-list" aria-label="Explore">
      <a href="index.html"${is("index.html")}><i class="bi bi-house-heart" aria-hidden="true"></i><span>Home</span><i class="bi bi-chevron-right menu-list__go" aria-hidden="true"></i></a>
      <a href="custom.html"${is("custom.html")}><i class="bi bi-brush" aria-hidden="true"></i><span>Custom orders</span><i class="bi bi-chevron-right menu-list__go" aria-hidden="true"></i></a>
      <a href="about.html"${is("about.html")}><i class="bi bi-person-heart" aria-hidden="true"></i><span>About us</span><i class="bi bi-chevron-right menu-list__go" aria-hidden="true"></i></a>
      <a href="contact.html"${is("contact.html")}><i class="bi bi-chat-heart" aria-hidden="true"></i><span>Contact</span><i class="bi bi-chevron-right menu-list__go" aria-hidden="true"></i></a>
    </nav>
    <p class="menu-sheet__label">Help</p>
    <nav class="menu-chips" aria-label="Help">
      <a href="index.html#faq"><i class="bi bi-question-circle" aria-hidden="true"></i>FAQ</a>
      <a href="policies.html#shipping"><i class="bi bi-truck" aria-hidden="true"></i>Shipping</a>
      <a href="policies.html#returns"><i class="bi bi-arrow-repeat" aria-hidden="true"></i>Returns</a>
      <a href="policies.html#privacy"><i class="bi bi-shield-check" aria-hidden="true"></i>Privacy</a>
    </nav>
    <div class="menu-actions">
      <a class="menu-actions__wa" href="${wa}" rel="noopener" target="_blank"><i class="bi bi-whatsapp" aria-hidden="true"></i>Chat on WhatsApp</a>
      <div class="menu-actions__row">
        <a href="${ig}" rel="noopener" target="_blank" aria-label="Instagram"><i class="bi bi-instagram" aria-hidden="true"></i></a>
        <a href="${tt}" rel="noopener" target="_blank" aria-label="TikTok"><i class="bi bi-tiktok" aria-hidden="true"></i></a>
        <a href="tel:+${BRAND.WHATSAPP_NUMBER}" aria-label="Call"><i class="bi bi-telephone" aria-hidden="true"></i></a>
      </div>
    </div>`;
  document.body.append(scrim, sheet);

  const openBtn = document.querySelector("[data-open-menu]");
  const open = () => {
    sheet.classList.add("is-open");
    scrim.classList.add("is-open");
    document.documentElement.classList.add("no-scroll");
    openBtn.setAttribute("aria-expanded", "true");
    sheet.querySelector("[data-close-menu]").focus({ preventScroll: true });
  };
  const close = () => {
    if (!sheet.classList.contains("is-open")) return;
    sheet.classList.remove("is-open");
    scrim.classList.remove("is-open");
    document.documentElement.classList.remove("no-scroll");
    openBtn.setAttribute("aria-expanded", "false");
    openBtn.focus();
  };
  openBtn.addEventListener("click", open);
  scrim.addEventListener("click", close);
  sheet.querySelector("[data-close-menu]").addEventListener("click", close);
  sheet.addEventListener("click", (e) => {
    if (e.target.closest("a")) {
      sheet.classList.remove("is-open");
      scrim.classList.remove("is-open");
      document.documentElement.classList.remove("no-scroll");
    }
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  matchMedia("(min-width: 860px)").addEventListener("change", (e) => {
    if (e.matches) close();
  });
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
  <a class="card reveal" style="--reveal-delay:${delay}ms" href="${productUrl(p.slug)}" aria-label="${p.name}, ${money(p.price)}">
    <div class="card__media img-shell">
      <div class="card__badges">
        ${p.isNew ? '<span class="badge badge--new">New</span>' : ""}
        ${oos ? '<span class="badge badge--oos">Sold out</span>' : low ? '<span class="badge badge--low">Low stock</span>' : ""}
        ${custom}
      </div>
      <img src="${p.thumbs[0]}" data-fallback="${imgFallback(p)}" alt="${p.name}" loading="${eager ? "eager" : "lazy"}"${eager ? ' fetchpriority="high"' : ""} decoding="async">
      ${oos ? "" : `<button class="card__add" type="button" data-quick-add data-id="${esc(p.id)}" data-stock="${p.stock}" data-color="${esc((p.colors || [])[0] || "")}" data-multi="${(p.colors || []).length > 1 ? 1 : 0}" data-name="${esc(p.name)}" data-slug="${esc(p.slug)}" aria-label="${(p.colors || []).length > 1 ? "Choose options for" : "Add to basket:"} ${esc(p.name)}"><i class="bi ${(p.colors || []).length > 1 ? "bi-palette" : "bi-bag-plus"}" aria-hidden="true"></i></button>`}
    </div>
    <div class="card__body">
      <span class="card__cat">${p.category}</span>
      <span class="card__name">${p.name}</span>
      <span class="card__price">${money(p.price)}</span>
    </div>
  </a>`;
}
const REDUCED = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function flyToCart(src) {
  if (!src || REDUCED() || !src.animate) return;
  const target = [
    ...document.querySelectorAll(
      ".topbar [data-open-cart], .topbar a[href='checkout.html']",
    ),
  ].find((el) => el.offsetWidth);
  if (!target) return;
  const a = src.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  if (!a.width) return;
  const size = Math.min(72, a.width);
  const sx = a.left + a.width / 2 - size / 2;
  const sy = a.top + a.height / 2 - size / 2;
  const dx = t.left + t.width / 2 - size / 2 - sx;
  const dy = t.top + t.height / 2 - size / 2 - sy;
  const el = document.createElement("div");
  el.className = "fly";
  el.style.cssText = `left:${sx}px;top:${sy}px;width:${size}px;height:${size}px;background-image:url("${src.currentSrc || src.src}")`;
  document.body.appendChild(el);
  const anim = el.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1, offset: 0 },
      {
        transform: `translate(${dx * 0.5}px,${dy * 0.5 - 70}px) scale(0.7)`,
        opacity: 1,
        offset: 0.5,
      },
      {
        transform: `translate(${dx}px,${dy}px) scale(0.15)`,
        opacity: 0.4,
        offset: 1,
      },
    ],
    { duration: 650, easing: "cubic-bezier(.5,0,.75,.4)" },
  );
  anim.onfinish = () => {
    el.remove();
    target.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.25)" },
        { transform: "scale(1)" },
      ],
      { duration: 320, easing: "cubic-bezier(.34,1.56,.64,1)" },
    );
  };
}

function slideIndicator(box, key, bar) {
  if (!box) return;
  let ind = box.querySelector(".slide-ind");
  if (!ind) {
    ind = document.createElement("span");
    ind.className = "slide-ind" + (bar ? " slide-ind--bar" : "");
    ind.setAttribute("aria-hidden", "true");
    box.prepend(ind);
  }
  const measure = () => {
    const act = box.querySelector('[aria-current="page"]');
    if (!act || !box.offsetWidth) return null;
    const b = box.getBoundingClientRect();
    const r = act.getBoundingClientRect();
    return bar
      ? { x: r.left - b.left + r.width / 2 - 16, y: 0, w: 32, h: 3 }
      : { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
  };
  const set = (m) => {
    ind.style.width = m.w + "px";
    ind.style.height = m.h + "px";
    ind.style.transform = `translate(${m.x}px,${m.y}px)`;
  };
  const cur = measure();
  if (!cur) {
    ind.style.opacity = "0";
    box.classList.remove("has-ind");
    try {
      sessionStorage.removeItem(key);
    } catch {}
    return;
  }
  let prev = null;
  try {
    prev = JSON.parse(sessionStorage.getItem(key));
  } catch {}
  box.classList.add("has-ind");
  ind.style.opacity = "1";
  set(cur);
  if (prev && !REDUCED() && ind.animate)
    ind.animate(
      [
        {
          transform: `translate(${prev.x}px,${prev.y}px)`,
          width: prev.w + "px",
        },
        { transform: `translate(${cur.x}px,${cur.y}px)`, width: cur.w + "px" },
      ],
      { duration: 420, easing: "cubic-bezier(.34,1.3,.64,1)" },
    );
  try {
    sessionStorage.setItem(key, JSON.stringify(cur));
  } catch {}
  let raf = 0;
  addEventListener("resize", () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const m = measure();
      if (m) {
        set(m);
        ind.style.opacity = "1";
        box.classList.add("has-ind");
      }
    });
  });
}

function initSlidingTabs() {
  const run = () => {
    slideIndicator(document.querySelector(".nav-desktop"), "tab:desk", false);
    slideIndicator(document.querySelector(".tabbar"), "tab:bar", true);
  };
  run();
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(() => {
      document.querySelectorAll(".slide-ind").forEach((i) => {
        const box = i.parentElement;
        const act = box.querySelector('[aria-current="page"]');
        if (!act || !box.offsetWidth) return;
        const b = box.getBoundingClientRect();
        const r = act.getBoundingClientRect();
        const bar = i.classList.contains("slide-ind--bar");
        const x = bar ? r.left - b.left + r.width / 2 - 16 : r.left - b.left;
        i.style.width = (bar ? 32 : r.width) + "px";
        i.style.transform = `translate(${x}px,${bar ? 0 : r.top - b.top}px)`;
      });
    });
}

let cartToastTimer;
export function cartToast(name, qty = 1, thumb = "") {
  document.querySelector(".cart-toast")?.remove();
  clearTimeout(cartToastTimer);
  const t = document.createElement("div");
  t.className = "cart-toast";
  t.setAttribute("role", "status");
  const checkout = location.pathname
    .replace(/\.html$/, "")
    .endsWith("/checkout");
  t.innerHTML = `
    ${thumb ? `<img src="${esc(thumb)}" alt="" width="40" height="40">` : `<span class="cart-toast__ic"><i class="bi bi-check-lg" aria-hidden="true"></i></span>`}
    <span class="cart-toast__txt"><strong>${qty > 1 ? `${qty} added` : "Added to basket"}</strong><small>${esc(name)}</small></span>
    ${checkout ? "" : '<a class="cart-toast__go" href="checkout.html" data-open-cart>View</a>'}`;
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add("is-in"));
  cartToastTimer = setTimeout(() => {
    t.classList.remove("is-in");
    setTimeout(() => t.remove(), 300);
  }, 2600);
}

function initQuickAdd() {
  document.addEventListener(
    "click",
    (e) => {
      const b = e.target.closest("[data-quick-add]");
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      if (b.dataset.multi === "1") {
        location.href = productUrl(b.dataset.slug);
        return;
      }
      const id = b.dataset.id;
      const stock = Number(b.dataset.stock);
      const line = loadCart().find((l) => String(l.id) === String(id));
      if (stock - (line ? line.qty : 0) <= 0) {
        toast("Every one we have is already in your basket");
        return;
      }
      addToCart(isNaN(Number(id)) ? id : Number(id), 1, stock, b.dataset.color);
      flyToCart(b.closest(".card__media")?.querySelector("img"));
      cartToast(
        b.dataset.name,
        1,
        b.closest(".card__media")?.querySelector("img")?.currentSrc,
      );
      const i = b.querySelector("i");
      b.classList.add("is-done");
      i.className = "bi bi-check-lg";
      setTimeout(() => {
        b.classList.remove("is-done");
        i.className = "bi bi-bag-plus";
      }, 1200);
    },
    true,
  );
}
export function renderFooter() {
  const f = document.createElement("footer");
  f.className = "footer";
  const ig = `https://instagram.com/${BRAND.INSTAGRAM_HANDLE}`;
  const tt = `https://www.tiktok.com/@${BRAND.TIKTOK_HANDLE}`;
  const wa = `https://wa.me/${BRAND.WHATSAPP_NUMBER}`;
  f.innerHTML = `
    <div class="wrap footer__grid">
      <div class="footer__about">
        <div class="footer__brandrow">
          <a class="brand" href="index.html">
            <img class="brand__mark" src="/logo.png" alt="" width="44" height="44" decoding="async">
            <span>${BRAND_HTML}</span>
          </a>
          <div class="footer__social">
            <a href="${ig}" rel="noopener" target="_blank" aria-label="Instagram"><i class="bi bi-instagram" aria-hidden="true"></i></a>
            <a href="${tt}" rel="noopener" target="_blank" aria-label="TikTok"><i class="bi bi-tiktok" aria-hidden="true"></i></a>
            <a href="${wa}" rel="noopener" target="_blank" aria-label="WhatsApp"><i class="bi bi-whatsapp" aria-hidden="true"></i></a>
          </div>
        </div>
        <p class="footer__tagline">${esc(BRAND.TAGLINE)}</p>
        <a class="footer__wa" href="${wa}" rel="noopener" target="_blank"><i class="bi bi-whatsapp" aria-hidden="true"></i>Chat with us</a>
        <p class="footer__meta"><i class="bi bi-geo-alt" aria-hidden="true"></i>Handmade in Kathmandu, Nepal</p>
      </div>
      <nav aria-label="Shop">
        <h4>Shop</h4>
        <ul>
          <li><a href="shop.html"><i class="bi bi-bag-heart" aria-hidden="true"></i><span>All pieces</span></a></li>
          <li><a href="${CAT_URL.crochet}"><i class="bi bi-flower1" aria-hidden="true"></i><span>Crochet</span></a></li>
          <li><a href="${CAT_URL.bracelet}"><i class="bi bi-gem" aria-hidden="true"></i><span>Bracelets</span></a></li>
          <li class="footer__x"><a href="${DEV ? "shop.html" : "/shop"}"><i class="bi bi-stars" aria-hidden="true"></i><span>New arrivals</span></a></li>
          <li><a href="custom.html"><i class="bi bi-scissors" aria-hidden="true"></i><span>Custom orders</span></a></li>
        </ul>
      </nav>
      <nav aria-label="Help">
        <h4>Help</h4>
        <ul>
          <li><a href="policies.html#shipping"><i class="bi bi-truck" aria-hidden="true"></i><span>Shipping</span></a></li>
          <li><a href="policies.html#returns"><i class="bi bi-arrow-repeat" aria-hidden="true"></i><span>Returns</span></a></li>
          <li class="footer__x"><a href="policies.html#privacy"><i class="bi bi-shield-check" aria-hidden="true"></i><span>Privacy</span></a></li>
          <li><a href="index.html#faq"><i class="bi bi-question-circle" aria-hidden="true"></i><span>FAQ</span></a></li>
        </ul>
      </nav>
      <nav aria-label="About">
        <h4>About</h4>
        <ul>
          <li><a href="about.html"><i class="bi bi-heart" aria-hidden="true"></i><span>Our story</span></a></li>
          <li class="footer__x"><a href="${ig}" rel="noopener" target="_blank"><i class="bi bi-instagram" aria-hidden="true"></i><span>Instagram</span></a></li>
          <li><a href="contact.html"><i class="bi bi-chat-heart" aria-hidden="true"></i><span>Contact</span></a></li>
        </ul>
      </nav>
    </div>
    <div class="wrap footer__bottom">
      <span>© ${new Date().getFullYear()} ${BRAND_HTML}. Made with love.</span>
      <a href="#main" class="footer__top"><i class="bi bi-arrow-up" aria-hidden="true"></i> Back to top</a>
    </div>`;
  f.querySelectorAll(".footer__grid > *, .footer__bottom").forEach((el, i) => {
    el.classList.add("reveal");
    el.style.setProperty("--reveal-delay", `${i * 70}ms`);
  });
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
      ? ' · <span class="text-danger">Low stock</span>'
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
    <button class="cart-item__remove" type="button" data-remove="${id}" aria-label="Remove ${name} from basket"><i class="bi bi-trash3" aria-hidden="true"></i><span>Remove</span></button>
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
      <h2>Your basket <span class="drawer__count" data-cart-count hidden></span></h2>
      <button class="icon-btn" type="button" data-close-drawer aria-label="Close basket">
        <i class="bi bi-x-lg" aria-hidden="true"></i>
      </button>
    </div>
    <div class="drawer__body" data-cart-lines></div>
    <div class="drawer__foot" data-cart-foot hidden>
      <div class="cart-subtotal"><span>Subtotal</span><span data-cart-subtotal>${money(0)}</span></div>
      <p class="cart-fine">Delivery is arranged at checkout.</p>
      <p class="cart-note" data-cart-note hidden>Remove the sold-out pieces to check out.</p>
      <a class="btn btn--primary btn--lg" href="checkout.html">Checkout <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
      <button class="drawer__more" type="button" data-close-drawer>Continue shopping</button>
    </div>`;
  document.body.append(scrim, drawer);

  const body = drawer.querySelector("[data-cart-lines]");
  const foot = drawer.querySelector("[data-cart-foot]");
  const note = drawer.querySelector("[data-cart-note]");
  const subtotalEl = drawer.querySelector("[data-cart-subtotal]");
  const countEl = drawer.querySelector("[data-cart-count]");
  let byId = {};
  let lastFocus = null;
  const isOpen = () => drawer.classList.contains("is-open");

  const emptyHtml = `<div class="empty">
    <i class="bi bi-bag-x" aria-hidden="true"></i>
    <p>Your basket is empty — let's fix that!</p>
    <a class="btn btn--primary mt-16" href="shop.html">Browse the shop</a>
  </div>`;

  async function render(force = false) {
    const cart = loadCart();
    const n = cartCount();
    countEl.textContent = n;
    countEl.hidden = !n;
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
      body.innerHTML = Array.from(
        { length: Math.min(loadCart().length, 3) },
        () =>
          '<div class="cart-item cart-item--skel" aria-hidden="true"><span class="skel skel--img"></span><span><span class="skel"></span><span class="skel skel--sm"></span></span></div>',
      ).join("");
    drawer.classList.add("is-open");
    scrim.classList.add("is-open");
    document.documentElement.classList.add("no-scroll");
    drawer.querySelector("[data-close-drawer]").focus({ preventScroll: true });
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
  drawer
    .querySelectorAll("[data-close-drawer]")
    .forEach((b) => b.addEventListener("click", close));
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
  if (window.__chromeReady) return;
  window.__chromeReady = true;
  if (document.querySelector("base")) {
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.setAttribute("href", location.pathname + a.getAttribute("href"));
    });
  }
  inject();
  renderChrome();
  initSlidingTabs();
  initQuickAdd();
  renderFooter();
  renderCartDrawer();
  hydrateDoodles();
  hydrateImages();
  updateCartBadges();
  document.addEventListener("cart:change", () => updateCartBadges(true));
}
