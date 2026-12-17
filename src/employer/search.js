/**
 * E1 SEARCH TALENT (employer/search.html)
 *   E1-01 search professionals       default
 *   E1-02 no results                 any filters nobody matches
 *   E1-03 search graduates           ?for=graduates
 *   E1-04 signed out                 ?as=guest (names hidden, "Sign in to view")
 *   E1-05 save this search (modal)   "Save search", or ?ask=save
 * Filters live in the URL (?prof=accountant,auditor&level=mid…) so a saved
 * search, a chip or the preview picker opens the same results.
 */
import { loadAccount, saveAccount } from "./account.js";
import { PROS, GRADS, PRO_FILTERS, GRAD_FILTERS, DEFAULTS, SEARCH_FRAMES } from "./talent.js";
import { addPicker, esc, toast } from "./shell.js";
import { VERIFY_FRAMES, isVerifyPreview, verifyPickerKey } from "./company.js";

const PER_PAGE = 20;
const stem = (w) => w.toLowerCase().replace(/[^a-z]/g, "").slice(0, 6);
const words = (s) => s.split(/\s+/).map(stem).filter((w) => w.length > 2);

export function initSearch({ picker = true } = {}) {
  const params = new URLSearchParams(location.search);
  const grads = params.get("for") === "graduates";
  const guest = params.get("as") === "guest" || loadAccount().signedIn === false;
  const GROUPS = grads ? GRAD_FILTERS : PRO_FILTERS;
  /* signed out sees the first five filter groups (E1-04) */
  const groups = guest ? GROUPS.slice(0, 5) : GROUPS;
  const people = grads ? GRADS : PROS;
  const first = groups[0];

  const form = document.querySelector("[data-search-form]");
  const groupsEl = document.querySelector("[data-filter-groups]");
  const cardsEl = document.querySelector("[data-cards]");
  const chipsEl = document.querySelector("[data-chips]");
  const countEl = document.querySelector("[data-count]");
  const emptyEl = document.querySelector("[data-empty]");
  const pagesEl = document.querySelector("[data-pages]");
  const saveBtn = document.querySelector("[data-save-search]");
  const sortEl = document.querySelector("[data-sort]");
  const verified = document.querySelector("[data-verified]");

  /* ---------- state from the URL (or the mode's defaults) ---------- */
  const hasFilters = GROUPS.some((g) => params.has(g.key)) || params.has("q") || params.has("where");
  const base = hasFilters ? {} : DEFAULTS[grads ? "grads" : "pros"];
  /* unknown values in a hand-edited URL are dropped */
  const sel = Object.fromEntries(GROUPS.map((g) => [g.key, new Set((params.get(g.key)?.split(",") || base[g.key] || []).filter((v) => g.options.some((o) => o.v === v)))]));
  let q = params.get("q") ?? base.q ?? (hasFilters ? DEFAULTS[grads ? "grads" : "pros"].q : "");
  let where = params.get("where") ?? base.where ?? "Lagos";
  let text = ""; /* free text that isn't a profession or course */
  let placeText = ""; /* a place that isn't one of the Location options */

  const cityOpt = (w) => GROUPS.find((g) => g.key === "city").options.find((o) => o.v.toLowerCase() === w.trim().toLowerCase());
  const roleOpts = () => GROUPS.filter((g) => ["prof", "course"].includes(g.key)).flatMap((g) => g.options.map((o) => ({ g, o })));
  function readBar(fromForm) {
    const qWords = words(q);
    const role = roleOpts().find(({ o }) => words(o.label).some((w) => qWords.includes(w)));
    text = qWords.length && !role ? q : "";
    /* a new search replaces the profession filter: a profession picks it, anything else clears it
       (only on Search: the URL's own filters win on load) */
    if (fromForm && !grads) sel.prof = role && role.g.key === "prof" ? new Set([role.o.v]) : new Set();
    const c = where && cityOpt(where);
    placeText = where && !c ? where : "";
    if (c) sel.city.add(c.v);
    if (fromForm && !where) sel.city.clear();
    if (fromForm && c) sel.city = new Set([c.v]);
  }
  readBar(false);

  form.elements.q.value = q;
  form.elements.where.value = where;
  if (grads) {
    document.querySelector("[data-band-title]").textContent = "Find verified graduates";
    document.querySelector("[data-band-sub]").textContent = "Degrees and NYSC certificates are checked for every graduate.";
    document.title = "Search graduates · Hilora";
  }
  if (guest) {
    document.querySelector("[data-app]").classList.add("is-guest");
    document.querySelector(".em-side")?.remove();
    document.querySelectorAll("[data-member-only]").forEach((el) => el.remove());
    document.querySelectorAll("[data-guest-only]").forEach((el) => (el.hidden = false));
  }

  /* ---------- filters panel ---------- */
  /* phones start with every group folded so the results aren’t pushed far down */
  const open = new Set(matchMedia("(max-width: 900px)").matches ? [] : groups.filter((g) => g.open).map((g) => g.key));
  function drawGroups() {
    groupsEl.innerHTML = groups
      .map((g) => {
        const isOpen = open.has(g.key);
        const id = `em-g-${g.key}`;
        return `<div class="em-group${isOpen ? " is-open" : ""}">
          <h3><button type="button" class="em-group__head" aria-expanded="${isOpen}" aria-controls="${id}" data-group="${g.key}">${esc(g.label)}<img src="/assets/employer/s/${isOpen ? "down" : "right"}.svg" width="18" height="18" alt="" /></button></h3>
          <ul class="em-group__opts" id="${id}" role="list"${isOpen ? "" : " hidden"}>${g.options
            .map((o) => `<li><label class="em-check"><input type="checkbox" data-key="${g.key}" value="${esc(o.v)}"${sel[g.key].has(o.v) ? " checked" : ""} /><span class="em-check__box" aria-hidden="true"></span><span class="em-check__label">${esc(o.label)}</span><span class="em-check__n"><span class="sr-only">, </span>${o.n}<span class="sr-only"> profiles</span></span></label></li>`)
            .join("")}</ul>
        </div>`;
      })
      .join("");
  }
  groupsEl.addEventListener("click", (e) => {
    const head = e.target.closest("[data-group]");
    if (!head) return;
    const k = head.dataset.group;
    open.has(k) ? open.delete(k) : open.add(k);
    drawGroups();
    groupsEl.querySelector(`[data-group="${k}"]`).focus();
  });
  groupsEl.addEventListener("change", (e) => {
    const box = e.target.closest("[data-key]");
    if (!box) return;
    const set = sel[box.dataset.key];
    box.checked ? set.add(box.value) : set.delete(box.value);
    if (box.dataset.key === "city") syncWhere();
    update();
  });
  function syncWhere() {
    const list = [...sel.city];
    where = list.length === 1 ? list[0] : list.length ? where : "";
    if (!list.length) placeText = "";
    form.elements.where.value = where;
  }

  /* ---------- matching ---------- */
  function matches(p) {
    for (const g of GROUPS) {
      const s = sel[g.key];
      if (!s.size) continue;
      const v = p[g.key];
      if (Array.isArray(v) ? !v.some((x) => s.has(x)) : !s.has(v)) return false;
    }
    if (text) {
      const hay = words(`${p.title} ${p.blurb}`);
      if (!words(text).every((w) => hay.includes(w))) return false;
    }
    if (placeText && !p.place.toLowerCase().includes(placeText.toLowerCase())) return false;
    return true;
  }
  function sorted(list) {
    const by = sortEl.value;
    const out = [...list];
    if (by === "experience") out.sort((a, b) => (b.years ?? 2026 - b.year) - (a.years ?? 2026 - a.year));
    else if (by === "name") out.sort((a, b) => a.name.localeCompare(b.name));
    else out.sort((a, b) => (b.boosted ? 1 : 0) - (a.boosted ? 1 : 0));
    /* people already placed through Hilora sit at the end, greyed */
    return out.sort((a, b) => (a.placed ? 1 : 0) - (b.placed ? 1 : 0));
  }

  /* ---------- results ---------- */
  function countLine(n) {
    if (grads) return `${n} verified graduate${n === 1 ? "" : "s"}${n && sel.city.size === 1 ? ` in ${[...sel.city][0]}` : ""}`;
    const profs = [...sel.prof];
    const noun = profs.length === 1 ? first.options.find((o) => o.v === profs[0]).label.toLowerCase() : "professional";
    const plural = n === 1 ? noun : noun.endsWith("analyst") || noun.endsWith("adviser") ? `${noun}s` : `${noun}s`;
    return `${n} verified ${plural}${n && sel.city.size === 1 ? ` in ${[...sel.city][0]}` : ""}`;
  }
  function chip(label, key, v) {
    return `<li><button type="button" class="em-chip" data-chip-key="${key}" data-chip-v="${esc(v)}">${esc(label)}<img src="/assets/employer/s/close.svg" width="14" height="14" alt="" /><span class="sr-only">, remove filter</span></button></li>`;
  }
  function drawChips() {
    const list = [];
    const order = [...GROUPS.filter((g) => g.key !== "city"), GROUPS.find((g) => g.key === "city")];
    for (const g of order) for (const o of g.options) if (sel[g.key].has(o.v)) list.push(chip(o.chip, g.key, o.v));
    if (text) list.unshift(chip(`“${text}”`, "text", text));
    if (placeText) list.push(chip(placeText, "place", placeText));
    chipsEl.innerHTML = list.length ? `<ul role="list" aria-label="Active filters">${list.join("")}</ul><button type="button" class="em-link" data-clear>Clear all</button>` : "";
    chipsEl.hidden = !list.length;
  }
  chipsEl.addEventListener("click", (e) => {
    const c = e.target.closest("[data-chip-key]");
    if (!c) return;
    const { chipKey: k, chipV: v } = c.dataset;
    if (k === "text") { text = ""; q = ""; form.elements.q.value = ""; }
    else if (k === "place") { placeText = ""; where = ""; form.elements.where.value = ""; }
    else {
      sel[k].delete(v);
      if (k === "city") syncWhere();
      if (k === "prof" && !sel.prof.size) { q = ""; form.elements.q.value = ""; }
    }
    drawGroups();
    update();
    (chipsEl.querySelector("[data-chip-key]") || countEl).focus?.();
  });

  function card(p) {
    const tag = (cls, icon, label) => `<span class="em-tag em-tag--${cls}"><img src="/assets/employer/s/${icon}.svg" width="12" height="12" alt="" />${label}</span>`;
    const name = guest ? "Name shown after you sign in" : p.name;
    const photo = !guest && p.photo ? `<img class="em-card__photo" src="${p.photo}" width="90" height="90" alt="" />` : `<span class="em-card__photo em-card__photo--none" aria-hidden="true"><img src="/assets/employer/s/person.svg" width="36" height="36" alt="" /></span>`;
    const first = grads ? `Class of ${p.year}` : `${p.years} years (Experience)`;
    const actions = p.placed
      ? `<span class="em-pill">Placed through Hilora</span>`
      : guest
        ? `<a class="em-card__btn" href="/employer/sign-in.html">Sign in to view<span class="sr-only"> this profile</span></a>`
        : `<a class="em-card__btn" href="/employer/profile.html?id=${encodeURIComponent(p.id)}">View Profile<span class="sr-only">: ${esc(p.name)}</span></a>
           <button type="button" class="em-card__btn" data-needs-verify="shortlist" data-person="${esc(p.name.split(" ")[0])}" data-shortlist="${esc(p.id)}"><img src="/assets/employer/s/add.svg" width="18" height="18" alt="" />Shortlist<span class="sr-only"> ${esc(p.name)}</span></button>`;
    return `<li class="em-card${p.placed ? " is-placed" : ""}">
      ${photo}
      <div class="em-card__info">
        ${p.boosted && !guest ? `<span class="em-boost"><img src="/assets/employer/s/bolt.svg" width="14" height="14" alt="" />Boosted</span>` : ""}
        <div class="em-card__top">
          <h3 class="em-card__name">${esc(name)}</h3>
          ${tag("ok", "verified", "Verified")}
          ${p.demand ? tag("hot", "hot", "In Demand") : ""}
        </div>
        <p class="em-card__role">${esc(p.title)}</p>
        <p class="em-card__meta"><span><img src="/assets/employer/s/briefcase.svg" width="20" height="20" alt="" />${first}</span><span><img src="/assets/employer/s/location.svg" width="20" height="20" alt="" />${esc(p.place)}</span></p>
        <p class="em-card__blurb">${esc(p.blurb)}</p>
      </div>
      <div class="em-card__actions">${actions}</div>
    </li>`;
  }
  const PEEK = `<li class="em-peek">
    <div class="em-peek__copy">
      <h3>Sign in to open a profile</h3>
      <p>Create a free employer account to see names, photos and full profiles.</p>
      <div class="em-peek__actions"><a class="em-btn" href="/employer/join.html">Create employer account</a><a class="em-link" href="/employer/sign-in.html">Sign in</a></div>
    </div>
    <div class="em-peek__art" aria-hidden="true">
      ${[1, 2, 3].map((i) => `<span class="em-peek__card em-peek__card--${i}"><span class="em-peek__tile">${i === 1 ? `<img src="/assets/employer/s/tobi.jpg" alt="" />` : `<img src="/assets/employer/s/person.svg" width="22" height="22" alt="" />`}</span><span class="em-peek__lines"><i></i><i></i><i></i></span></span>`).join("")}
    </div>
  </li>`;

  function pages(total) {
    const n = Math.max(1, Math.ceil(total / PER_PAGE));
    const nums = n <= 5 ? [...Array(n)].map((_, i) => i + 1) : [1, 2, 3, "…", n];
    pagesEl.innerHTML = `<button type="button" class="em-page" aria-label="Previous page" disabled>‹</button>${nums
      .map((p) => (p === "…" ? `<span class="em-page em-page--gap" aria-hidden="true">…</span>` : `<button type="button" class="em-page"${p === 1 ? ' aria-current="page"' : " data-parked"} aria-label="Page ${p}">${p}</button>`))
      .join("")}<button type="button" class="em-page" aria-label="Next page"${n > 1 ? " data-parked" : " disabled"}>›</button>`;
    pagesEl.hidden = !total;
  }

  function update(push = true) {
    /* signed out: people already placed aren't shown (E1-04) */
    const list = sorted(people.filter((p) => matches(p) && !(guest && p.placed)));
    const checked = first.options.filter((o) => sel[first.key].has(o.v));
    const total = !list.length ? 0 : checked.length ? checked.reduce((s, o) => s + o.n, 0) : list.length;
    countEl.textContent = countLine(total);
    const html = list.map(card);
    if (guest && html.length) html.splice(1, 0, PEEK);
    cardsEl.innerHTML = html.join("");
    cardsEl.hidden = !list.length;
    emptyEl.hidden = !!list.length;
    saveBtn.hidden = !list.length;
    drawChips();
    pages(total);
    if (push) writeUrl();
  }
  function writeUrl() {
    const url = new URL(location.href);
    for (const g of GROUPS) url.searchParams.delete(g.key);
    ["q", "where"].forEach((k) => url.searchParams.delete(k));
    if (q) url.searchParams.set("q", q);
    if (where) url.searchParams.set("where", where);
    for (const g of GROUPS) if (sel[g.key].size) url.searchParams.set(g.key, [...sel[g.key]].join(","));
    url.searchParams.delete("ask");
    history.replaceState(null, "", url);
  }

  function clearAll() {
    for (const g of GROUPS) sel[g.key].clear();
    text = placeText = q = where = "";
    form.elements.q.value = form.elements.where.value = "";
    drawGroups();
    update();
    countEl.focus?.();
  }
  document.addEventListener("click", (e) => e.target.closest("[data-clear]") && clearAll());

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    q = form.elements.q.value.trim();
    where = form.elements.where.value.trim();
    readBar(true);
    drawGroups();
    update();
  });
  sortEl.addEventListener("change", () => update(false));
  verified.addEventListener("click", () => {
    /* everyone on Hilora is verified, so switching it off changes nothing yet */
    verified.setAttribute("aria-checked", String(verified.getAttribute("aria-checked") !== "true"));
  });

  /* ---------- E1-05 save this search ---------- */
  const dlg = document.querySelector("[data-save-dialog]");
  const sForm = document.querySelector("[data-save-form]");
  const nameErr = document.getElementById("em-save-name-err");
  const alertErr = document.getElementById("em-save-alerts-err");
  function openSave() {
    if (guest) return location.assign("/employer/sign-in.html");
    sForm.reset();
    [nameErr, alertErr].forEach((n) => (n.hidden = true));
    sForm.querySelector(".bz-input").classList.remove("is-invalid", "is-filled");
    dlg.showModal();
    sForm.elements.name.focus();
  }
  saveBtn.addEventListener("click", openSave);
  dlg.querySelectorAll("[data-save-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  dlg.addEventListener("close", () => saveBtn.focus());
  sForm.elements.name.addEventListener("input", (e) => e.target.closest(".bz-input").classList.toggle("is-filled", !!e.target.value));
  sForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = sForm.elements.name.value.trim();
    const alerts = sForm.elements.alerts.value;
    nameErr.textContent = name ? "" : "Name this search so you can find it again";
    nameErr.hidden = !!name;
    sForm.querySelector(".bz-input").classList.toggle("is-invalid", !name);
    sForm.elements.name.setAttribute("aria-invalid", String(!name));
    alertErr.textContent = alerts ? "" : "Choose how often we email you";
    alertErr.hidden = !!alerts;
    if (!name) return sForm.elements.name.focus();
    if (!alerts) return sForm.querySelector("[name=alerts]").focus();
    const summary = [...chipsEl.querySelectorAll("[data-chip-key]")].map((c) => c.firstChild.textContent).join(" · ");
    const saved = loadAccount().saved || [];
    saveAccount({ saved: [{ id: `u${Date.now()}`, name, alerts, fresh: 0, summary, url: location.pathname + location.search }, ...saved] });
    dlg.close();
    toast(`Saved. Find “${name}” in <a href="/employer/saved-searches.html">Saved searches</a>.`);
  });

  drawGroups();
  update(false);
  if (params.get("ask") === "save") openSave();
  if (picker && (import.meta.env?.DEV || params.has("preview")) && isVerifyPreview()) addPicker(VERIFY_FRAMES, verifyPickerKey());
  else if (picker && (import.meta.env?.DEV || params.has("preview"))) addPicker(SEARCH_FRAMES, grads ? "e1-03" : guest ? "e1-04" : params.get("ask") === "save" ? "e1-05" : !cardsEl.children.length ? "e1-02" : "e1-01");
}
