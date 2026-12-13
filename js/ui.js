import { BRAND, CURRENCY } from "./config.js";

/* ---------- Money ---------- */
export function money(n) {
  const gap = /[a-z.]$/i.test(CURRENCY.symbol) ? " " : "";
  return `${CURRENCY.symbol}${gap}${Number(n || 0).toFixed(2)}`;
}

/* ---------- Brand injection ----------
   Any element with [data-brand] gets the shop name, [data-tagline]
   the tagline, etc. Titles include the brand name too. */
export function applyBrand() {
  document
    .querySelectorAll("[data-brand]")
    .forEach((el) => (el.textContent = BRAND.BRAND_NAME));
  document
    .querySelectorAll("[data-tagline]")
    .forEach((el) => (el.textContent = BRAND.TAGLINE));
  document.querySelectorAll("[data-wa-link]").forEach((el) => {
    el.href = `https://wa.me/${BRAND.WHATSAPP_NUMBER}`;
  });
  document.querySelectorAll("[data-ig-link]").forEach((el) => {
    el.href = `https://instagram.com/${BRAND.INSTAGRAM_HANDLE}`;
  });
  document
    .querySelectorAll("[data-ig-handle]")
    .forEach((el) => (el.textContent = `@${BRAND.INSTAGRAM_HANDLE}`));
  document.title = document.title.includes("{brand}")
    ? document.title.replace("{brand}", BRAND.BRAND_NAME)
    : `${document.title} · ${BRAND.BRAND_NAME}`;
}

/* ---------- Scroll reveal (IntersectionObserver) ---------- */
export function initReveal(root = document) {
  const els = root.querySelectorAll(".reveal:not(.is-in)");
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  ) {
    els.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -24px 0px" },
  );
  els.forEach((el) => io.observe(el));
}

/* Stagger a group of siblings that all have .reveal */
export function stagger(els, step = 60) {
  els.forEach((el, i) =>
    el.style.setProperty("--reveal-delay", `${i * step}ms`),
  );
}

/* ---------- Lazy images with skeleton shimmer ----------
   Wraps <img> in .img-shell; flips .is-loaded when it arrives. */
export function hydrateImages(root = document) {
  root
    .querySelectorAll(".img-shell img:not([data-hydrated])")
    .forEach((img) => {
      img.dataset.hydrated = "1";
      const shell = img.closest(".img-shell");
      if (!shell) return;
      const done = () => shell.classList.add("is-loaded");
      if (img.complete && img.naturalWidth > 0) done();
      else {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      }
    });
}

/* ---------- Broken photo fallback ----------
   If a product photo fails to load, swap in its generated placeholder. */
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (
      img.tagName !== "IMG" ||
      !img.dataset.fallback ||
      img.dataset.usedFallback
    )
      return;
    img.dataset.usedFallback = "1";
    img.removeAttribute("srcset");
    img.src = img.dataset.fallback;
  },
  true,
);

/* ---------- Toast ---------- */
let toastTimer;
export function toast(msg) {
  let el = document.querySelector(".toast");
  if (!el) {
    el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = msg;
  requestAnimationFrame(() => el.classList.add("is-on"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-on"), 2200);
}

/* ---------- View Transitions helper (graceful fallback) ---------- */
export function withViewTransition(fn) {
  if (
    document.startViewTransition &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    document.startViewTransition(fn);
  } else {
    fn();
  }
}
