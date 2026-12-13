/* Data layer — all product/order/custom-request access through Supabase. */

import { supabase } from "./supabase.js";
import { productPlaceholder } from "./placeholder.js";

/* ---------- Shaping: DB rows -> the shape the UI already uses ---------- */

function shapeProduct(p, images = [], colors = []) {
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
    images: images.length ? images : [placeholder],
    colors: colors.length ? colors : ["pink"],
    placeholder, // also used as the fallback if a photo fails to load
  };
}

/* Paths starting with "/" or "http" are used as-is; bare paths are treated
   as files in the public product-images bucket. */
export function imageUrl(path) {
  if (!path || !String(path).trim()) return "";
  if (path.startsWith("/") || path.startsWith("http")) return path;
  return supabase.storage.from("product-images").getPublicUrl(path).data
    .publicUrl;
}

const PRODUCT_SELECT = `
  id, name, slug, category, price, description, materials, care, stock,
  is_new, is_active, created_at,
  product_images(path, sort_order),
  product_colors(color_name, hex)
`;

function shapeRows(rows) {
  return (rows || []).map((p) =>
    shapeProduct(
      p,
      (p.product_images || [])
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((i) => imageUrl(i.path))
        .filter(Boolean),
      (p.product_colors || []).map((c) => c.color_name),
    ),
  );
}

/* ---------- Public reads ---------- */

export async function getProducts({ category, color, sort = "new", q } = {}) {
  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true);

  if (category === "crochet" || category === "bracelet")
    query = query.eq("category", category);
  if (color) query = query.eq("product_colors.color_name", color);
  if (q) query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);

  if (sort === "price-asc") query = query.order("price", { ascending: true });
  else if (sort === "price-desc")
    query = query.order("price", { ascending: false });
  else
    query = query
      .order("is_new", { ascending: false })
      .order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) throw new Error(friendlyError(error));

  let list = shapeRows(data);

  // color filter needs a post-filter (join-based eq filters on child tables
  // can return duplicates across multiple matching color rows)
  if (color) list = list.filter((p) => p.colors.includes(color));

  // "Newest" = new badge first, then stable by id
  if (sort === "new") list.sort((a, b) => b.isNew - a.isNew || a.id - b.id);
  return list;
}

export async function getProductBySlug(slug) {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(friendlyError(error));
  if (!data) return null;
  return shapeProduct(
    data,
    (data.product_images || [])
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((i) => imageUrl(i.path))
      .filter(Boolean),
    (data.product_colors || []).map((c) => c.color_name),
  );
}

export async function getProductsByIds(ids) {
  if (!ids.length) return [];
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .in("id", ids);
  if (error) throw new Error(friendlyError(error));
  return shapeRows(data);
}

/* ---------- Order placement (RPC, one transaction, row locks) ---------- */

export async function placeOrder(payload) {
  const { data, error } = await supabase.rpc("create_order", {
    p_customer_name: payload.name,
    p_phone: payload.phone,
    p_address: payload.address,
    p_notes: payload.notes || "",
    p_payment_method: payload.paymentMethod || "whatsapp",
    p_items: payload.items, // jsonb array of {id, qty}
    p_honeypot: payload.honeypot || "",
  });

  if (error) throw new Error(friendlyError(error));
  const row = Array.isArray(data) ? data[0] : data;
  return { orderId: row.order_id, total: Number(row.total) };
}

/* ---------- Custom requests ---------- */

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

/* ---------- Friendly error mapping ---------- */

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
  return "Something went wrong — please try again in a moment.";
}
