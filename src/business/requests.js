/**
 * QUOTE REQUESTS — Figma J13-06 (inbox), J13-07 (Your Quote), J13-07b (toast).
 *
 * New / Quoted / Expired tabs, each a list with a detail pane. Only the New
 * tab and Tobi's request are designed; the rest is filled in from the same
 * parts with sample data (requests-data.js), as the user asked on 2026-12-08.
 * Sending a quote moves the request to Quoted; declining removes it, with Undo.
 */
import { gsap } from "gsap";
import { fadeClose, riseOpen } from "./dialogs.js";
import { QUOTED, EXPIRED, REASONS } from "./requests-data.js";
import { loadHandled, saveHandled, openRequests } from "./requests-state.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/* Nigerian mobile numbers, with or without +234 and spaces or dashes */
const PHONE = /(?:\+?234[\s-]?|\b0)[789][01](?:[\s-]?\d){8}\b/g;
const naira = (n) => "₦" + Number(n).toLocaleString("en-NG");
const EMPTY = {
  new: "No new requests right now. We’ll let you know when a customer near you asks for a quote.",
  quoted: "No quotes waiting for a reply.",
  expired: "Nothing has expired.",
};

export function initRequests() {
  const handled = loadHandled();
  const lists = { new: openRequests(), quoted: [...handled.sent, ...QUOTED], expired: [...EXPIRED] };
  const first = lists.new.find((r) => r.id === "tobi") ? "tobi" : lists.new[0]?.id;
  const picked = { new: first, quoted: lists.quoted[0].id, expired: lists.expired[0].id };
  let tab = "new";
  let current = first;

  const listEl = document.querySelector("[data-list]");
  const detail = document.querySelector("[data-detail]");
  const detailPane = detail.closest(".bz-detail");
  const emptyEl = document.querySelector("[data-empty]");
  const fields = Object.fromEntries([...detailPane.querySelectorAll("[data-field]")].map((el) => [el.dataset.field, el]));
  const tabs = [...document.querySelectorAll("[data-tab]")];
  const find = (id) => lists[tab].find((r) => r.id === id);

  /* ---------- the list ---------- */
  function rowHTML(r) {
    let due;
    if (tab === "new") due = `<span class="bz-req__due${r.soon ? " is-soon" : ""}">${r.soon ? '<img src="/assets/business/f2/i-unread.svg" width="8" height="8" alt="" />' : ""}${esc(r.dueText)}</span>`;
    else if (tab === "quoted") due = `<span class="bz-req__due${r.status === "viewed" ? " is-viewed" : ""}">${naira(r.price)} · ${r.status === "viewed" ? "Viewed" : "Not opened yet"}</span>`;
    else due = `<span class="bz-req__due">${REASONS[r.reason].short}</span>`;
    return `<li><button type="button" class="bz-req${r.read || tab === "expired" ? " is-read" : ""}" data-req="${r.id}">
      <span class="bz-avatar">${esc(r.initials)}</span>
      <span class="bz-req__copy">
        <span class="bz-req__line"><strong>${esc(r.name)} from ${esc(r.area)}</strong><span class="bz-req__time">${esc(r.when)}</span></span>
        <span class="bz-req__title">${esc(r.title)}</span>
        ${due}
      </span></button></li>`;
  }
  function renderList() {
    listEl.innerHTML = lists[tab].map(rowHTML).join("");
    listEl.closest("[role=tabpanel]").setAttribute("aria-labelledby", `tab-${tab}`);
    markCurrent();
  }
  function markCurrent() {
    listEl.querySelectorAll("[data-req]").forEach((b) => (b.dataset.req === current ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
  }
  listEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-req]");
    if (b) show(b.dataset.req);
  });

  /* ---------- the detail ---------- */
  function show(id, animate = true) {
    const r = find(id);
    const empty = !r;
    emptyEl.hidden = !empty;
    detail.hidden = empty;
    fields.foot.hidden = empty || tab !== "new";
    if (empty) {
      emptyEl.textContent = EMPTY[tab];
      current = null;
      return;
    }
    if (id === current && animate) return;
    current = picked[tab] = id;
    markCurrent();
    /* content changes at once; the fade only dresses it */
    fields.title.textContent = r.title;
    fields.text.textContent = r.text || "";
    fields.text.hidden = !r.text;
    fields.urgent.hidden = !r.urgent;
    if (r.urgent) fields.urgent.lastChild.textContent = r.urgent;
    fields.photos.hidden = !r.photos;
    if (r.photos) fields.photos.innerHTML = r.photos.map((src, i) => `<li><img src="${src}" width="170" height="150" alt="${esc(r.photoAlt)}, photo ${i + 1}" /></li>`).join("");
    fields.quote.hidden = tab !== "quoted";
    if (tab === "quoted") {
      const q = (k) => fields.quote.querySelector(`[data-q="${k}"]`);
      q("price").textContent = naira(r.price);
      q("start").textContent = r.start;
      q("takes").textContent = r.takes;
      q("note").textContent = r.note;
      q("note").hidden = !r.note;
    }
    fields.state.hidden = tab === "new";
    fields.state.className = "bz-state" + (tab === "quoted" && r.status === "viewed" ? " is-good" : "");
    if (tab === "quoted") fields.state.textContent = `Sent ${r.sent} · ${r.status === "viewed" ? `${r.name} has seen it` : "not opened yet"} · closes in ${r.left}`;
    if (tab === "expired") fields.state.textContent = `${REASONS[r.reason].long(r.name)} · ${r.ended}`;
    if (animate && !reduce()) gsap.fromTo(detail, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }

  /* ---------- tabs ---------- */
  function setTab(next, focus) {
    if (next === tab) return;
    tab = next;
    tabs.forEach((t) => {
      const on = t.dataset.tab === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    current = null;
    renderList();
    show(find(picked[tab]) ? picked[tab] : lists[tab][0]?.id);
    if (!reduce()) gsap.fromTo(listEl.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.025, ease: "power2.out", clearProps: "all" });
  }
  tabs.forEach((t) => t.addEventListener("click", () => setTab(t.dataset.tab)));
  tabs[0].parentNode.addEventListener("keydown", (e) => {
    const i = tabs.findIndex((t) => t.dataset.tab === tab);
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (step) setTab(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true);
  });

  function updateCounts() {
    Object.keys(lists).forEach((k) => (document.querySelector(`[data-count="${k}"]`).textContent = lists[k].length));
    const side = document.querySelector("[data-requests-count]");
    if (side) {
      side.textContent = lists.new.length;
      side.hidden = lists.new.length === 0;
    }
  }

  /* ---------- sort ---------- */
  const sortBtn = document.querySelector("[data-sort-btn]");
  const sortMenu = document.querySelector("[data-sort-menu]");
  const sortItems = [...sortMenu.querySelectorAll("[data-sort]")];
  let sortBy = null; // design order until a sort is picked
  const KEY = {
    due: (r) => (tab === "new" ? r.due : tab === "quoted" ? parseInt(r.left, 10) : -r.at),
    at: (r) => -r.at,
  };
  function applySort() {
    if (!sortBy) return;
    Object.keys(lists).forEach((k) => {
      const prev = tab;
      tab = k;
      lists[k].sort((a, b) => KEY[sortBy](a) - KEY[sortBy](b));
      tab = prev;
    });
  }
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
    applySort();
    renderList();
    if (!reduce()) gsap.fromTo(listEl.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.025, ease: "power2.out", clearProps: "all" });
  }));
  sortMenu.addEventListener("keydown", (e) => {
    const i = sortItems.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sortItems[(i + (e.key === "ArrowDown" ? 1 : -1) + sortItems.length) % sortItems.length].focus(); }
    if (e.key === "Escape") { toggleMenu(false); sortBtn.focus(); }
  });
  document.addEventListener("click", (e) => { if (!sortMenu.hidden && !e.target.closest(".bz-sortwrap")) toggleMenu(false); });

  /* ---------- move a request out of New ---------- */
  function takeFromNew(id) {
    const i = lists.new.findIndex((r) => r.id === id);
    const [r] = lists.new.splice(i, 1);
    const next = lists.new[i] || lists.new[i - 1];
    picked.new = next?.id;
    return { r, i, next };
  }
  function refreshNew(selectId) {
    updateCounts();
    if (tab !== "new") return;
    current = null;
    renderList();
    show(selectId);
    listEl.querySelector(`[data-req="${selectId}"]`)?.focus();
  }

  /* Decline: gone from New, with Undo in the toast. Declines made while the
     toast is still up are gathered, so Undo brings every one of them back. */
  let undone = [];
  function decline() {
    if (tab !== "new" || !current) return;
    const { r, i, next } = takeFromNew(current);
    handled.declined.push(r.id);
    saveHandled(handled);
    if (toastEl.hidden || !undoFn) undone = [];
    undone.push({ r, i });
    const row = listEl.querySelector(`[data-req="${r.id}"]`)?.closest("li");
    const finish = () => refreshNew(next?.id);
    if (row && !reduce()) gsap.to(row, { height: 0, autoAlpha: 0, overflow: "hidden", duration: 0.25, ease: "power2.in", onComplete: finish });
    else finish();
    const names = undone.map((d) => `${d.r.name}’s`);
    toast({
      title: undone.length > 1 ? `${undone.length} requests declined` : "Request declined",
      text: undone.length > 1
        ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)} requests are no longer in your list.`
        : `${r.name}’s request is no longer in your list.`,
      undo: () => {
        const back = undone.reverse();
        undone = [];
        back.forEach((d) => lists.new.splice(Math.min(d.i, lists.new.length), 0, d.r));
        handled.declined = handled.declined.filter((id) => !back.some((d) => d.r.id === id));
        saveHandled(handled);
        const top = back.at(-1).r.id; // the first one declined
        picked.new = top;
        if (tab !== "new") setTab("new");
        refreshNew(top);
      },
    });
  }
  document.querySelector(".bz-detail [data-decline]").addEventListener("click", decline);

  renderList();
  current = null;
  show(first, false);
  updateCounts();

  /* ---------- the quote dialog ---------- */
  const dialog = document.getElementById("quote-dialog");
  const form = dialog.querySelector("form");
  const price = form.elements.price;
  const note = form.elements.note;
  const noteBox = note.closest(".bz-qinput");
  const mirror = dialog.querySelector("[data-mirror]");
  const blocked = dialog.querySelector(".bz-blocked");
  const receive = dialog.querySelector("[data-receive]");
  const send = form.querySelector('[type="submit"]');
  fillDays(form.elements.start);

  document.querySelector("[data-open-quote]").addEventListener("click", () => {
    if (!current) return;
    form.reset();
    form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    updateNote();
    updateReceive(false);
    const req = find(current);
    dialog.querySelector("[data-customer]").textContent = req.name;
    dialog.querySelector("[data-pronoun]").textContent = req.books;
    riseOpen(dialog);
    dialog.querySelector("[data-autofocus]").focus();
  });
  dialog.querySelector("[data-decline]").addEventListener("click", () => fadeClose(dialog, decline));
  dialog.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => fadeClose(dialog)));
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); fadeClose(dialog); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) fadeClose(dialog); }); // click on the backdrop

  /* price: digits only, shown with commas; "You'll receive" follows it */
  price.addEventListener("input", () => {
    const digits = price.value.replace(/\D/g, "").slice(0, 9);
    price.value = digits ? Number(digits).toLocaleString("en-NG") : "";
    updateReceive(true);
  });
  function updateReceive(animate) {
    const show = price.value !== "";
    receive.querySelector("[data-amount]").textContent = price.value;
    if (show === !receive.hidden) return;
    receive.hidden = !show;
    if (show && animate && !reduce()) gsap.fromTo(receive, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }

  /* note: phone numbers are underlined in red and block sending */
  function updateNote() {
    const text = note.value;
    const hasPhone = new RegExp(PHONE.source).test(text);
    mirror.innerHTML = escapeHtml(text).replace(new RegExp(PHONE.source, "g"), (m) => `<mark>${m}</mark>`) + "\n";
    mirror.scrollTop = note.scrollTop;
    noteBox.classList.toggle("is-blocked", hasPhone);
    if (hasPhone === !blocked.hidden) return;
    blocked.hidden = !hasPhone;
    if (hasPhone && !reduce()) gsap.fromTo(blocked, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out", clearProps: "all" });
  }
  note.addEventListener("input", updateNote);
  note.addEventListener("scroll", () => (mirror.scrollTop = note.scrollTop));

  form.addEventListener("input", (e) => e.target.closest(".bz-qinput")?.classList.remove("is-invalid"));
  form.addEventListener("change", (e) => e.target.closest(".bz-qinput")?.classList.remove("is-invalid"));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (send.classList.contains("is-busy")) return;
    const bad = [price, form.elements.start, form.elements.takes].filter((el) => el.value.trim() === "");
    bad.forEach((el) => { el.closest(".bz-qinput").classList.add("is-invalid"); el.setAttribute("aria-invalid", "true"); });
    if (bad.length) return nudge(bad.map((el) => el.closest(".bz-qinput")), bad[0]);
    if (!blocked.hidden) return nudge([blocked], note);
    send.classList.add("is-busy");
    setTimeout(() => {
      send.classList.remove("is-busy");
      const { r, next } = takeFromNew(current);
      const quote = {
        ...r, when: "Just now", at: 200, price: Number(price.value.replace(/\D/g, "")),
        start: form.elements.start.selectedOptions[0].text, takes: form.elements.takes.value.trim(),
        note: note.value.trim(), status: "sent", sent: "today", left: "7 days", read: true,
      };
      lists.quoted.unshift(quote);
      handled.sent.unshift(quote);
      saveHandled(handled);
      picked.quoted = r.id; // Quoted opens on the quote just sent
      refreshNew(next?.id);
      fadeClose(dialog, () => toast({
        title: `Quote sent to ${r.name}`,
        text: `We’ll let you know if ${r.name} books. You’ll find it under Quoted.`,
      }));
    }, reduce() ? 0 : 700);
  });
  [price, form.elements.start, form.elements.takes].forEach((el) => el.addEventListener("input", () => el.removeAttribute("aria-invalid")));

  /* ---------- J13-07b toast ---------- */
  const toastEl = document.querySelector(".bz-toast");
  const undoBtn = toastEl.querySelector("[data-toast-undo]");
  let toastTimer;
  let undoFn = null;
  function toast({ title, text, undo }) {
    toastEl.querySelector("[data-toast-title]").textContent = title;
    toastEl.querySelector("[data-toast-text]").textContent = text;
    undoFn = undo || null;
    undoBtn.hidden = !undo;
    clearTimeout(toastTimer);
    toastEl.hidden = false;
    placeToast();
    if (!reduce()) gsap.fromTo(toastEl, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out" });
    toastTimer = setTimeout(hideToast, 6000);
  }
  /* sit just above the Send / Decline buttons instead of on top of them */
  function placeToast() {
    const foot = fields.foot;
    const top = foot.hidden ? 0 : foot.getBoundingClientRect().top;
    const room = window.innerHeight - top;
    toastEl.style.bottom = top && room > 0 && room < window.innerHeight / 2 ? `${room + 12}px` : "";
  }
  window.addEventListener("resize", () => toastEl.hidden || placeToast());
  function hideToast() {
    clearTimeout(toastTimer);
    if (reduce()) return (toastEl.hidden = true);
    gsap.to(toastEl, { autoAlpha: 0, y: 8, duration: 0.25, ease: "power2.in", onComplete: () => { toastEl.hidden = true; gsap.set(toastEl, { clearProps: "all" }); } });
  }
  toastEl.querySelector(".bz-toast__close").addEventListener("click", hideToast);
  undoBtn.addEventListener("click", () => {
    undoFn?.();
    undoFn = null;
    hideToast();
  });
  toastEl.addEventListener("mouseenter", () => clearTimeout(toastTimer));
  toastEl.addEventListener("mouseleave", () => (toastTimer = setTimeout(hideToast, 3000)));

  function nudge(els, focusEl) {
    focusEl.focus();
    if (!reduce()) gsap.fromTo(els, { x: 0 }, { keyframes: { x: [-5, 5, -3, 3, 0] }, duration: 0.35, ease: "none", clearProps: "transform" });
  }
}

/* "Can start": the next 14 days from the prototype's today (Fri 20 Nov 2026),
   written like the design ("Thu 19 Nov") */
function fillDays(select) {
  select.add(new Option("", "", true, true));
  const d = new Date(2026, 10, 20);
  const pad = (n) => String(n).padStart(2, "0");
  for (let i = 0; i < 14; i++, d.setDate(d.getDate() + 1)) {
    const label = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
    select.add(new Option(label, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`));
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function esc(s = "") {
  return escapeHtml(String(s));
}
