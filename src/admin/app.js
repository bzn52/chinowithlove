import { supabase } from "../lib/supabase.js";
import { BRAND } from "../../js/config.js";
import { toast, errText } from "./ui.js";
import * as dashboard from "./dashboard.js";
import * as orders from "./orders.js";
import * as products from "./products.js";
import * as requests from "./requests.js";
import * as settings from "./settings.js";

const TABS = { dashboard, orders, products, requests, settings };

const loginView = document.querySelector("[data-login-view]");
const panelView = document.querySelector("[data-panel-view]");
const loginErr = document.querySelector("[data-login-error]");
const tabButtons = [...document.querySelectorAll("[data-tab-btn]")];
const sections = [...document.querySelectorAll("[data-tab]")];

document.querySelector("[data-admin-brand]").textContent =
  `${BRAND.BRAND_NAME} admin`;
document.title = `Admin · ${BRAND.BRAND_NAME}`;

async function checkAdmin() {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return null;
  const { data, error } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (error || !data) {
    await supabase.auth.signOut();
    return null;
  }
  return session;
}

function showLogin(msg = "") {
  loginView.hidden = false;
  panelView.hidden = true;
  loginErr.textContent = msg;
  loginErr.classList.toggle("is-on", Boolean(msg));
}

function setBadge(name, count) {
  const el = document.querySelector(`[data-badge="${name}"]`);
  el.textContent = count;
  el.hidden = !count;
}

async function refreshBadges() {
  const [o, r] = await Promise.all([
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    supabase
      .from("custom_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
  ]);
  setBadge("orders", o.count || 0);
  setBadge("requests", r.count || 0);
}

function show(name, payload = {}) {
  if (!TABS[name]) name = "dashboard";
  tabButtons.forEach((b) => {
    const on = b.dataset.tabBtn === name;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-selected", String(on));
  });
  sections.forEach((s) => (s.hidden = s.dataset.tab !== name));
  history.replaceState(null, "", `#${name}`);
  TABS[name]
    .load(
      sections.find((s) => s.dataset.tab === name),
      payload,
    )
    .catch((e) => toast(errText(e)));
}

async function showPanel(session) {
  loginView.hidden = true;
  panelView.hidden = false;
  document.querySelector("[data-admin-email]").textContent =
    session.user.email || "";
  show(location.hash.slice(1) || "dashboard");
  refreshBadges();
}

supabase.auth.onAuthStateChange((_event, session) => {
  (async () => {
    if (!session) {
      showLogin();
      return;
    }
    const ok = await checkAdmin();
    if (ok) await showPanel(ok);
    else showLogin("This account is not an admin.");
  })();
});

document
  .querySelector("[data-login-form]")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    loginErr.classList.remove("is-on");
    const email = e.target.elements.email.value.trim();
    const password = e.target.elements.password.value;
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      loginErr.textContent = error.message.includes("Invalid login")
        ? "Wrong email or password."
        : "Could not sign in. Please try again.";
      loginErr.classList.add("is-on");
    }
  });

document
  .querySelector("[data-logout]")
  .addEventListener("click", () => supabase.auth.signOut());

tabButtons.forEach((b) =>
  b.addEventListener("click", () => show(b.dataset.tabBtn)),
);
document.addEventListener("admin:goto", (e) => show(e.detail.tab, e.detail));
document.addEventListener("admin:changed", refreshBadges);
