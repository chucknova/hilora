/**
 * RATINGS AND REVIEWS — Figma J13-18 to J13-18d (file GXTYqmOtOTaSpffO9wdeVC).
 *
 *   J13-18   the list: summary, All / Needs a reply tabs, Sort, pages of 10
 *   J13-18a  Reply opens a composer under the review (Edit reply reopens it)
 *   J13-18b  Post reply: the reply shows under the review, the tab count drops, toast
 *   J13-18c  Report opens the "Report this review" dialog
 *   J13-18d  Send report: the actions give way to "Reported. Hilora is checking this review.", toast
 *
 * Replies and reports are kept for the session in sessionStorage "hilora:reviews"
 * ({ [id]: { reply, reported } }) so the page remembers them on reload.
 * Filled in (no frame): Oldest / Highest / Lowest sort, the other 34 reviews,
 * pages 2–4, the empty-reply and phone/email checks, the missing-reason message,
 * and the "Reply updated" toast after editing.
 */
import { gsap } from "gsap";
import { REVIEWS, TOTAL, AVERAGE } from "./reviews-data.js";
import { initToast } from "./toast.js";
import { riseOpen, fadeClose } from "./dialogs.js";
import { pickerTo, previewPicker } from "../market/preview.js";

const KEY = "hilora:reviews";
const PER = 10;
const MAX = 500;
const CONTACT = /(\+?\d[\d\s-]{6,}\d)|(\S+@\S+\.\S+)/;
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function loadSaved() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save(all) {
  try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch { /* still works for this visit */ }
}

const starsHTML = (n, size = 16, on = "i-star-gold", off = "i-star-off") =>
  Array.from({ length: 5 }, (_, i) => `<img src="/assets/business/f7/${i < n ? on : off}.svg" width="${size}" height="${size}" alt="" />`).join("");

/* the frames, for the "Preview state" picker. The reply is the one in the frame:
   a reviewer's sample, never filled in for a real contractor */
const VIEWS = { list: "J13-18 · Ratings and reviews", reply: "J13-18a · Write a reply", posted: "J13-18b · Reply posted", report: "J13-18c · Report a review", reported: "J13-18d · Review reported", done: "Every review replied to" };
const SAMPLE_REPLY = "Thanks, Femi. Sorry about the late start, traffic held me up. Glad the new board is working well.";
function applyView() {
  const params = new URLSearchParams(location.search);
  const view = VIEWS[params.get("view")] ? params.get("view") : null;
  if (!view) return null;
  save({
    posted: { "femi-r": { reply: SAMPLE_REPLY, reported: false } },
    reported: { bola: { reply: "", reported: true } },
    done: Object.fromEntries(REVIEWS.filter((r) => !r.reply).map((r) => [r.id, { reply: r.id === "femi-r" ? SAMPLE_REPLY : `Thank you for the feedback, ${r.who.split(",")[0]}.`, reported: false }])),
  }[view] || {});
  history.replaceState(null, "", location.pathname);
  return view;
}

export function initReviews() {
  const view = applyView();
  const saved = loadSaved();
  const reviews = REVIEWS.map((r) => ({ ...r, ...(saved[r.id] || {}) }));
  const byId = (id) => reviews.find((r) => r.id === id);
  const toast = initToast();

  const listEl = document.querySelector('[data-rv="list"]');
  const pagesEl = document.querySelector('[data-rv="pages"]');
  const tabs = [...document.querySelectorAll("[data-tab]")];
  let tab = "all";
  let sortBy = "new";
  let page = 1;
  let shown = []; // the reviews of the current tab, in order, fixed until the tab/sort changes

  function persist(r) {
    const all = loadSaved();
    all[r.id] = { reply: r.reply, reported: !!r.reported };
    save(all);
  }

  /* ---------- summary ---------- */
  document.querySelector('[data-rv="avg"]').textContent = AVERAGE.toFixed(1);
  document.querySelector('[data-rv="from"]').textContent = `From ${TOTAL} reviews`;
  const scoreStars = document.querySelector(".bz-rv__stars");
  scoreStars.setAttribute("aria-label", `Rated ${AVERAGE.toFixed(1)} out of 5`);
  scoreStars.innerHTML = starsHTML(Math.round(AVERAGE), 20, "i-star-lg", "i-star-off");
  /* Figma scales the bars so 34 of 38 fills 54% of the track: count / total × 60% */
  document.querySelector('[data-rv="dist"]').innerHTML = [5, 4, 3, 2, 1].map((n) => {
    const count = reviews.filter((r) => r.stars === n).length;
    return `<li><span class="bz-rv__n">${n} ★</span><span class="bz-rv__track" aria-hidden="true"><i style="--w:${(count / TOTAL) * 0.6}"></i></span><span class="bz-rv__c">${count}<span class="bz-sr"> ${count === 1 ? "review" : "reviews"}</span></span></li>`;
  }).join("");
  if (!reduce()) gsap.from(".bz-rv__track i", { scaleX: 0, duration: 0.9, delay: 0.2, stagger: 0.05, ease: "power2.out", clearProps: "transform" });

  /* ---------- one review ---------- */
  function actionsHTML(r) {
    const reply = `<button type="button" class="bz-rvbtn" data-reply>${r.reply ? "Edit reply" : `<img src="/assets/business/f7/i-reply-btn.svg" width="18" height="18" alt="" />Reply`}</button>`;
    if (r.reported) {
      /* J13-18d shows the reported line; you can still reply while Hilora checks */
      return `<p class="bz-rvi__reported" tabindex="-1" data-reported><img src="/assets/business/f7/i-flag-muted.svg" width="16" height="16" alt="" />Reported. Hilora is checking this review.</p>
      <div class="bz-rvi__actions">${reply}</div>`;
    }
    return `<div class="bz-rvi__actions">
      ${reply}
      <button type="button" class="bz-rvi__report" data-report><img src="/assets/business/f7/i-flag.svg" width="16" height="16" alt="" /><span>Report</span></button>
    </div>`;
  }
  function itemHTML(r) {
    const name = r.who.split(",")[0];
    return `<article class="bz-rvi" data-id="${r.id}" aria-labelledby="rv-${r.id}">
      <span class="bz-rvi__avatar" aria-hidden="true">${esc(name[0])}</span>
      <div class="bz-rvi__body">
        <h2 class="bz-rvi__who" id="rv-${r.id}">${esc(r.who)}</h2>
        <span class="bz-rvi__stars" role="img" aria-label="${r.stars} out of 5 stars">${starsHTML(r.stars)}</span>
        <p class="bz-rvi__text">${esc(r.text)}</p>
        ${r.reply ? `<div class="bz-rvi__reply" data-reply-box><p class="bz-rvi__reply-who">Your reply</p><p>${esc(r.reply)}</p></div>` : ""}
        <p class="bz-rvi__date">${esc(r.job)} · ${esc(r.when)}</p>
        ${actionsHTML(r)}
      </div>
    </article>`;
  }
  function redraw(r) {
    const old = listEl.querySelector(`[data-id="${r.id}"]`);
    if (!old) return null;
    old.insertAdjacentHTML("afterend", itemHTML(r));
    old.remove();
    return listEl.querySelector(`[data-id="${r.id}"]`);
  }

  /* ---------- list, tabs, sort, pages ---------- */
  const SORTS = {
    new: (a, b) => b.at - a.at,
    old: (a, b) => a.at - b.at,
    high: (a, b) => b.stars - a.stars || b.at - a.at,
    low: (a, b) => a.stars - b.stars || b.at - a.at,
  };
  function collect() {
    shown = reviews.filter((r) => tab === "all" || !r.reply).sort(SORTS[sortBy]);
  }
  function updateCounts() {
    document.querySelector('[data-count="all"]').textContent = reviews.length;
    document.querySelector('[data-count="reply"]').textContent = reviews.filter((r) => !r.reply).length;
  }
  function render(animate) {
    const pages = Math.max(1, Math.ceil(shown.length / PER));
    page = Math.min(page, pages);
    const slice = shown.slice((page - 1) * PER, page * PER);
    listEl.innerHTML = slice.length
      ? slice.map(itemHTML).join("")
      : `<p class="bz-rv__empty">You’ve replied to every review.</p>`;
    listEl.setAttribute("aria-labelledby", `tab-${tab}`);
    pagesEl.hidden = pages < 2;
    pagesEl.innerHTML = `<div class="bz-rv__pagelist">${Array.from({ length: pages }, (_, i) =>
      `<button type="button" class="bz-rv__page" data-page="${i + 1}"${i + 1 === page ? ' aria-current="page"' : ""} aria-label="Page ${i + 1}">${i + 1}</button>`).join("")}</div>`;
    if (animate && !reduce()) gsap.fromTo(listEl.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.28, stagger: 0.03, ease: "power2.out", clearProps: "all" });
  }

  function setTab(next, focus) {
    if (next === tab) return;
    tab = next;
    tabs.forEach((t) => {
      const on = t.dataset.tab === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
    });
    if (focus) tabs.find((t) => t.dataset.tab === tab).focus();
    page = 1;
    collect();
    render(true);
  }
  tabs.forEach((t) => t.addEventListener("click", () => setTab(t.dataset.tab)));
  document.querySelector('[role="tablist"]').addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = tabs.findIndex((t) => t.dataset.tab === tab);
    setTab(tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length].dataset.tab, true);
  });

  pagesEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-page]");
    if (!b || Number(b.dataset.page) === page) return;
    page = Number(b.dataset.page);
    render(true);
    listEl.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
    listEl.focus({ preventScroll: true });
  });

  /* sort menu (same pattern as Quote requests) */
  const sortBtn = document.querySelector("[data-sort-btn]");
  const sortMenu = document.querySelector("[data-sort-menu]");
  const sortItems = [...sortMenu.querySelectorAll("[data-sort]")];
  function toggleMenu(open) {
    sortMenu.hidden = !open;
    sortBtn.setAttribute("aria-expanded", open);
    if (open) {
      sortItems.find((b) => b.getAttribute("aria-checked") === "true").focus();
      if (!reduce()) gsap.fromTo(sortMenu, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.18, ease: "power2.out", clearProps: "all" });
    }
  }
  sortBtn.addEventListener("click", () => toggleMenu(sortMenu.hidden));
  sortItems.forEach((b) => b.addEventListener("click", () => {
    sortBy = b.dataset.sort;
    sortItems.forEach((x) => x.setAttribute("aria-checked", x === b));
    document.querySelector("[data-sort-label]").textContent = b.textContent;
    toggleMenu(false);
    sortBtn.focus();
    page = 1;
    collect();
    render(true);
  }));
  sortMenu.addEventListener("keydown", (e) => {
    const i = sortItems.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sortItems[(i + (e.key === "ArrowDown" ? 1 : -1) + sortItems.length) % sortItems.length].focus(); }
    if (e.key === "Escape") { toggleMenu(false); sortBtn.focus(); }
  });
  document.addEventListener("click", (e) => { if (!sortMenu.hidden && !e.target.closest(".bz-sortwrap")) toggleMenu(false); });

  /* ---------- J13-18a reply composer ---------- */
  let open = null; // { r, form }
  function closeComposer(restoreFocus) {
    if (!open) return;
    const { r } = open;
    open = null;
    const el = redraw(r);
    if (restoreFocus) el?.querySelector("[data-reply]")?.focus();
  }
  function openComposer(r) {
    if (open) closeComposer(false);
    const item = listEl.querySelector(`[data-id="${r.id}"]`);
    const actions = item.querySelector(".bz-rvi__actions");
    const editing = !!r.reply;
    actions.outerHTML = `<form class="bz-rvc" novalidate>
      <label class="bz-rvc__label" for="rvc-${r.id}">Your reply</label>
      <textarea class="bz-rvc__input" id="rvc-${r.id}" maxlength="${MAX}" rows="3" aria-describedby="rvc-help-${r.id}"></textarea>
      <div class="bz-rvc__help"><p id="rvc-help-${r.id}" data-help>Your reply is public. Keep phone numbers and emails out.</p><p class="bz-rvc__count" data-count-chars>0/${MAX}</p></div>
      <div class="bz-rvc__actions">
        <button type="button" class="bz-rvbtn" data-cancel>Cancel</button>
        <button type="submit" class="bz-rvbtn bz-rvbtn--primary">${editing ? "Save reply" : "Post reply"}</button>
      </div>
    </form>`;
    const form = item.querySelector(".bz-rvc");
    const input = form.querySelector("textarea");
    const help = form.querySelector("[data-help]");
    const count = form.querySelector("[data-count-chars]");
    const sync = () => {
      count.textContent = `${input.value.length}/${MAX}`;
      if (help.classList.contains("is-error") && input.value.trim() && !CONTACT.test(input.value)) setError(false);
    };
    function setError(on, text) {
      help.classList.toggle("is-error", on);
      help.textContent = on && text ? text : "Your reply is public. Keep phone numbers and emails out.";
      input.setAttribute("aria-invalid", on);
    }
    input.value = r.reply || "";
    sync();
    input.addEventListener("input", sync);
    input.addEventListener("keydown", (e) => { if (e.key === "Escape") closeComposer(true); });
    form.querySelector("[data-cancel]").addEventListener("click", () => closeComposer(true));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text || CONTACT.test(text)) {
        setError(true, text ? undefined : "Write your reply first.");
        input.focus();
        if (!reduce()) gsap.fromTo(input, { x: 0 }, { keyframes: [{ x: -5 }, { x: 5 }, { x: -3 }, { x: 0 }], duration: 0.3, ease: "none" });
        return;
      }
      r.reply = text;
      persist(r);
      open = null;
      const el = redraw(r);
      updateCounts();
      const box = el.querySelector("[data-reply-box]");
      if (!reduce()) gsap.from(box, { autoAlpha: 0, y: -6, duration: 0.35, ease: "power2.out", clearProps: "all" });
      el.querySelector("[data-reply]").focus();
      const name = r.who.split(",")[0];
      toast(editing
        ? { title: "Reply updated", text: `The new reply shows under ${name}’s review.` }
        : { title: "Reply posted", text: `It now shows under ${name}’s review.` });
    });
    open = { r, form };
    if (!reduce()) gsap.from(form, { opacity: 0, y: -6, duration: 0.3, ease: "power2.out", clearProps: "all" });
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }

  /* ---------- J13-18c report ---------- */
  const dialog = document.getElementById("report-dialog");
  const rForm = dialog.querySelector("form");
  const rErr = dialog.querySelector("#report-err");
  const rMore = dialog.querySelector("#report-more");
  const rSend = rForm.querySelector('[type="submit"]');
  let reporting = null;
  const closeReport = (done) => fadeClose(dialog, done);
  dialog.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => closeReport(() => focusItem(reporting, "[data-report]"))));
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); closeReport(() => focusItem(reporting, "[data-report]")); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) closeReport(() => focusItem(reporting, "[data-report]")); });
  rMore.addEventListener("input", () => rMore.closest(".bz-input").classList.toggle("is-filled", rMore.value !== ""));
  rForm.addEventListener("change", () => {
    if (rForm.reason.value) {
      rErr.hidden = true;
      rForm.querySelector("fieldset").removeAttribute("aria-invalid");
    }
  });
  function focusItem(r, sel) {
    listEl.querySelector(`[data-id="${r?.id}"] ${sel}`)?.focus();
  }
  function openReport(r) {
    reporting = r;
    rForm.reset();
    rErr.hidden = true;
    rMore.closest(".bz-input").classList.remove("is-filled");
    rSend.classList.remove("is-busy");
    riseOpen(dialog);
    dialog.querySelector("[data-autofocus]").focus();
  }
  rForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!rForm.reason.value) {
      rErr.hidden = false;
      const fs = rForm.querySelector("fieldset");
      fs.setAttribute("aria-invalid", "true");
      rForm.querySelector('input[name="reason"]').focus();
      if (!reduce()) gsap.fromTo(fs, { x: 0 }, { keyframes: [{ x: -5 }, { x: 5 }, { x: -3 }, { x: 0 }], duration: 0.3, ease: "none" });
      return;
    }
    rSend.classList.add("is-busy");
    setTimeout(() => {
      const r = reporting;
      r.reported = true;
      persist(r);
      closeReport(() => {
        const el = redraw(r);
        const line = el?.querySelector("[data-reported]");
        if (line) {
          if (!reduce()) gsap.from(line, { opacity: 0, y: -4, duration: 0.35, ease: "power2.out", clearProps: "all" });
          line.focus();
        }
        toast({ title: "Report sent", text: "We’ll let you know what we decide." });
      });
    }, 700);
  });

  /* ---------- clicks in the list ---------- */
  listEl.addEventListener("click", (e) => {
    const item = e.target.closest("[data-id]");
    if (!item) return;
    const r = byId(item.dataset.id);
    if (e.target.closest("[data-reply]")) openComposer(r);
    else if (e.target.closest("[data-report]")) openReport(r);
  });

  collect();
  updateCounts();
  render(false);
  previewPicker([["Reviews", Object.entries(VIEWS)]], view || "list", (k) => (location.href = `${location.pathname}?view=${k}`), "bz-picker");
  if (view === "reply") {
    openComposer(byId("femi-r"));
    const box = listEl.querySelector(".bz-rvc textarea");
    box.value = SAMPLE_REPLY;
    box.dispatchEvent(new Event("input", { bubbles: true }));
    box.scrollIntoView({ block: "center" });
  }
  if (view === "report") { openReport(byId("bola")); pickerTo(dialog); }
  if (view === "posted") toast({ title: "Reply posted", text: "It now shows under Femi’s review." });
  if (view === "reported") toast({ title: "Report sent", text: "We’ll let you know what we decide." });
  if (view === "done") tabs[1].click();
  if (!reduce()) gsap.from([".bz-rv__summary", ...listEl.children], { autoAlpha: 0, y: 10, duration: 0.45, stagger: 0.04, ease: "power2.out", clearProps: "all" });
}
