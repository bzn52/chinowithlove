import { supabase } from "./supabase.js";
import { productPlaceholder } from "./placeholder.js";

const BUCKET = "product-images";
const CACHE_KEY = "kb.catalog.v2";
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;

export const isStoredPath = (path) =>
  Boolean(path) && !/^(\/|https?:|data:)/.test(path);

export const thumbPath = (path) =>
  isStoredPath(path) && /\.webp$/.test(path) && !/-s\.webp$/.test(path)
    ? path.replace(/\.webp$/, "-s.webp")
    : path;

export function imageUrl(path) {
  if (!path || !String(path).trim()) return "";
  if (!isStoredPath(path)) return path;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export const thumbUrl = (path) => imageUrl(thumbPath(path));

function shapeProduct(p, photos = [], colors = []) {
  const placeholder = productPlaceholder({
    name: p.name,
    category: p.category,
    colors,
  });
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category,
    price: Number(p.price),
    description: p.description || "",
    materials: (p.materials || "")
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean),
    care: p.care || "",
    stock: p.stock,
    isNew: p.is_new,
    isActive: p.is_active,
    createdAt: p.created_at,
    images: photos.length ? photos.map((x) => x.full) : [placeholder],
    thumbs: photos.length ? photos.map((x) => x.thumb) : [placeholder],
    colors: colors.length ? colors : ["pink"],
    badges: (Array.isArray(p.badges) ? p.badges : [])
      .filter((b) => b && String(b.label || "").trim())
      .map((b) => ({
        label: String(b.label).trim(),
        tone: String(b.tone || "pink"),
      })),
    placeholder,
  };
}

const photosOf = (row) =>
  [...(row.product_images || [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((i) => ({ full: imageUrl(i.path), thumb: thumbUrl(i.path) }))
    .filter((x) => x.full);

const colorsOf = (row) => (row.product_colors || []).map((c) => c.color_name);

const shapeRows = (rows) =>
  (rows || []).map((p) => shapeProduct(p, photosOf(p), colorsOf(p)));

const listSelect = (badges) => `
  id, name, slug, category, price, stock, is_new, is_active, created_at${badges ? ", badges" : ""},
  product_images(path, sort_order),
  product_colors(color_name)
`;

const fullSelect = (badges) => `
  id, name, slug, category, price, description, materials, care, stock,
  is_new, is_active, created_at${badges ? ", badges" : ""},
  product_images(path, sort_order),
  product_colors(color_name, hex)
`;

let hasBadges = true;

async function run(build) {
  let res = await build(hasBadges);
  if (res.error && hasBadges && /badges/i.test(res.error.message || "")) {
    hasBadges = false;
    res = await build(false);
  }
  return res;
}

const firstPhotoOnly = (query) =>
  query
    .order("sort_order", { referencedTable: "product_images" })
    .limit(1, { referencedTable: "product_images" });

const toCache = (p) => {
  const { placeholder, ...rest } = p;
  return {
    ...rest,
    images: p.images.filter((i) => i !== placeholder),
    thumbs: p.thumbs.filter((i) => i !== placeholder),
  };
};

const fromCache = (p) => {
  const placeholder = productPlaceholder({
    name: p.name,
    category: p.category,
    colors: p.colors,
  });
  return {
    ...p,
    placeholder,
    images: p.images.length ? p.images : [placeholder],
    thumbs: p.thumbs.length ? p.thumbs : [placeholder],
  };
};

function writeCache(list) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ at: Date.now(), list: list.map(toCache) }),
    );
  } catch {}
}

export function getCachedProducts() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (!raw || !Array.isArray(raw.list) || Date.now() - raw.at > CACHE_MAX_AGE)
      return null;
    return raw.list.map(fromCache);
  } catch {
    return null;
  }
}

export function clearCatalogCache() {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {}
}

export const sameCatalog = (a, b) =>
  JSON.stringify(a.map(toCache)) === JSON.stringify(b.map(toCache));

export async function getProducts({ category, color, sort = "new", q } = {}) {
  const { data, error } = await run((badges) => {
    let query = firstPhotoOnly(
      supabase
        .from("products")
        .select(listSelect(badges))
        .eq("is_active", true),
    );

    if (category === "crochet" || category === "bracelet")
      query = query.eq("category", category);
    if (color) query = query.eq("product_colors.color_name", color);
    if (q) query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);

    if (sort === "price-asc") return query.order("price", { ascending: true });
    if (sort === "price-desc")
      return query.order("price", { ascending: false });
    return query
      .order("is_new", { ascending: false })
      .order("created_at", { ascending: false });
  });
  if (error) throw new Error(friendlyError(error));

  let list = shapeRows(data);
  if (color) list = list.filter((p) => p.colors.includes(color));
  if (sort === "new") list.sort((a, b) => b.isNew - a.isNew || a.id - b.id);
  if (!category && !color && !q && sort === "new") writeCache(list);
  return list;
}

export async function getProductBySlug(slug) {
  const { data, error } = await run((badges) =>
    supabase
      .from("products")
      .select(fullSelect(badges))
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle(),
  );

  if (error) throw new Error(friendlyError(error));
  if (!data) return null;
  return shapeProduct(data, photosOf(data), colorsOf(data));
}

export async function getProductsByIds(ids) {
  if (!ids.length) return [];
  const { data, error } = await run((badges) =>
    firstPhotoOnly(
      supabase.from("products").select(listSelect(badges)).in("id", ids),
    ),
  );
  if (error) throw new Error(friendlyError(error));
  return shapeRows(data);
}

export async function placeOrder(payload) {
  const { data, error } = await supabase.rpc("create_order", {
    p_customer_name: payload.name,
    p_phone: payload.phone,
    p_address: payload.address,
    p_notes: payload.notes || "",
    p_payment_method: payload.paymentMethod || "whatsapp",
    p_items: payload.items,
    p_honeypot: payload.honeypot || "",
  });

  if (error) {
    console.error(
      "create_order failed:",
      error.code,
      error.message,
      error.details,
      error.hint,
    );
    throw new Error(friendlyError(error));
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    console.error("create_order returned no row:", data);
    throw new Error(
      "Your order may have been saved. Please message us on WhatsApp to check.",
    );
  }
  return { orderId: row.order_id, total: Number(row.total) };
}

export async function submitCustomRequest(payload) {
  const { data, error } = await supabase
    .from("custom_requests")
    .insert({
      name: payload.name,
      phone: payload.contact,
      description: payload.details,
      reference_image: payload.referenceImage || "",
    })
    .select("id")
    .single();

  if (error) throw new Error(friendlyError(error));
  return { requestId: data.id };
}

export function friendlyError(error) {
  const msg = (error && error.message) || String(error);
  const map = [
    [
      /sold out/i,
      "That piece has just sold out — please remove it from your basket to continue.",
    ],
    [
      /only \d+ left|lower the quantity/i,
      "We only have a few of those left — please lower the quantity.",
    ],
    [
      /no longer available/i,
      "One of the items in your basket is no longer available.",
    ],
    [/basket is empty/i, "Your basket is empty."],
    [/valid name/i, "Please tell us your name."],
    [/valid phone/i, "Please enter a valid phone number."],
    [/shipping address/i, "Please enter a complete shipping address."],
    [
      /honeypot/i,
      "Something looked automatic about that request — please try again.",
    ],
    [
      / Queried table|relation .* does not exist|schema/i,
      "The shop database is not set up yet.",
    ],
    [
      /JWT|apikey|Invalid API key/i,
      "Connection problem — check the Supabase settings.",
    ],
    [
      /Failed to fetch|NetworkError/i,
      "Could not reach the shop — check your connection and try again.",
    ],
  ];
  for (const [re, friendly] of map) {
    if (re.test(msg)) return friendly;
  }
  return `Something went wrong — please try again in a moment. [${String(msg).slice(0, 160)}]`;
}
