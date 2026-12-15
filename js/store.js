import { supabase } from "../src/lib/supabase.js";
import {
  getProducts as apiGetProducts,
  getProductsByIds,
} from "../src/lib/api.js";

let products = null;

export async function loadProducts() {
  if (products) return products;
  products = await apiGetProducts();
  return products;
}

export function getProduct(id) {
  return (products || []).find((p) => p.id === id) || null;
}

export async function refreshProduct(id) {
  const fresh = await getProductsByIds([id]);
  if (fresh[0] && products) {
    const i = products.findIndex((p) => p.id === id);
    if (i >= 0) products[i] = fresh[0];
  }
  return fresh[0] || null;
}

export function getProducts() {
  return products || [];
}

export const CATEGORIES = [
  { id: "crochet", label: "Crochet" },
  { id: "bracelet", label: "Bracelets" },
];

export function colorOf(p) {
  return (p.colors && p.colors[0]) || "pink";
}

const safeHex = (h) => (/^#[0-9a-f]{3,8}$/i.test(String(h)) ? h : "#dddddd");

const CACHE_KEY = "colors:v1";
let colorsPromise = null;

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY));
    return raw ? new Map(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(map) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify([...map]));
  } catch {}
}

async function fetchColors() {
  const [opts, used] = await Promise.all([
    supabase
      .from("color_options")
      .select("name, hex, is_multi")
      .order("sort_order")
      .order("id"),
    supabase.from("product_colors").select("color_name, hex"),
  ]);
  const map = new Map();
  (opts.data || []).forEach((c) =>
    map.set(c.name, { hex: c.hex, multi: c.is_multi || c.name === "multi" }),
  );
  (used.data || []).forEach((c) => {
    if (!map.has(c.color_name))
      map.set(c.color_name, { hex: c.hex, multi: c.color_name === "multi" });
  });
  if (!opts.error && !used.error) writeCache(map);
  return map;
}

export function loadColors() {
  if (!colorsPromise) {
    const fresh = fetchColors();
    const cached = readCache();
    colorsPromise = cached
      ? (fresh.catch(() => {}), Promise.resolve(cached))
      : fresh;
  }
  return colorsPromise;
}

export function swatchHtml(map, name) {
  const c = map.get(name);
  if (c && c.multi) return '<span class="swatch swatch--multi"></span>';
  return `<span class="swatch" style="background:${safeHex(c && c.hex)}"></span>`;
}
