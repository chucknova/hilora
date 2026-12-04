/**
 * MARKETPLACE PAGES (customer side) — entry point
 *
 * Shared on every marketplace page:
 *   - header shadow on scroll + mobile menu (header.js)
 *   - dropdown menus for filters and sort ([data-menu])
 *   - Save toggles (bookmark fills in)
 * Per page (body[data-page]):
 *   - results: the quote tray — "Request a quote" adds a contractor (max 3),
 *     the tray lists them with a progress bar, × removes one, and the send
 *     button counts them and opens the request dialog (quote-request.js). The tray survives reloads in this tab
 *     (sessionStorage) and `?add=<id>` adds someone on arrival (used by the
 *     profile page's "Request a Quote").
 *   - all pages: content eases in once on load.
 *
 * Motion is subtle and only explains what changed: a tray row slides open
 * when added and folds away when removed, the progress bar fills to the new
 * count. Reduced motion: the same states, instantly.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/header.css";
import "../styles/market.css";
import { gsap } from "gsap";
import { initHeader } from "../header.js";
import { initQuoteRequest } from "./quote-request.js";
import { initLocate } from "./locate.js";
import { initQuotes, initCheckout } from "./booking.js";
import { initJob } from "./job.js";
import { initJobs } from "./jobs.js";
import { initReport } from "./report.js";
import { initMessages } from "./messages.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Handy for tweaking in the browser console during development only
if (import.meta.env?.DEV) window.gsap = gsap;
const page = document.body.dataset.page;

initHeader();
initMobileMenu();
initMenus();
initSaves();
if (page === "directory") initDirectory();
if (page === "results") initQuoteTray();
if (page === "profile") initProfile();
if (page === "quotes") initQuotes();
if (page === "checkout") initCheckout();
if (page === "booking") initJob();
if (page === "jobs") initJobs();
if (page === "messages") initMessages();
// prototype sign-out: forget the signed-in / phone-confirmed flags for this tab
document.querySelectorAll("[data-sign-out]").forEach((a) =>
  a.addEventListener("click", () => {
    try { ["hilora:signed-in", "hilora:phone-ok"].forEach((k) => sessionStorage.removeItem(k)); } catch {}
  })
);
if (!reduce) enter();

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
    })
  );

  document.addEventListener("click", (e) => wraps.forEach((w) => !w.contains(e.target) && close(w)));
}

/* ---------- Save toggles ---------- */
function initSaves() {
  document.querySelectorAll(".pro__save, .prof-save").forEach((b) =>
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      const label = b.querySelector("span");
      if (label) label.textContent = on ? "Saved" : "Save for later";
      if (!reduce) gsap.fromTo(b.querySelector("svg"), { scale: 0.8 }, { scale: 1, duration: 0.4, ease: "back.out(3)" });
    })
  );
}

/* ---------- quote tray (results) ---------- */
function initQuoteTray() {
  const MAX = 3;
  const KEY = "hilora:quote-tray";
  const tray = document.querySelector(".tray");
  const list = tray.querySelector(".tray__list");
  const fill = tray.querySelector(".tray__fill");
  const hint = tray.querySelector(".tray__hint");
  const send = tray.querySelector(".tray__send");
  const cards = new Map([...document.querySelectorAll(".pro")].map((c) => [c.dataset.id, c]));

  // start as designed (two picked) unless this tab already has a tray
  let picked;
  try { picked = JSON.parse(sessionStorage.getItem(KEY)); } catch { picked = null; }
  if (!Array.isArray(picked)) picked = ["chinedu", "emmanuel"];
  picked = picked.filter((id) => cards.has(id));
  const add = new URLSearchParams(location.search).get("add");
  if (add && cards.has(add) && !picked.includes(add) && picked.length < MAX) picked.push(add);

  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(picked)); } catch {} };

  const row = (id) => {
    const c = cards.get(id).dataset;
    const li = document.createElement("li");
    li.className = "tray__item";
    li.dataset.id = id;
    li.innerHTML = `<img src="${c.photo}" alt="" />
      <div class="tray__who"><p class="tray__name">${c.name}</p><p class="tray__role">${c.role}</p><p class="tray__from">From ${c.from}</p></div>
      <button type="button" class="tray__remove" aria-label="Remove ${c.name}"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15" /></svg></button>`;
    li.querySelector(".tray__remove").addEventListener("click", () => toggle(id));
    return li;
  };

  function render({ animateId, removing } = {}) {
    const n = picked.length;
    tray.classList.toggle("has-items", n > 0);
    fill.style.setProperty("--p", n / MAX);
    hint.textContent = n === 0 ? "Add up to 3" : n < MAX ? `You can still add ${MAX - n === 1 ? "one" : "two"} more` : "That’s the maximum of 3";
    send.textContent = n ? `Send quote request to ${n === 1 ? "1 electrician" : `all ${n}`}` : "Send quote request";
    send.setAttribute("aria-disabled", String(n === 0));
    cards.forEach((card, id) => {
      const on = picked.includes(id);
      const btn = card.querySelector(".pro__quote");
      card.classList.toggle("is-picked", on);
      btn.classList.toggle("is-added", on);
      btn.textContent = on ? "Added to quote request ✓" : "Request a quote";
      btn.setAttribute("aria-pressed", String(on));
      btn.disabled = !on && n >= MAX;
      btn.title = btn.disabled ? "You can request quotes from up to 3 at once" : "";
    });
    if (!removing) {
      list.querySelectorAll(".tray__item:not(.is-leaving)").forEach((li) => !picked.includes(li.dataset.id) && li.remove());
      picked.forEach((id) => {
        if (list.querySelector(`[data-id="${id}"]:not(.is-leaving)`)) return;
        const li = row(id);
        list.appendChild(li);
        if (animateId === id && !reduce) gsap.from(li, { height: 0, paddingTop: 0, paddingBottom: 0, autoAlpha: 0, x: 12, duration: 0.45, ease: "power3.out", clearProps: "all" });
      });
    }
    save();
  }

  function toggle(id) {
    const i = picked.indexOf(id);
    if (i >= 0) {
      picked.splice(i, 1);
      // a row that's folding away is marked, so re-adding the same person
      // straight after gets a fresh row instead of reusing the leaving one
      const li = list.querySelector(`[data-id="${id}"]:not(.is-leaving)`);
      li?.classList.add("is-leaving");
      render({ removing: true });
      if (li) reduce ? li.remove() : gsap.to(li, { height: 0, paddingTop: 0, paddingBottom: 0, autoAlpha: 0, x: 12, duration: 0.35, ease: "power2.in", onComplete: () => li.remove() });
    } else if (picked.length < MAX) {
      picked.push(id);
      render({ animateId: id });
    }
  }

  cards.forEach((card, id) => card.querySelector(".pro__quote").addEventListener("click", () => toggle(id)));

  // the send button opens the request dialog; once sent, the tray empties
  const request = initQuoteRequest({
    getPicked: () => picked.map((id) => ({ id, ...cards.get(id).dataset })),
    onSent: () => {
      picked = [];
      list.innerHTML = "";
      render();
    },
  });
  send.addEventListener("click", (e) => {
    e.preventDefault();
    if (send.getAttribute("aria-disabled") !== "true") request.open();
  });
  render();
}

/* ---------- directory: area via location (never prefilled) ---------- */
function initDirectory() {
  const form = document.querySelector(".dir-search");
  if (!form) return;
  initLocate(form.querySelector("[data-area]")).prefillIfAllowed();
}

/* ---------- profile ---------- */
function initProfile() {
  // "Request a Quote" puts this contractor in the results page's tray
  const cta = document.querySelector(".prof-card__actions .m-btn--primary");
  if (cta) cta.href = "/contractors/results.html?add=chinedu";
  // "Report this contractor" (J1 → J3 toast)
  const report = initReport({ context: "profile", data: { short: "Chinedu" } });
  document.querySelector(".prof-report")?.addEventListener("click", () => report.openContractor());
  // rating bars grow in once they're on screen
  const bars = document.querySelectorAll(".rv-bars__track i");
  if (reduce || !bars.length) return;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    gsap.from(bars, { scaleX: 0, duration: 0.9, stagger: 0.06, ease: "power3.out" });
  }, { threshold: 0.4 });
  io.observe(document.querySelector(".rv-bars"));
}

/* ---------- gentle load-in ---------- */
function enter() {
  const targets = document.querySelectorAll(".dir-hero__copy, .dir-search, .cat, .m-band > *, .m-filters, .pro, .tray, .m-note, .prof-head, .prof-card, .prof-sec, .qt__head, .qcard, .qt__job, .co-card, .jb-card, .mj-card");
  gsap.from(targets, { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.035, ease: "power2.out", clearProps: "transform,opacity,visibility" });
}
