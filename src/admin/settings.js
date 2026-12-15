import { supabase } from "../lib/supabase.js";
import { esc, confirmDialog, toast, errText } from "./ui.js";

const TONES = ["pink", "butter", "sage", "lavender", "red"];
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);

let root = null;
let colors = [];
let badges = [];

function setupError(e) {
  const msg = (e && e.message) || "";
  if (
    e &&
    (e.code === "42P01" ||
      e.code === "PGRST205" ||
      /could not find the table|does not exist/i.test(msg))
  )
    return "The settings tables are missing. Run the settings SQL in Supabase first.";
  return errText(e);
}

const colorRow = (c) => `<li class="list-plain__row">
  <span class="opt-name"><span class="opt-swatch${c.is_multi ? " swatch--multi" : ""}"${c.is_multi ? "" : ` style="background:${esc(c.hex)}"`}></span>${esc(cap(c.name))}</span>
  <span class="row-actions">
    ${c.is_multi ? "" : `<input class="input-color" type="color" value="${esc(c.hex)}" data-color-hex="${c.id}" aria-label="Shade for ${esc(c.name)}">`}
    <button class="btn btn--ghost btn--sm text-danger" type="button" data-color-del="${c.id}">Delete</button>
  </span>
</li>`;

const badgeRow = (b) => `<li class="list-plain__row">
  <span class="badge badge--${esc(b.tone)}">${esc(b.label)}</span>
  <button class="btn btn--ghost btn--sm text-danger" type="button" data-badge-del="${b.id}">Delete</button>
</li>`;

function paintColors() {
  root.querySelector("[data-color-items]").innerHTML = colors.length
    ? colors.map(colorRow).join("")
    : '<li class="muted">No colors yet. Add your first one below.</li>';
}

function paintBadges() {
  root.querySelector("[data-badge-items]").innerHTML = badges.length
    ? badges.map(badgeRow).join("")
    : '<li class="muted">No badges yet. Add your first one below.</li>';
}

async function addColor(form) {
  const name = form.elements.name.value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  if (!name) {
    toast("Enter a color name");
    return;
  }
  if (colors.some((c) => c.name === name)) {
    toast("That color already exists");
    return;
  }
  const isMultiColor = form.elements.multi.checked;
  const sort = colors.reduce((m, c) => Math.max(m, c.sort_order || 0), 0) + 1;
  const { data, error } = await supabase
    .from("color_options")
    .insert({
      name,
      hex: isMultiColor ? "#C4B2E0" : form.elements.hex.value,
      is_multi: isMultiColor,
      sort_order: sort,
    })
    .select("*")
    .single();
  if (error) {
    toast(setupError(error));
    return;
  }
  colors.push(data);
  form.reset();
  paintColors();
  toast("Color added");
}

async function addBadge(form) {
  const label = form.elements.label.value.trim().replace(/\s+/g, " ");
  if (!label) {
    toast("Enter the badge text");
    return;
  }
  if (badges.some((b) => b.label.toLowerCase() === label.toLowerCase())) {
    toast("That badge already exists");
    return;
  }
  const { data, error } = await supabase
    .from("badge_options")
    .insert({ label, tone: form.elements.tone.value })
    .select("*")
    .single();
  if (error) {
    toast(setupError(error));
    return;
  }
  badges.push(data);
  form.reset();
  paintBadges();
  toast("Badge added");
}

async function removeColor(c) {
  const ok = await confirmDialog({
    title: `Delete "${cap(c.name)}"?`,
    message:
      "Products that already use it keep it. It just disappears from the color picker.",
    confirmLabel: "Delete",
    danger: true,
  });
  if (!ok) return;
  const { data, error } = await supabase
    .from("color_options")
    .delete()
    .eq("id", c.id)
    .select("id");
  if (error || !(data || []).length) {
    toast(error ? setupError(error) : "Could not delete that color");
    return;
  }
  colors = colors.filter((x) => x.id !== c.id);
  paintColors();
  toast("Color deleted");
}

async function removeBadge(b) {
  const ok = await confirmDialog({
    title: `Delete "${b.label}"?`,
    message:
      "Products that already use it keep it. It just disappears from the badge picker.",
    confirmLabel: "Delete",
    danger: true,
  });
  if (!ok) return;
  const { data, error } = await supabase
    .from("badge_options")
    .delete()
    .eq("id", b.id)
    .select("id");
  if (error || !(data || []).length) {
    toast(error ? setupError(error) : "Could not delete that badge");
    return;
  }
  badges = badges.filter((x) => x.id !== b.id);
  paintBadges();
  toast("Badge deleted");
}

async function setHex(c, hex) {
  const { error } = await supabase
    .from("color_options")
    .update({ hex })
    .eq("id", c.id);
  if (error) {
    toast(setupError(error));
    paintColors();
    return;
  }
  c.hex = hex;
  paintColors();
  toast("Shade updated");
}

export async function load(el) {
  root = el;

  if (!root.dataset.bound) {
    root.dataset.bound = "1";
    root.addEventListener("submit", (e) => {
      e.preventDefault();
      if (e.target.matches("[data-color-form]")) addColor(e.target);
      else if (e.target.matches("[data-badge-form]")) addBadge(e.target);
    });
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const d = btn.dataset;
      if (d.colorDel)
        removeColor(colors.find((c) => c.id === Number(d.colorDel)));
      else if (d.badgeDel)
        removeBadge(badges.find((b) => b.id === Number(d.badgeDel)));
    });
    root.addEventListener("change", (e) => {
      const input = e.target.closest("[data-color-hex]");
      if (input)
        setHex(
          colors.find((c) => c.id === Number(input.dataset.colorHex)),
          input.value,
        );
    });
  }

  root.innerHTML = '<p class="muted">Loading…</p>';
  const [colorsRes, badgesRes] = await Promise.all([
    supabase.from("color_options").select("*").order("sort_order").order("id"),
    supabase.from("badge_options").select("*").order("id"),
  ]);
  const err = colorsRes.error || badgesRes.error;
  if (err) {
    root.innerHTML = `<p class="empty">${esc(setupError(err))}</p>`;
    return;
  }
  colors = colorsRes.data;
  badges = badgesRes.data;

  root.innerHTML = `<div class="admin-grid">
    <section class="panel">
      <h3>Colors</h3>
      <ul class="list-plain" data-color-items></ul>
      <form class="inline-add" data-color-form novalidate>
        <input class="input-md" name="name" type="text" maxlength="24" placeholder="Color name" aria-label="Color name">
        <input class="input-color" name="hex" type="color" value="#f2a7bb" aria-label="Pick the shade">
        <label class="check"><input name="multi" type="checkbox"> Multi-color</label>
        <button class="btn btn--primary btn--sm" type="submit">Add color</button>
      </form>
    </section>
    <section class="panel">
      <h3>Badges</h3>
      <ul class="list-plain" data-badge-items></ul>
      <form class="inline-add" data-badge-form novalidate>
        <input class="input-md" name="label" type="text" maxlength="20" placeholder="e.g. Bestseller" aria-label="Badge text">
        <select class="select-pill" name="tone" aria-label="Badge color">${TONES.map((t) => `<option value="${t}">${cap(t)}</option>`).join("")}</select>
        <button class="btn btn--primary btn--sm" type="submit">Add badge</button>
      </form>
    </section>
  </div>`;
  paintColors();
  paintBadges();
}
