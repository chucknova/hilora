/**
 * The scout app shell: the collapsible sidebar (a copy of the employer one,
 * src/employer/shell.js), parked controls, date and money helpers.
 * esc(), toast() and addPicker() are the employer side's.
 */
import { MANDATES, NOW } from "./data.js";
import { loadAccount, isApproved } from "./account.js";
export { esc, toast, addPicker } from "../employer/shell.js";

export const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const showPicker = () => import.meta.env?.DEV || new URLSearchParams(location.search).has("preview");

/* ---------- dates: "Fri 18 Dec", with the year when it isn't 2026 ---------- */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const at = (iso) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
export function fmt(iso, { weekday = true } = {}) {
  const t = at(iso);
  return `${weekday ? `${DAYS[t.getDay()]} ` : ""}${t.getDate()} ${MONTHS[t.getMonth()]}${t.getFullYear() !== 2026 ? ` ${t.getFullYear()}` : ""}`;
}
export const monthOf = (iso) => MONTHS[at(iso).getMonth()].toUpperCase();
export const dayOf = (iso) => at(iso).getDate();
export function addDays(iso, n) {
  const t = at(iso);
  t.setDate(t.getDate() + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
/* working days (Mon–Fri) after a date */
export function addWorkingDays(iso, n) {
  let d = iso;
  while (n > 0) {
    d = addDays(d, 1);
    const w = at(d).getDay();
    if (w !== 0 && w !== 6) n--;
  }
  return d;
}
export const naira = (n) => `₦${Number(n).toLocaleString("en-US")}`;
export const first = (name) => String(name).trim().split(/\s+/)[0] || "";

/* "2d 14h left", "15d left" */
export function timeLeft(m) {
  const ms = at(m.closes) - NOW;
  if (ms <= 0) return "Closing today";
  const h = Math.floor(ms / 3600000);
  const d = Math.floor(h / 24);
  return d >= 10 ? `${d}d left` : d > 0 ? `${d}d ${h % 24}h left` : `${h}h left`;
}
/* share of the posting window gone, 0–1 */
export function elapsed(m) {
  const all = at(m.closes) - at(m.posted);
  return Math.min(1, Math.max(0, (NOW - at(m.posted)) / all));
}

/* the mandates a scout can see, with the preview's closures applied */
export function mandates() {
  const acc = loadAccount();
  if (!isApproved()) return [];
  const list = structuredClone(MANDATES);
  if (acc.noMandates) return [];
  (acc.closedNow || []).forEach((id) => {
    const m = list.find((x) => x.id === id);
    if (m && !m.closed) m.closed = "2026-12-16";
  });
  return list;
}

export function initShell(current) {
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());
  const side = document.querySelector(".sc-side");
  if (!side) return;
  side.querySelector(`[data-nav="${current}"]`)?.setAttribute("aria-current", "page");

  /* Mandates count: new mandates (Figma shows 2 once approved) */
  const fresh = mandates().filter((m) => m.isNew && !m.closed).length;
  const count = side.querySelector("[data-nav-count]");
  if (fresh && count) {
    count.hidden = false;
    count.textContent = fresh;
    count.setAttribute("aria-label", `${fresh} new`);
  }

  /* wider screens: the sidebar collapses to an icon rail; the choice is remembered */
  const fold = side.querySelector("[data-side-fold]");
  const KEY = "hilora:sc-side-collapsed";
  const links = side.querySelectorAll(".pd-side__nav a, .pd-side__me");
  const setFolded = (folded) => {
    side.classList.toggle("is-collapsed", folded);
    fold.setAttribute("aria-expanded", String(!folded));
    fold.querySelector("[data-fold-label]").textContent = folded ? "Expand menu" : "Collapse menu";
    fold.title = folded ? "Expand menu" : "Collapse menu";
    links.forEach((a) => {
      const label = a.querySelector(".em-side__txt, [data-me-name]")?.textContent.trim();
      if (folded && label) a.title = label;
      else a.removeAttribute("title");
    });
  };
  let folded = false;
  try { folded = localStorage.getItem(KEY) === "1"; } catch {}
  setFolded(folded);
  requestAnimationFrame(() => side.classList.add("is-ready"));
  fold.addEventListener("click", () => {
    folded = !side.classList.contains("is-collapsed");
    setFolded(folded);
    try { localStorage.setItem(KEY, folded ? "1" : "0"); } catch {}
  });

  /* phones: the sidebar folds into a Menu button */
  const menu = side.querySelector("[data-side-menu]");
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    side.classList.toggle("is-open", open);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      menu.click();
      menu.focus();
    }
  });
}
