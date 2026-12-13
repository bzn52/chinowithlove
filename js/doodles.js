/* Hand-drawn-style doodle SVGs, referenced by name.
   Usage: <span data-doodle="yarn"></span> or doodle('yarn'). */

const DOODLES = {
  yarn: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="24" r="14"/><path d="M12 20c6 3 18 3 24 0M12 28c6-3 18-3 24 0M24 10v28"/><path d="M36 34c4 3 8 4 10 2" stroke-dasharray="1 5"/></svg>`,
  hook: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M30 8v22a6 6 0 1 1-12 0v-2"/><path d="M30 8c0-3 6-3 6 0s-4 4-8 4"/><path d="M22 18h8M22 24h8"/></svg>`,
  heart: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 40S8 30 8 18a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 12-16 22-16 22z"/></svg>`,
  sparkle: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M24 6v12M24 30v12M6 24h12M30 24h12M11 11l8 8M29 29l8 8M37 11l-8 8M19 29l-8 8"/></svg>`,
  flower: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="24" cy="24" r="5"/><path d="M24 12a5 5 0 1 1 0 8 5 5 0 1 1 0-8zM24 28a5 5 0 1 1 0 8 5 5 0 1 1 0-8zM12 24a5 5 0 1 1 8 0 5 5 0 1 1-8 0zM28 24a5 5 0 1 1 8 0 5 5 0 1 1-8 0z"/></svg>`,
  bag: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 18h24l-2 20a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4l-2-20z"/><path d="M17 22v-6a7 7 0 0 1 14 0v6"/></svg>`,
  bracelet: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="24" cy="24" r="14"/><circle cx="24" cy="10" r="2.6" fill="currentColor" stroke="none"/><circle cx="35" cy="17" r="2.6" fill="currentColor" stroke="none"/><circle cx="35" cy="31" r="2.6" fill="currentColor" stroke="none"/><circle cx="24" cy="38" r="2.6" fill="currentColor" stroke="none"/><circle cx="13" cy="31" r="2.6" fill="currentColor" stroke="none"/><circle cx="13" cy="17" r="2.6" fill="currentColor" stroke="none"/></svg>`,
  truck: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h26v20H4zM30 18h8l6 6v8h-14"/><circle cx="14" cy="36" r="4"/><circle cx="34" cy="36" r="4"/></svg>`,
  chat: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M40 22a16 12 0 0 1-16 12c-2.5 0-4.9-.4-7-1L8 36l3-7A12 10 0 0 1 8 22a16 12 0 0 1 32 0z"/></svg>`,
  ig: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="8" y="8" width="32" height="32" rx="9"/><circle cx="24" cy="24" r="8"/><circle cx="34" cy="14" r="1.6" fill="currentColor" stroke="none"/></svg>`,
  wa: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 6a18 18 0 0 0-15.6 27L6 42l9.4-2.4A18 18 0 1 0 24 6z"/><path d="M18 17c-1 1-2 3 .5 7s6 6.5 8 7 4.5.5 5.5-1l-3-3-3 1c-2-.5-5-3-5.5-5.5l2-2-3-3z"/></svg>`,
  mail: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="10" width="36" height="28" rx="6"/><path d="M6 14l18 13 18-13"/></svg>`,
  check: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 26l9 9L38 14"/></svg>`,
  leaf: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M10 38C10 20 24 10 40 8c-2 16-12 30-30 30z"/><path d="M10 38c4-10 12-18 20-22"/></svg>`,
};

export function doodle(name) {
  return DOODLES[name] || "";
}

export function hydrateDoodles(root = document) {
  root.querySelectorAll("[data-doodle]").forEach((el) => {
    el.innerHTML = doodle(el.dataset.doodle);
  });
}
