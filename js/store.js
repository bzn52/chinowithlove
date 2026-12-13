/* Product data: cached list from the Supabase-backed API layer.
   Live price/stock are always re-fetched when the cart opens. */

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

/* Color swatch colors used across filter chips + product options */
export const COLOR_MAP = {
  pink: "#F2A7BB",
  yellow: "#F2CC5A",
  green: "#8FBF8F",
  sage: "#B7CDB4",
  lavender: "#C4B2E0",
  blue: "#93BFD6",
  cream: "#F5EAD8",
  white: "#FAFAFA",
  gold: "#D9A94E",
  brown: "#A07850",
  red: "#E08A8A",
  orange: "#EFB078",
};

export const CATEGORIES = [
  { id: "crochet", label: "Crochet" },
  { id: "bracelet", label: "Bracelets" },
];

export function colorOf(p) {
  return (p.colors && p.colors[0]) || "pink";
}
