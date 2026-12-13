/* Builds a placeholder image (SVG data URI) from a product's details.
   Used when a product has no photo, so there are no external requests. */

import { BRAND } from "../../js/config.js";

// Soft background + stroke color for each color name
const PALETTE = {
  pink: ["#FDE9EF", "#E89BB0"],
  yellow: ["#FFF6DA", "#E9BE5A"],
  green: ["#E9F4E7", "#8FBF8F"],
  sage: ["#F0F6EE", "#9DBF9C"],
  lavender: ["#F1ECFA", "#B3A3D9"],
  blue: ["#E8F2F8", "#93BFD6"],
  cream: ["#FFF9F2", "#D9C3A0"],
  white: ["#F7F3EE", "#C9BDB2"],
  gold: ["#FBF1DA", "#D9A94E"],
  brown: ["#F3E9E0", "#A07850"],
  red: ["#FCE8E8", "#E08A8A"],
  orange: ["#FDEEDD", "#EFB078"],
};

// Same hand-drawn icons as doodles.js, picked by category
const ICONS = {
  crochet:
    '<circle cx="24" cy="24" r="14"/><path d="M12 20c6 3 18 3 24 0M12 28c6-3 18-3 24 0M24 10v28"/><path d="M36 34c4 3 8 4 10 2" stroke-dasharray="1 5"/>',
  bracelet:
    '<circle cx="24" cy="24" r="14"/><g fill="currentColor" stroke="none"><circle cx="24" cy="10" r="2.6"/><circle cx="35" cy="17" r="2.6"/><circle cx="35" cy="31" r="2.6"/><circle cx="24" cy="38" r="2.6"/><circle cx="13" cy="31" r="2.6"/><circle cx="13" cy="17" r="2.6"/></g>',
};

const SPARKLE =
  '<path d="M24 6v12M24 30v12M6 24h12M30 24h12M11 11l8 8M29 29l8 8M37 11l-8 8M19 29l-8 8"/>';

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

// Split the name into at most 3 short lines
function wrapName(name, max = 18) {
  const lines = [];
  let cur = "";
  for (const word of String(name || "Handmade piece").split(/\s+/)) {
    if (cur && (cur + " " + word).length > max) {
      lines.push(cur);
      cur = word;
    } else cur = cur ? cur + " " + word : word;
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) {
    lines.length = 3;
    lines[2] = lines[2].slice(0, max - 1) + "…";
  }
  return lines;
}

export function productPlaceholder({ name, category, colors = [] } = {}) {
  const [bg, accent] =
    PALETTE[String(colors[0] || "").toLowerCase()] || PALETTE.pink;
  const icon = ICONS[category] || ICONS.crochet;
  const lines = wrapName(name);
  const size = lines.length === 3 ? 44 : 52; // smaller text for long names
  const gap = Math.round(size * 1.19);
  const startY = 545 - ((lines.length - 1) * gap) / 2;

  const title = lines
    .map(
      (l, i) =>
        `<text x="400" y="${startY + i * gap}" text-anchor="middle" font-size="${size}" font-weight="600" fill="#4A3B36">${esc(l)}</text>`,
    )
    .join("");

  // Temporary logo: the 3-circle mark + shop name, centered at the bottom
  const brand = String(BRAND.BRAND_NAME);
  const textW = brand.length * 26 * 0.52;
  const x0 = 400 - (44 + textW) / 2;
  const logo =
    `<g transform="translate(${x0} 700)">` +
    `<circle cx="20" cy="0" r="20" fill="#F6C6D3"/><circle cx="20" cy="0" r="12" fill="#FCE8B8"/><circle cx="20" cy="0" r="5" fill="#CFE3CE"/>` +
    `<text x="52" y="9" font-size="26" font-weight="600" fill="#7A6A63">${esc(brand)}</text></g>`;

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" font-family="Fredoka, Nunito, system-ui, sans-serif">` +
    `<rect width="800" height="800" fill="${bg}"/>` +
    // dotted "stitched" border
    `<rect x="36" y="36" width="728" height="728" rx="52" fill="none" stroke="${accent}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 15" opacity=".8"/>` +
    // soft circle behind the icon
    `<circle cx="400" cy="280" r="170" fill="#fff" opacity=".6"/>` +
    `<g transform="translate(250 130) scale(6.25)" color="${accent}" fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${icon}</g>` +
    // little sparkles
    `<g fill="none" stroke="${accent}" stroke-width="2.4" stroke-linecap="round" opacity=".7">` +
    `<g transform="translate(110 110) scale(1.6)">${SPARKLE}</g><g transform="translate(600 150) scale(1.1)">${SPARKLE}</g></g>` +
    title +
    `<text x="400" y="655" text-anchor="middle" font-size="22" font-weight="700" letter-spacing="4" fill="${accent}">${esc(String(category || "handmade").toUpperCase())}</text>` +
    logo +
    `</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
