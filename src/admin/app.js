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

const LOCK_KEY = "kb.admin.lock";
const MAX_TRIES = 5;
const LOCK_MS = 15 * 60 * 1000;
const loginForm = document.querySelector("[data-login-form]");
const loginBtn = loginForm.querySelector('button[type="submit"]');
let lockTimer;

function readLock() {
  try {
    return JSON.parse(localStorage.getItem(LOCK_KEY)) || { fails: 0, until: 0 };
  } catch {
    return { fails: 0, until: 0 };
  }
}

function writeLock(v) {
  try {
    localStorage.setItem(LOCK_KEY, JSON.stringify(v));
  } catch {}
}

function lockLeft() {
  return Math.max(0, readLock().until - Date.now());
}

function tickLock() {
  clearInterval(lockTimer);
  const left = lockLeft();
  if (!left) {
    loginBtn.disabled = false;
    loginErr.classList.remove("is-on");
    return;
  }
  loginBtn.disabled = true;
  const paint = () => {
    const ms = lockLeft();
    if (!ms) return tickLock();
    const m = Math.floor(ms / 60000);
    const sec = String(Math.floor((ms % 60000) / 1000)).padStart(2, "0");
    loginErr.textContent = `Too many attempts. Try again in ${m}:${sec}.`;
    loginErr.classList.add("is-on");
  };
  paint();
  lockTimer = setInterval(paint, 1000);
}

tickLock();

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (lockLeft()) return tickLock();
  loginErr.classList.remove("is-on");
  const email = e.target.elements.email.value.trim();
  const password = e.target.elements.password.value;
  loginBtn.disabled = true;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  loginBtn.disabled = false;
  if (!error) {
    writeLock({ fails: 0, until: 0 });
    return;
  }
  const limited =
    error.status === 429 || /rate limit|too many/i.test(error.message || "");
  if (limited) {
    writeLock({ fails: MAX_TRIES, until: Date.now() + LOCK_MS });
    return tickLock();
  }
  const fails = readLock().fails + 1;
  if (fails >= MAX_TRIES) {
    writeLock({ fails, until: Date.now() + LOCK_MS });
    return tickLock();
  }
  writeLock({ fails, until: 0 });
  const left = MAX_TRIES - fails;
  loginErr.textContent = error.message.includes("Invalid login")
    ? `Wrong email or password. ${left} ${left === 1 ? "try" : "tries"} left.`
    : "Could not sign in. Please try again.";
  loginErr.classList.add("is-on");
});

document
  .querySelector("[data-logout]")
  .addEventListener("click", () => supabase.auth.signOut());

tabButtons.forEach((b) =>
  b.addEventListener("click", () => show(b.dataset.tabBtn)),
);
document.addEventListener("admin:goto", (e) => show(e.detail.tab, e.detail));
document.addEventListener("admin:changed", refreshBadges);
