/**
 * MARKETPLACE PAGES (customer side) — entry point
 *
 * Shared on every marketplace page:
 *   - header shadow on scroll + mobile menu (header.js)
 *   - dropdown menus for filters and sort ([data-menu])
 *   - Save toggles (bookmark fills in)
 * Per page (body[data-page]):
 *   - results: contractors from contractors.js with working filters, sort,
 *     pages and the quote tray (results.js)
 *   - profile: any contractor by `?id=` (profile.js)
 *   - all pages: content eases in once on load.
 *
 * Dropdowns fire a bubbling "menu:change" event when a choice changes, so a
 * page can react (results re-filters). Reduced motion: no fades.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/header.css";
import "../styles/footer.css";
import "../styles/market.css";
import "../styles/photo-viewer.css";
import "../styles/chat.css";
import "../styles/confirm.css";
import { gsap } from "gsap";
import { initHeader } from "../header.js";
import { initResults } from "./results.js";
import { initProfile } from "./profile.js";
import { initLocate } from "./locate.js";
import { initQuotes, initCheckout } from "./booking.js";
import { initJob } from "./job.js";
import { initJobs, jobLists } from "./jobs.js";
import { initMessages } from "./messages.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Handy for tweaking in the browser console during development only
if (import.meta.env?.DEV) window.gsap = gsap;
const page = document.body.dataset.page;

/* directory, results and profile carry both headers: the account menu replaces
 * Log in and Join once someone is signed in (?signed-in=1 does it for testing) */
if (new URLSearchParams(location.search).has("signed-in")) {
  try { sessionStorage.setItem("hilora:signed-in", "1"); } catch {}
}
startHeader();
document.addEventListener("hilora:signed-in", startHeader);
document.addEventListener("hilora:request-sent", countJobs);
initMenus();
initSaves();
if (page === "directory") initDirectory();
if (page === "results") initResults();
if (page === "profile") initProfile();
if (page === "quotes") initQuotes();
if (page === "checkout") initCheckout();
if (page === "booking") initJob();
if (page === "jobs") initJobs();
if (page === "messages") initMessages();
// prototype sign-out: forget the signed-in / phone-confirmed flags for this tab
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-sign-out]")) return;
  try { ["hilora:signed-in", "hilora:phone-ok"].forEach((k) => sessionStorage.removeItem(k)); } catch {}
});
if (!reduce) enter();

function startHeader() {
  const other = document.querySelector("template[data-user-header]");
  let signedIn = false;
  try { signedIn = sessionStorage.getItem("hilora:signed-in") === "1"; } catch {}
  if (other && signedIn) {
    document.querySelector(".site-header").replaceWith(other.content.cloneNode(true));
    other.remove();
  }
  initHeader();
  countJobs();
  initMobileMenu();
}
/* the account menu's "My job bookings" count follows the jobs list */
function countJobs() {
  const jobs = document.querySelector("[data-jobs-count]");
  if (jobs) jobs.textContent = jobLists().ongoing.length;
}

/* ---------- mobile menu (the landing animates it in animations/header.js) ---------- */
function initMobileMenu() {
  const menu = document.getElementById("mobile-menu");
  if (!menu) return;
  menu.addEventListener("menu:open", () => (menu.hidden = false));
  menu.addEventListener("menu:close", () => (menu.hidden = true));
}

/* ---------- dropdown menus ---------- */
function initMenus() {
  const wraps = [...document.querySelectorAll("[data-menu]")];
  const close = (wrap) => {
    const btn = wrap.querySelector("[aria-expanded]");
    const list = wrap.querySelector(".m-menu");
    if (!list || list.hidden) return;
    btn.setAttribute("aria-expanded", "false");
    list.hidden = true;
  };
  const open = (wrap) => {
    wraps.forEach((w) => w !== wrap && close(w));
    const btn = wrap.querySelector("[aria-expanded]");
    const list = wrap.querySelector(".m-menu");
    btn.setAttribute("aria-expanded", "true");
    list.hidden = false;
    if (!reduce) gsap.fromTo(list, { autoAlpha: 0, y: -6, scale: 0.98 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.22, ease: "power2.out" });
  };

  wraps.forEach((wrap) => {
    const btn = wrap.querySelector("[aria-expanded]");
    const list = wrap.querySelector(".m-menu");
    const multi = wrap.hasAttribute("data-multi");
    if (!btn || !list) return;

    btn.addEventListener("click", () => (list.hidden ? open(wrap) : close(wrap)));
    list.addEventListener("click", (e) => {
      const opt = e.target.closest('[role="option"]');
      if (!opt) return;
      if (multi) {
        opt.setAttribute("aria-selected", String(opt.getAttribute("aria-selected") !== "true"));
        const n = list.querySelectorAll('[aria-selected="true"]').length;
        let badge = btn.querySelector(".m-chip__count");
        if (n && !badge) {
          badge = document.createElement("span");
          badge.className = "m-chip__count";
          btn.insertBefore(badge, btn.querySelector("img"));
        }
        if (badge) n ? (badge.textContent = n) : badge.remove();
        btn.classList.toggle("is-on", n > 0);
        wrap.dispatchEvent(new CustomEvent("menu:change", { bubbles: true }));
        return; // multi-select stays open
      }
      list.querySelectorAll('[role="option"]').forEach((o) => o.setAttribute("aria-selected", String(o === opt)));
      const value = wrap.querySelector(".m-field__value, .m-chip__value");
      if (value) value.textContent = opt.textContent;
      const field = wrap.closest(".m-field");
      if (field && field.querySelector(".m-field__clear")) {
        field.classList.toggle("is-set", opt.textContent !== value?.dataset.default);
      }
      close(wrap);
      btn.focus();
      wrap.dispatchEvent(new CustomEvent("menu:change", { bubbles: true }));
    });
    // keyboard: arrows move through options, Enter/Space picks, Esc closes
    list.querySelectorAll('[role="option"]').forEach((o) => (o.tabIndex = -1));
    wrap.addEventListener("keydown", (e) => {
      if (list.hidden) return;
      const opts = [...list.querySelectorAll('[role="option"]')];
      const i = opts.indexOf(document.activeElement);
      if (e.key === "Escape") { close(wrap); btn.focus(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); opts[Math.max(0, i - 1)].focus(); }
      else if ((e.key === "Enter" || e.key === " ") && i >= 0) { e.preventDefault(); opts[i].click(); }
    });
  });

  // the × on a set field resets it
  document.querySelectorAll(".m-field__clear").forEach((x) =>
    x.addEventListener("click", () => {
      const field = x.closest(".m-field");
      const value = field.querySelector(".m-field__value");
      value.textContent = value.dataset.default;
      field.querySelectorAll('[role="option"]').forEach((o) => o.setAttribute("aria-selected", String(o.textContent === value.dataset.default)));
      field.classList.remove("is-set");
      field.dispatchEvent(new CustomEvent("menu:change", { bubbles: true }));
    })
  );

  document.addEventListener("click", (e) => wraps.forEach((w) => !w.contains(e.target) && close(w)));
}

/* ---------- Save toggles (delegated, so cards rendered later work too) ---------- */
function initSaves() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".pro__save, .prof-save");
    if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    const label = b.querySelector("span");
    if (label) label.textContent = on ? "Saved" : "Save for later";
    if (b.dataset.id) {
      try {
        const saved = new Set(JSON.parse(sessionStorage.getItem("hilora:saved") || "[]"));
        on ? saved.add(b.dataset.id) : saved.delete(b.dataset.id);
        sessionStorage.setItem("hilora:saved", JSON.stringify([...saved]));
      } catch {}
    }
    if (!reduce) gsap.fromTo(b.querySelector("svg"), { scale: 0.8 }, { scale: 1, duration: 0.4, ease: "back.out(3)" });
  });
}

/* ---------- directory: area via location (never prefilled) ---------- */
function initDirectory() {
  const form = document.querySelector(".dir-search");
  if (!form) return;
  initLocate(form.querySelector("[data-area]")).prefillIfAllowed();
}

/* ---------- gentle load-in ---------- */
function enter() {
  const targets = document.querySelectorAll(".dir-hero__copy, .dir-search, .cat, .m-band > *, .m-filters, .pro, .tray, .m-note, .prof-head, .prof-card, .prof-sec, .qt__head, .qcard, .qt__job, .co-card, .jb-card, .mj-card");
  gsap.from(targets, { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.035, ease: "power2.out", clearProps: "transform,opacity,visibility" });
}
