import { supabase } from "../lib/supabase.js";
import { imageUrl, thumbUrl, thumbPath, isStoredPath } from "../lib/api.js";
import { productPlaceholder } from "../lib/placeholder.js";
import { CATEGORIES } from "../../js/store.js";
import {
  esc,
  money,
  openDialog,
  closeDialog,
  dialogHead,
  confirmDialog,
  toast,
  errText,
  changed,
} from "./ui.js";

const BUCKET = "product-images";
const MAX_PHOTOS = 8;
const MAX_BADGES = 4;
const TONES = ["pink", "butter", "sage", "lavender", "red"];
const DEFAULTS = {
  name: "",
  slug: "",
  category: "crochet",
  price: "",
  stock: 1,
  description: "",
  materials: "",
  care: "",
  is_new: false,
  is_active: true,
  badges: [],
};

let root = null;
let list = [];
let colorOptions = [];
let badgeOptions = [];
let filters = { q: "", category: "all", status: "all" };
let searchTimer;

const slugify = (s) =>
  String(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
const sortedImages = (p) =>
  [...(p.product_images || [])].sort(
    (a, b) => a.sort_order - b.sort_order || a.id - b.id,
  );
const isStored = isStoredPath;
const colorNames = (p) => (p.product_colors || []).map((c) => c.color_name);
const categoryLabel = (id) =>
  (CATEGORIES.find((c) => c.id === id) || { label: id }).label;
const placeholderFor = (p) =>
  productPlaceholder({
    name: p.name,
    category: p.category,
    colors: colorNames(p),
  });
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const badgeList = (p) =>
  (Array.isArray(p.badges) ? p.badges : [])
    .filter((b) => b && String(b.label || "").trim())
    .map((b) => ({
      label: String(b.label).trim(),
      tone: TONES.includes(b.tone) ? b.tone : "pink",
    }));
const badgeChip = (b) =>
  `<span class="badge badge--${b.tone}">${esc(b.label)}</span>`;
const isMulti = (name) =>
  name === "multi" || colorOptions.some((c) => c.name === name && c.is_multi);

function hexMap() {
  const map = {};
  colorOptions.forEach((c) => {
    map[c.name] = c.hex;
  });
  list.forEach((p) =>
    (p.product_colors || []).forEach((c) => {
      if (!(c.color_name in map) && c.hex) map[c.color_name] = c.hex;
    }),
  );
  return map;
}

function visible(p) {
  const q = filters.q.trim().toLowerCase();
  if (q && !p.name.toLowerCase().includes(q) && !p.slug.includes(q))
    return false;
  if (filters.category !== "all" && p.category !== filters.category)
    return false;
  switch (filters.status) {
    case "shown":
      return p.is_active;
    case "hidden":
      return !p.is_active;
    case "low":
      return p.stock === 1;
    case "out":
      return p.stock === 0;
    default:
      return true;
  }
}

function rowHtml(p) {
  const first = sortedImages(p)[0];
  const ph = placeholderFor(p);
  const src = first ? thumbUrl(first.path) : ph;
  const fallback =
    first && imageUrl(first.path) !== src
      ? `${imageUrl(first.path)}|${ph}`
      : ph;
  const stockBadge =
    p.stock === 0
      ? '<span class="badge badge--oos">Sold out</span>'
      : p.stock === 1
        ? '<span class="badge badge--low">Only 1 left</span>'
        : "";
  return `<div class="product-row${p.is_active ? "" : " is-off"}" data-row="${p.id}">
    <img class="product-row__thumb" src="${esc(src)}" data-fallback="${fallback}" alt="">
    <div class="product-row__main">
      <button class="product-row__name" type="button" data-edit="${p.id}">${esc(p.name)}</button>
      <span class="product-row__sub">
        ${esc(categoryLabel(p.category))}
        ${p.is_new ? '<span class="badge badge--new">New</span>' : ""}
        ${badgeList(p).map(badgeChip).join("")}
        ${p.is_active ? "" : '<span class="badge badge--soft">Hidden</span>'}
        ${stockBadge}
      </span>
    </div>
    <div class="product-row__price">${money(p.price)}</div>
    <div class="product-row__stock">
      <input class="input-sm input-sm--num" type="number" min="0" step="1" value="${p.stock}" data-stock="${p.id}" aria-label="Stock for ${esc(p.name)}">
    </div>
    <div class="product-row__shown">
      <button class="switch switch--bare${p.is_active ? " is-active" : ""}" type="button" data-toggle="${p.id}" aria-pressed="${p.is_active}" aria-label="Show ${esc(p.name)} on the shop"><span class="switch__track" aria-hidden="true"></span></button>
    </div>
    <div class="row-actions product-row__actions">
      <button class="btn btn--ghost btn--sm" type="button" data-edit="${p.id}">Edit</button>
      <button class="btn btn--ghost btn--sm" type="button" data-dup="${p.id}">Duplicate</button>
      <button class="btn btn--ghost btn--sm text-danger" type="button" data-del="${p.id}">Delete</button>
    </div>
  </div>`;
}

function renderList() {
  if (!root) return;
  const shown = list.filter(visible);
  root.querySelector("[data-product-count]").textContent =
    `${shown.length} of ${list.length} product${list.length === 1 ? "" : "s"}`;
  root.querySelector("[data-product-list]").innerHTML = shown.length
    ? shown.map(rowHtml).join("")
    : `<p class="empty">${list.length ? "No products match those filters." : "No products yet. Add your first piece to get started."}</p>`;
}

function repaintRow(p) {
  const row = root.querySelector(`[data-row="${p.id}"]`);
  if (row) row.outerHTML = rowHtml(p);
}

async function patch(p, fields, message) {
  const { error } = await supabase
    .from("products")
    .update(fields)
    .eq("id", p.id);
  if (error) {
    toast(errText(error));
    repaintRow(p);
    return false;
  }
  Object.assign(p, fields);
  toast(message);
  repaintRow(p);
  changed();
  return true;
}

async function removeProduct(p) {
  const { count, error } = await supabase
    .from("order_items")
    .select("id", { count: "exact", head: true })
    .eq("product_id", p.id);
  if (error) {
    toast(errText(error));
    return false;
  }
  if (count > 0) {
    const hide = await confirmDialog({
      title: "This piece can't be deleted",
      message: `${esc(p.name)} appears in ${count} order${count === 1 ? "" : "s"}, so deleting it would break your order history. Hide it from the shop instead?`,
      confirmLabel: "Hide it",
    });
    return hide
      ? patch(p, { is_active: false }, "Hidden from the shop")
      : false;
  }
  const ok = await confirmDialog({
    title: `Delete "${p.name}"?`,
    message:
      "This removes the product and its photos for good. If you might sell it again, hide it instead.",
    confirmLabel: "Delete",
    danger: true,
  });
  if (!ok) return false;
  const paths = (p.product_images || [])
    .map((i) => i.path)
    .filter(isStored)
    .flatMap((x) => [x, thumbPath(x)]);
  const { error: delError } = await supabase
    .from("products")
    .delete()
    .eq("id", p.id);
  if (delError) {
    toast(errText(delError));
    return false;
  }
  if (paths.length) await supabase.storage.from(BUCKET).remove(paths);
  list = list.filter((x) => x.id !== p.id);
  toast("Product deleted");
  renderList();
  changed();
  return true;
}

async function makeVariants(file) {
  if (!file.type.startsWith("image/"))
    throw new Error("That file is not an image.");
  if (file.size > 25 * 1024 * 1024) throw new Error("That file is over 25 MB.");
  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Could not read that image. Try a JPG, PNG or WebP file.");
  }
  const encode = async (maxSide, quality) => {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas
      .getContext("2d")
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    if (!blob) throw new Error("This browser could not convert the image.");
    return blob;
  };
  try {
    return { full: await encode(1400, 0.84), thumb: await encode(480, 0.8) };
  } finally {
    bitmap.close();
  }
}

function photoError(e) {
  const msg = (e && e.message) || String(e);
  if (/row-level security|permission denied|not authorized/i.test(msg))
    return "Not allowed. Sign in as an admin and make sure the admin SQL has been run.";
  if (/bucket not found/i.test(msg))
    return "The product-images storage bucket is missing. Run the storage buckets SQL first.";
  if (/mime|not supported/i.test(msg))
    return "That file type is not accepted. Use JPG, PNG or WebP.";
  if (/exceeded|too large/i.test(msg)) return "That file is too large.";
  return msg || "Something went wrong. Please try again.";
}

function openForm(product = null, preset = null) {
  const edit = Boolean(product);
  const draft = product ? { ...product } : { ...DEFAULTS, ...(preset || {}) };
  const hexOf = hexMap();
  const colors = new Set(
    product ? colorNames(product) : (preset && preset.colors) || [],
  );
  colors.forEach((c) => {
    if (!(c in hexOf)) hexOf[c] = "#ffffff";
  });
  const palette = Object.keys(hexOf);
  const badges = badgeList(draft);
  const flags = {
    is_active: Boolean(draft.is_active),
    is_new: Boolean(draft.is_new),
  };
  let slugTouched = edit;
  let busy = false;

  const sameLabel = (a, b) => a.toLowerCase() === b.toLowerCase();

  const photosHtml = () => {
    if (!product)
      return '<p class="muted">Save the product first, then you can add photos.</p>';
    const imgs = sortedImages(product);
    const full = imgs.length >= MAX_PHOTOS;
    const items = imgs
      .map(
        (img, i) => `<figure class="photo">
        <img src="${esc(thumbUrl(img.path))}" data-fallback="${imageUrl(img.path) !== thumbUrl(img.path) ? `${imageUrl(img.path)}|` : ""}${placeholderFor(product)}" alt="">
        ${i === 0 ? '<span class="badge badge--new photo__main">Main</span>' : ""}
        <figcaption class="photo__bar">
          <button type="button" class="photo__btn" data-photo-move="${img.id}" data-dir="-1" aria-label="Move earlier"${i === 0 ? " disabled" : ""}>←</button>
          <button type="button" class="photo__btn" data-photo-move="${img.id}" data-dir="1" aria-label="Move later"${i === imgs.length - 1 ? " disabled" : ""}>→</button>
          <button type="button" class="photo__btn photo__btn--del" data-photo-del="${img.id}" aria-label="Delete photo">✕</button>
        </figcaption>
      </figure>`,
      )
      .join("");
    return `<div class="photos__grid">${items || '<p class="muted">No photos yet. Until you add one, shoppers see a pastel placeholder.</p>'}</div>
      <div class="photos__actions">
        <label class="btn btn--primary btn--sm${full ? " is-disabled" : ""}">
          <input class="photos__input" type="file" accept="image/*" multiple data-photo-input${full ? " disabled" : ""}>
          Add photos
        </label>
        <span class="photos__hint">${imgs.length} of ${MAX_PHOTOS} · the first photo is the main one · saved as WebP</span>
      </div>
      <p class="msg" data-photo-msg></p>`;
  };

  const colorsHtml = () =>
    palette.length
      ? palette
          .map(
            (c) =>
              `<button class="swatch-btn${colors.has(c) ? " is-active" : ""}" type="button" data-form-color="${esc(c)}" aria-pressed="${colors.has(c)}" aria-label="${esc(cap(c))}" title="${esc(cap(c))}"><span class="swatch${isMulti(c) ? " swatch--multi" : ""}"${isMulti(c) ? "" : ` style="background:${esc(hexOf[c])}"`}></span></button>`,
          )
          .join("")
      : '<span class="muted">No colors yet. Add some in the Settings tab.</span>';

  const badgesHtml = () => {
    const all = [
      ...badgeOptions,
      ...badges.filter(
        (b) => !badgeOptions.some((o) => sameLabel(o.label, b.label)),
      ),
    ];
    return all.length
      ? all
          .map((b) => {
            const on = badges.some((x) => sameLabel(x.label, b.label));
            return `<button class="badge badge--${b.tone} badge--pick${on ? " is-on" : ""}" type="button" data-badge-pick="${esc(b.label)}" aria-pressed="${on}">${esc(b.label)}</button>`;
          })
          .join("")
      : '<span class="muted">No badges yet. Add some in the Settings tab.</span>';
  };

  const html = `<form class="dialog__form" novalidate>
    ${dialogHead(edit ? "Edit product" : "Add product")}
    <div class="dialog__body">
      <div class="form-grid">
        <div class="field form-grid__wide">
          <label for="pf-name">Name</label>
          <input id="pf-name" name="name" type="text" maxlength="120" value="${esc(draft.name)}" placeholder="Peachy Keychain" autocomplete="off">
          <span class="field__err" data-err="name">Enter a name (2 to 120 characters).</span>
        </div>
        <div class="field form-grid__wide">
          <label for="pf-slug">Link name</label>
          <input id="pf-slug" name="slug" type="text" maxlength="80" value="${esc(draft.slug)}" placeholder="peachy-keychain" autocomplete="off">
          <small class="field__hint">Shoppers will see product.html?slug=<strong data-slug-preview></strong>${edit ? ". Changing it breaks old links." : ""}</small>
          <span class="field__err" data-err="slug">Enter a link name using letters and numbers.</span>
        </div>
        <div class="field">
          <label for="pf-category">Category</label>
          <select id="pf-category" name="category">${CATEGORIES.map((c) => `<option value="${c.id}"${draft.category === c.id ? " selected" : ""}>${esc(c.label)}</option>`).join("")}</select>
        </div>
        <div class="field">
          <label for="pf-price">Price</label>
          <input id="pf-price" name="price" type="number" min="0.01" step="0.01" inputmode="decimal" value="${draft.price === "" ? "" : Number(draft.price).toFixed(2)}">
          <span class="field__err" data-err="price">Enter a price above 0.</span>
        </div>
        <div class="field">
          <label for="pf-stock">Stock</label>
          <input id="pf-stock" name="stock" type="number" min="0" step="1" inputmode="numeric" value="${draft.stock}">
          <span class="field__err" data-err="stock">Enter a whole number, 0 or more.</span>
        </div>
        <div class="field">
          <label for="pf-materials">Materials</label>
          <input id="pf-materials" name="materials" type="text" value="${esc(draft.materials)}" placeholder="Cotton yarn, polyester filling">
        </div>
        <div class="field form-grid__wide">
          <label for="pf-description">Description</label>
          <textarea id="pf-description" name="description" rows="4" placeholder="Tell shoppers about this piece">${esc(draft.description)}</textarea>
        </div>
        <div class="field form-grid__wide">
          <label for="pf-care">Care</label>
          <input id="pf-care" name="care" type="text" value="${esc(draft.care)}" placeholder="Spot-clean gently">
        </div>
        <div class="field form-grid__wide">
          <span class="field__label">Colors</span>
          <div class="dots" data-form-colors>${colorsHtml()}</div>
          <small class="field__hint" data-color-summary></small>
        </div>
        <div class="field form-grid__wide">
          <span class="field__label">Badges</span>
          <div class="badge-pick-row" data-badge-list>${badgesHtml()}</div>
          <small class="field__hint">Up to ${MAX_BADGES}. Manage colors and badges in the Settings tab.</small>
        </div>
        <div class="form-grid__wide">
          <button class="switch${flags.is_active ? " is-active" : ""}" type="button" data-form-flag="is_active" aria-pressed="${flags.is_active}"><span>Show on the shop</span><span class="switch__track" aria-hidden="true"></span></button>
          <button class="switch${flags.is_new ? " is-active" : ""}" type="button" data-form-flag="is_new" aria-pressed="${flags.is_new}"><span>Mark as new</span><span class="switch__track" aria-hidden="true"></span></button>
        </div>
      </div>
      <section class="form-section">
        <h3>Photos</h3>
        <div class="photos" data-form-photos>${photosHtml()}</div>
      </section>
      <p class="msg msg--error" data-form-msg role="alert"></p>
    </div>
    <div class="dialog__foot">
      ${edit ? '<button class="btn btn--ghost text-danger push-left" type="button" data-pform-delete>Delete product</button>' : ""}
      <button class="btn btn--ghost" type="button" data-dialog-close>${edit ? "Close" : "Cancel"}</button>
      <button class="btn btn--primary" type="submit" data-form-save>${edit ? "Save changes" : "Add product"}</button>
    </div>
  </form>`;

  const dlg = openDialog(html, { wide: true, onClose: renderList });
  const form = dlg.querySelector("form");

  const slugPreview = () => {
    form.querySelector("[data-slug-preview]").textContent =
      form.elements.slug.value || "your-link-name";
  };
  const colorSummary = () => {
    form.querySelector("[data-color-summary]").textContent = colors.size
      ? `Selected: ${[...colors].map(cap).join(", ")}`
      : "No colors selected.";
  };
  const setMsg = (text) => {
    const el = form.querySelector("[data-form-msg]");
    el.textContent = text;
    el.classList.toggle("is-on", Boolean(text));
  };
  const setPhotoMsg = (text, isError) => {
    const el = form.querySelector("[data-photo-msg]");
    if (!el) return;
    el.textContent = text;
    el.className = `msg ${isError ? "msg--error" : "msg--ok"}${text ? " is-on" : ""}`;
  };
  const paintPhotos = () => {
    form.querySelector("[data-form-photos]").innerHTML = photosHtml();
  };
  const paintBadges = () => {
    form.querySelector("[data-badge-list]").innerHTML = badgesHtml();
  };
  const showErrors = (errors) => {
    form.querySelectorAll("[data-err]").forEach((el) => {
      const msg = errors[el.dataset.err];
      if (msg) el.textContent = msg;
      el.closest(".field").classList.toggle("has-err", Boolean(msg));
    });
  };

  slugPreview();
  colorSummary();

  function readForm() {
    const f = new FormData(form);
    const name = String(f.get("name")).trim();
    const slug = slugify(String(f.get("slug")) || name);
    const price = Number(f.get("price"));
    const stockRaw = String(f.get("stock")).trim();
    const stock = Number(stockRaw);
    const errors = {};
    if (name.length < 2 || name.length > 120)
      errors.name = "Enter a name (2 to 120 characters).";
    if (!slug) errors.slug = "Enter a link name using letters and numbers.";
    if (!(price > 0) || price > 99999999)
      errors.price = "Enter a price above 0.";
    if (stockRaw === "" || !Number.isInteger(stock) || stock < 0)
      errors.stock = "Enter a whole number, 0 or more.";
    return {
      errors,
      payload: {
        name,
        slug,
        category: String(f.get("category")),
        price: Math.round(price * 100) / 100,
        description: String(f.get("description")).trim(),
        materials: String(f.get("materials")).trim(),
        care: String(f.get("care")).trim(),
        stock,
        is_new: flags.is_new,
        is_active: flags.is_active,
        badges: badges.map((b) => ({ label: b.label, tone: b.tone })),
      },
    };
  }

  async function syncColors(productId, existing) {
    const wanted = [...colors];
    const stale = (c) =>
      colors.has(c.color_name) &&
      String(c.hex || "").toLowerCase() !==
        String(hexOf[c.color_name] || "").toLowerCase();
    const remove = existing
      .filter((c) => !colors.has(c.color_name) || stale(c))
      .map((c) => c.id);
    const have = new Set(
      existing.filter((c) => !stale(c)).map((c) => c.color_name),
    );
    const add = wanted
      .filter((n) => !have.has(n))
      .map((n) => ({
        product_id: productId,
        color_name: n,
        hex: hexOf[n] || "#FFFFFF",
      }));
    let result = existing.filter((c) => colors.has(c.color_name) && !stale(c));
    if (remove.length) {
      const { data, error } = await supabase
        .from("product_colors")
        .delete()
        .in("id", remove)
        .select("id");
      if (error) throw error;
      if ((data || []).length < remove.length)
        throw new Error(
          "Colors could not be removed. Run the product_colors admin policy SQL in Supabase.",
        );
    }
    if (add.length) {
      const { data, error } = await supabase
        .from("product_colors")
        .insert(add)
        .select("id, color_name, hex");
      if (error) throw error;
      result = [...result, ...data];
    }
    return result;
  }

  async function save() {
    if (busy) return;
    const { errors, payload } = readForm();
    showErrors(errors);
    setMsg("");
    if (Object.keys(errors).length) return;
    busy = true;
    const btn = form.querySelector("[data-form-save]");
    btn.disabled = true;
    btn.textContent = "Saving…";
    try {
      const query = edit
        ? supabase.from("products").update(payload).eq("id", product.id)
        : supabase.from("products").insert(payload);
      const { data: row, error } = await query.select("*").single();
      if (error) throw error;
      const colorRows = await syncColors(
        row.id,
        edit ? product.product_colors || [] : [],
      );
      if (edit) {
        Object.assign(product, row, { product_colors: colorRows });
        toast("Product saved");
        changed();
        closeDialog();
      } else {
        const created = {
          ...row,
          product_images: [],
          product_colors: colorRows,
        };
        list.unshift(created);
        toast("Product added. Now add its photos.");
        changed();
        renderList();
        openForm(created);
      }
    } catch (e) {
      if (e && e.code === "23505")
        showErrors({ slug: "That link name is already used. Try another." });
      else if (/badges/i.test((e && e.message) || ""))
        setMsg(
          "The badges column is missing. Run the settings SQL in Supabase first.",
        );
      else setMsg(errText(e));
      busy = false;
      btn.disabled = false;
      btn.textContent = edit ? "Save changes" : "Add product";
    }
  }

  async function uploadPhotos(files) {
    const room = MAX_PHOTOS - sortedImages(product).length;
    const batch = [...files].slice(0, room);
    let next =
      sortedImages(product).reduce((m, i) => Math.max(m, i.sort_order), -1) + 1;
    for (const [n, file] of batch.entries()) {
      setPhotoMsg(`Uploading ${n + 1} of ${batch.length}…`, false);
      const { full, thumb } = await makeVariants(file);
      const path = `${product.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
      const options = { contentType: "image/webp", cacheControl: "31536000" };
      const up = await supabase.storage
        .from(BUCKET)
        .upload(path, full, options);
      if (up.error) throw up.error;
      await supabase.storage
        .from(BUCKET)
        .upload(thumbPath(path), thumb, options);
      const ins = await supabase
        .from("product_images")
        .insert({ product_id: product.id, path, sort_order: next })
        .select("id, path, sort_order")
        .single();
      if (ins.error) {
        await supabase.storage.from(BUCKET).remove([path, thumbPath(path)]);
        throw ins.error;
      }
      product.product_images = [...(product.product_images || []), ins.data];
      next += 1;
      paintPhotos();
    }
    paintPhotos();
    const skipped = files.length > batch.length;
    setPhotoMsg(
      skipped
        ? `Only ${MAX_PHOTOS} photos per product, so some files were skipped.`
        : "Photos saved.",
      skipped,
    );
    changed();
  }

  async function movePhoto(imageId, dir) {
    const imgs = sortedImages(product);
    const i = imgs.findIndex((x) => x.id === imageId);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    const changedRows = imgs
      .map((img, idx) => ({ img, idx }))
      .filter(({ img, idx }) => img.sort_order !== idx);
    const results = await Promise.all(
      changedRows.map(({ img, idx }) =>
        supabase
          .from("product_images")
          .update({ sort_order: idx })
          .eq("id", img.id),
      ),
    );
    const failed = results.find((r) => r.error);
    if (failed) throw failed.error;
    imgs.forEach((img, idx) => {
      img.sort_order = idx;
    });
    product.product_images = imgs;
    paintPhotos();
  }

  async function deletePhoto(imageId) {
    const img = product.product_images.find((x) => x.id === imageId);
    const { error } = await supabase
      .from("product_images")
      .delete()
      .eq("id", imageId);
    if (error) throw error;
    product.product_images = product.product_images.filter(
      (x) => x.id !== imageId,
    );
    if (img && isStored(img.path))
      await supabase.storage
        .from(BUCKET)
        .remove([img.path, thumbPath(img.path)]);
    paintPhotos();
  }

  async function photoTask(task) {
    if (busy) return;
    busy = true;
    try {
      await task();
    } catch (e) {
      paintPhotos();
      setPhotoMsg(photoError(e), true);
    } finally {
      busy = false;
    }
  }

  form.addEventListener("input", (e) => {
    if (e.target.name === "name" && !slugTouched) {
      form.elements.slug.value = slugify(e.target.value);
      slugPreview();
    }
    if (e.target.name === "slug") {
      slugTouched = true;
      slugPreview();
    }
  });

  form.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const d = btn.dataset;
    if (d.formColor) {
      if (colors.has(d.formColor)) colors.delete(d.formColor);
      else colors.add(d.formColor);
      btn.classList.toggle("is-active", colors.has(d.formColor));
      btn.setAttribute("aria-pressed", String(colors.has(d.formColor)));
      colorSummary();
    } else if (d.badgePick !== undefined) {
      const at = badges.findIndex((b) => sameLabel(b.label, d.badgePick));
      if (at >= 0) badges.splice(at, 1);
      else {
        if (badges.length >= MAX_BADGES) {
          setMsg(`You can use up to ${MAX_BADGES} badges.`);
          return;
        }
        const opt = badgeOptions.find((o) => sameLabel(o.label, d.badgePick));
        if (opt) badges.push({ label: opt.label, tone: opt.tone });
      }
      setMsg("");
      paintBadges();
    } else if (d.formFlag) {
      flags[d.formFlag] = !flags[d.formFlag];
      btn.classList.toggle("is-active", flags[d.formFlag]);
      btn.setAttribute("aria-pressed", String(flags[d.formFlag]));
    } else if ("pformDelete" in d) {
      if (await removeProduct(product)) closeDialog();
    } else if (d.photoMove) {
      await photoTask(() => movePhoto(Number(d.photoMove), Number(d.dir)));
    } else if (d.photoDel) {
      if (confirm("Delete this photo?"))
        await photoTask(() => deletePhoto(Number(d.photoDel)));
    }
  });

  form.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-photo-input]");
    if (!input || !input.files.length) return;
    const files = [...input.files];
    await photoTask(() => uploadPhotos(files));
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    save();
  });

  form.elements.name.focus();
}

function duplicate(p) {
  openForm(null, {
    name: `${p.name} (copy)`,
    slug: slugify(`${p.slug}-copy`),
    category: p.category,
    price: p.price,
    stock: p.stock,
    description: p.description,
    materials: p.materials,
    care: p.care,
    is_new: false,
    is_active: false,
    badges: badgeList(p),
    colors: colorNames(p),
  });
}

export async function load(el, payload = {}) {
  root = el;

  if (!root.dataset.bound) {
    root.dataset.bound = "1";
    root.addEventListener("click", async (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const d = btn.dataset;
      const find = (v) => list.find((p) => p.id === Number(v));
      if ("productNew" in d) openForm();
      else if (d.edit) openForm(find(d.edit));
      else if (d.dup) duplicate(find(d.dup));
      else if (d.del) await removeProduct(find(d.del));
      else if (d.toggle) {
        const p = find(d.toggle);
        await patch(
          p,
          { is_active: !p.is_active },
          p.is_active ? "Hidden from the shop" : "Now on the shop",
        );
      }
    });
    root.addEventListener("change", async (e) => {
      const input = e.target.closest("[data-stock]");
      if (input) {
        const p = list.find((x) => x.id === Number(input.dataset.stock));
        const stock = Number(input.value);
        if (
          input.value.trim() === "" ||
          !Number.isInteger(stock) ||
          stock < 0
        ) {
          toast("Stock must be a whole number, 0 or more");
          repaintRow(p);
          return;
        }
        await patch(p, { stock }, "Stock updated");
        return;
      }
      if (e.target.matches("[data-product-category]"))
        filters.category = e.target.value;
      else if (e.target.matches("[data-product-status]"))
        filters.status = e.target.value;
      else return;
      renderList();
    });
    root.addEventListener("input", (e) => {
      if (!e.target.matches("[data-product-search]")) return;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        filters.q = e.target.value;
        renderList();
      }, 200);
    });
  }

  root.innerHTML = '<p class="muted">Loading…</p>';
  const [res, colorsRes, badgesRes] = await Promise.all([
    supabase
      .from("products")
      .select(
        "*, product_images(id, path, sort_order), product_colors(id, color_name, hex)",
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false }),
    supabase
      .from("color_options")
      .select("name, hex, is_multi")
      .order("sort_order")
      .order("id"),
    supabase.from("badge_options").select("label, tone").order("id"),
  ]);
  if (res.error) {
    root.innerHTML = `<p class="empty">${esc(errText(res.error))}</p>`;
    return;
  }
  list = res.data;
  colorOptions = colorsRes.error ? [] : colorsRes.data;
  badgeOptions = badgesRes.error ? [] : badgesRes.data;

  root.innerHTML = `<div class="toolbar-row">
      <div class="toolbar-group">
        <input class="input-search" type="search" placeholder="Search products" aria-label="Search products" data-product-search value="${esc(filters.q)}">
        <select class="select-pill" aria-label="Category" data-product-category>
          <option value="all">All categories</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}"${filters.category === c.id ? " selected" : ""}>${esc(c.label)}</option>`).join("")}
        </select>
        <select class="select-pill" aria-label="Status" data-product-status>
          ${[
            ["all", "All products"],
            ["shown", "On the shop"],
            ["hidden", "Hidden"],
            ["low", "Only 1 left"],
            ["out", "Sold out"],
          ]
            .map(
              ([v, l]) =>
                `<option value="${v}"${filters.status === v ? " selected" : ""}>${l}</option>`,
            )
            .join("")}
        </select>
      </div>
      <button class="btn btn--primary" type="button" data-product-new>Add product</button>
    </div>
    <p class="muted" data-product-count></p>
    <div class="product-head" aria-hidden="true"><span></span><span>Product</span><span>Price</span><span>Stock</span><span>Shown</span><span></span></div>
    <div data-product-list></div>`;
  renderList();

  if (payload.action === "new") openForm();
  else if (payload.id) {
    const p = list.find((x) => x.id === payload.id);
    if (p) openForm(p);
  }
}
