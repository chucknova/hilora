/**
 * E4 SHORTLISTS AND HIRING PROJECTS (Figma 851:7654)
 *
 *   E4-01   shortlists                /employer/shortlists.html
 *   E4-01a  one shortlist, by stage   /employer/shortlist.html?id=finance-director
 *   E4-01b  actions menu by stage     "Actions" on a row (…&menu=<person id> opens one)
 *   E4-02   save to a shortlist       Shortlist on a search card or profile, once the
 *                                     company is verified (E3); /employer/profile.html?id=amaka&ask=shortlist
 *   E4-05   candidate panel           a name in the pipeline (…&person=<id>)
 *   E4-06   use a contact unlock      Actions › Request contact, or Stage › Contact requested (…&ask=unlock)
 *   E4-07   mark as hired             Actions › Mark as hired, or Stage › Offer or hired (…&ask=hire)
 *
 * The shortlists and each person's stage live in the account ("shortlists",
 * "unlocks", "released": see account.js); Okafor Logistics' sample is
 * SHORTLISTS in talent.js. Preview links carry &sample, which puts the sample
 * back first so each frame opens as drawn.
 * Message and Schedule interview open the conversation in Messages (E5,
 * messages.js); with no unlocks left, E4-06 opens E6-05 (openOutOfUnlocks).
 */
import { loadAccount, saveAccount } from "./account.js";
import { SHORTLISTS, personOf, roleOf } from "./talent.js";
import { addPicker, esc, toast } from "./shell.js";
import { openOutOfUnlocks, unlocksLeft as planUnlocksLeft } from "./billing.js";
import { interviews, range, FORMATS } from "./messages.js"; /* E5: interview times for the panel (used only inside functions, so the import cycle is safe) */
import { scoutTag, referralLink, scoutHireNote, recordScoutHire, MANDATE_FRAMES } from "./mandates.js"; /* E11 */

export const SHORTLIST_FRAMES = [
  ["e4-01", "E4-01 Shortlists", "/employer/shortlists.html?sample"],
  ["e4-01a", "E4-01a Shortlist · Finance Director", "/employer/shortlist.html?id=finance-director&sample"],
  ["e4-01b", "E4-01b Actions menu", "/employer/shortlist.html?id=finance-director&menu=segun&sample"],
  ["e4-02", "E4-02 Save to a shortlist", "/employer/profile.html?plan=sample&id=amaka&ask=shortlist&company=verified&sample"],
  ["e4-05", "E4-05 Candidate panel", "/employer/shortlist.html?id=finance-director&person=bola&sample"],
  ["e4-06", "E4-06 Use a contact unlock", "/employer/shortlist.html?id=finance-director&person=ngozi&ask=unlock&sample"],
  ["e4-07", "E4-07 Mark as hired", "/employer/shortlist.html?id=finance-director&person=bola&ask=hire&sample"],
];

const STAGES = [
  ["shortlisted", "Shortlisted"],
  ["requested", "Contact requested"],
  ["conversation", "In conversation"],
  ["interviewing", "Interviewing"],
  ["hired", "Offer or hired"],
];
const LABEL = { ...Object.fromEntries(STAGES), notfit: "Not a fit" };
const TODAY = "2026-12-16"; /* Wed 16 Dec 2026 */
const UNLOCKS = 37;
const params = new URLSearchParams(location.search);
const showPicker = () => import.meta.env?.DEV || params.has("preview");

/* ---------- state ---------- */
export const shortlists = () => structuredClone(loadAccount().shortlists || SHORTLISTS);
const saveLists = (lists) => saveAccount({ shortlists: lists });
const unlocksLeft = () => loadAccount().unlocks ?? UNLOCKS;

/* preview links: put the drawn sample back, then drop the flag from the URL */
export function applySample() {
  if (!params.has("sample")) return;
  saveAccount({ shortlists: undefined, unlocks: undefined });
  params.delete("sample");
  history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
}

/* ---------- small helpers ---------- */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function fmt(iso, weekday = false) {
  const d = new Date(`${iso}T12:00:00`);
  return `${weekday ? `${DAYS[d.getDay()]} ` : ""}${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== 2026 ? ` ${d.getFullYear()}` : ""}`;
}
const overdue = (e) => e.stage !== "notfit" && e.reminder && e.reminder < TODAY;
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const firstName = (p) => p.name.split(" ")[0];
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* a toast shows above whatever dialog is open (dialogs sit in the top layer) */
function say(html) {
  const el = document.querySelector("[data-toast]");
  if (!el) return;
  const open = [...document.querySelectorAll("dialog[open]")].pop();
  (open || document.body).append(el);
  toast(html);
}

/* ======================================================================
   E4-02 SAVE TO A SHORTLIST (search cards, profile panel)
   ====================================================================== */
export function initSaveToShortlist() {
  const dlg = document.querySelector("[data-ss]");
  if (!dlg) return;
  const form = dlg.querySelector("[data-ss-form]");
  const listEl = dlg.querySelector("[data-ss-lists]");
  const newBtn = dlg.querySelector("[data-ss-new]");
  const newBox = dlg.querySelector("[data-ss-newbox]");
  const newInput = newBox.querySelector("input");
  const newErr = dlg.querySelector("#em-ss-new-err");
  let person = null;
  let back = null;
  let added = []; /* shortlists made in this sitting */

  function row(l, checked, on) {
    return `<label class="em-ss__row">
        <input type="checkbox" name="list" value="${esc(l.id)}"${checked ? " checked" : ""} />
        <span class="em-ss__box" aria-hidden="true"></span>
        <span class="em-ss__name">${esc(l.name)}</span>
        ${on ? `<span class="em-ss__on">Shortlisted</span>` : ""}
      </label>`;
  }
  /* keep = the ticks as they are now (redrawing after a new shortlist) */
  function draw(keep = null) {
    const lists = shortlists();
    listEl.innerHTML =
      lists.map((l) => {
        const on = l.people.some((e) => e.id === person.id && e.stage !== "notfit");
        return row(l, keep ? keep.has(l.id) : on, on);
      }).join("") + added.map((l) => row(l, keep ? keep.has(l.id) || l === added.at(-1) : true, false)).join("");
  }

  function open(id, from) {
    person = personOf(id);
    if (!person) return;
    back = from;
    added = [];
    dlg.querySelector("[data-ss-title]").textContent = `Save ${person.name}`;
    dlg.querySelector("[data-ss-note]").textContent = `One contact request covers every shortlist ${person.pron || firstName(person)} ${person.pron === "they" ? "are" : "is"} on.`;
    hideNew();
    draw();
    dlg.showModal();
    listEl.querySelector("input")?.focus();
  }
  function close() {
    dlg.close();
  }
  dlg.addEventListener("close", () => back?.isConnected && back.focus());
  dlg.querySelectorAll("[data-ss-close]").forEach((b) => b.addEventListener("click", close));
  dlg.addEventListener("click", (e) => e.target === dlg && close());

  /* + New shortlist: a name field in place, then a ticked row */
  function hideNew() {
    newBox.hidden = true;
    newBtn.hidden = false;
    newInput.value = "";
    newErr.hidden = true;
    newBox.querySelector(".bz-input").classList.remove("is-invalid");
  }
  newBtn.addEventListener("click", () => {
    newBtn.hidden = true;
    newBox.hidden = false;
    newInput.focus();
  });
  function addNew() {
    const name = newInput.value.trim();
    const taken = [...shortlists(), ...added].some((l) => l.name.toLowerCase() === name.toLowerCase());
    const msg = !name ? "Enter a name for the shortlist" : taken ? `You already have a shortlist called “${name}”` : "";
    newErr.textContent = msg;
    newErr.hidden = !msg;
    newBox.querySelector(".bz-input").classList.toggle("is-invalid", !!msg);
    newInput.setAttribute("aria-invalid", String(!!msg));
    if (msg) return newInput.focus();
    added.push({ id: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "list"}-${Date.now().toString(36)}`, name, people: [] });
    draw(new Set([...listEl.querySelectorAll("input:checked")].map((i) => i.value)));
    hideNew();
    listEl.querySelector("label:last-child input").focus();
  }
  newBox.querySelector("[data-ss-add]").addEventListener("click", addNew);
  newInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addNew();
    } else if (e.key === "Escape") {
      e.preventDefault();
      hideNew();
      newBtn.focus();
    }
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ticked = new Set([...form.querySelectorAll('input[name="list"]:checked')].map((i) => i.value));
    const lists = [...shortlists(), ...added];
    const now = [];
    for (const l of lists) {
      const at = l.people.findIndex((x) => x.id === person.id);
      if (ticked.has(l.id)) {
        if (at < 0) l.people.unshift({ id: person.id, stage: "shortlisted", added: TODAY });
        else if (l.people[at].stage === "notfit") l.people[at].stage = "shortlisted";
        now.push(l);
      } else if (at >= 0) l.people.splice(at, 1);
    }
    /* empty new shortlists that nobody ticked aren't kept */
    saveLists(lists.filter((l) => !added.includes(l) || ticked.has(l.id)));
    close();
    const link = (l) => `<a href="/employer/shortlist.html?id=${encodeURIComponent(l.id)}">${esc(l.name)}</a>`;
    say(now.length ? `Saved ${esc(firstName(person))} to ${now.length > 1 ? `${now.slice(0, -1).map(link).join(", ")} and ${link(now.at(-1))}` : link(now[0])}.` : `${esc(firstName(person))} isn’t on any shortlist now.`);
  });

  /* Shortlist buttons: the verify check (company.js) runs first and stops the
     click until the company is verified */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-shortlist]");
    if (!btn) return;
    e.preventDefault();
    open(btn.dataset.shortlist, btn);
  });

  if (params.get("ask") === "shortlist") {
    const id = params.get("id") || "amaka";
    open(id, document.querySelector(`[data-shortlist="${CSS.escape(id)}"]`));
  }
}

/* ======================================================================
   E4-01 SHORTLISTS
   ====================================================================== */
export function initShortlists() {
  const listEl = document.querySelector("[data-lists]");
  const lists = shortlists();
  listEl.innerHTML = lists
    .map((l) => {
      const people = l.people.filter((e) => e.stage !== "notfit");
      const n = people.length;
      const moving = people.some((e) => e.stage !== "shortlisted");
      const faces = Math.min(n, 4);
      const more = n - faces;
      return `<li class="em-sl__row">
        <div class="em-sl__copy">
          <h2 class="em-sl__name"><a href="/employer/shortlist.html?id=${encodeURIComponent(l.id)}">${esc(l.name)}</a></h2>
          <p class="em-sl__count">${n} ${n === 1 ? "candidate" : "candidates"}${moving || !n ? "" : " shortlisted"}</p>
        </div>
        <span class="em-sl__faces" aria-hidden="true">${'<span class="em-sl__face"><img src="/assets/employer/sl/person.svg" width="17" height="17" alt="" /></span>'.repeat(faces)}${more > 0 ? `<span class="em-sl__face em-sl__face--more">+${more}</span>` : ""}</span>
        <img class="em-sl__chev" src="/assets/employer/sl/right.svg" width="22" height="22" alt="" />
      </li>`;
    })
    .join("");
  document.querySelector("[data-lists-empty]").hidden = lists.length > 0;

  /* New shortlist (undesigned): a name, then the new, empty shortlist */
  const dlg = document.querySelector("[data-new-list]");
  const form = dlg.querySelector("form");
  const input = form.elements.name;
  const err = form.querySelector("#em-nl-err");
  const opener = document.querySelector("[data-new-list-open]");
  opener.addEventListener("click", () => {
    form.reset();
    err.hidden = true;
    form.querySelector(".bz-input").classList.remove("is-invalid");
    dlg.showModal();
    input.focus();
  });
  if (params.has("new")) opener.click(); /* E10-02 "New shortlist" links here with ?new */
  dlg.querySelectorAll("[data-new-list-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  dlg.addEventListener("close", () => opener.focus());
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = input.value.trim();
    const taken = lists.some((l) => l.name.toLowerCase() === name.toLowerCase());
    const msg = !name ? "Enter a name for the shortlist" : taken ? `You already have a shortlist called “${name}”` : "";
    err.textContent = msg;
    err.hidden = !msg;
    form.querySelector(".bz-input").classList.toggle("is-invalid", !!msg);
    input.setAttribute("aria-invalid", String(!!msg));
    if (msg) return input.focus();
    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "list"}-${Date.now().toString(36)}`;
    saveLists([...lists, { id, name, people: [] }]);
    location.assign(`/employer/shortlist.html?id=${encodeURIComponent(id)}`);
  });

  if (showPicker()) addPicker(SHORTLIST_FRAMES, "e4-01");
}

/* ======================================================================
   E4-01a ONE SHORTLIST: the pipeline, E4-01b menus, E4-05/06/07
   ====================================================================== */
const MENU = {
  shortlisted: [["request", "Request contact"], "-", ["move", "Move to another stage"], ["notfit", "Not a fit"]],
  requested: [["reminder", "Set a reminder"], "-", ["notfit", "Not a fit"]],
  conversation: [["message", "Message"], ["schedule", "Schedule interview"], ["reminder", "Set a reminder"], "-", ["move", "Move to another stage"], ["notfit", "Not a fit"]],
  interviewing: [["message", "Message"], ["hire", "Mark as hired"], ["reminder", "Set a reminder"], "-", ["move", "Move to another stage"], ["notfit", "Not a fit"]],
  hired: [["message", "Message"], "-", ["move", "Move to another stage"]],
  notfit: [["move", "Move to another stage"]],
};
const PARKED = new Set(); /* E5 wired: Message and Schedule interview open messages.html */
const threadUrl = (id, ask = "") => `/employer/messages.html?with=${encodeURIComponent(id)}${ask ? `&ask=${ask}` : ""}`;

export function initShortlist() {
  let lists = shortlists();
  const list = lists.find((l) => l.id === params.get("id")) || lists[0];
  if (!list) return location.replace("/employer/shortlists.html");
  let view = "all"; /* "all", a stage, or "notfit" */
  const entry = (id) => list.people.find((e) => e.id === id);
  const save = () => {
    lists = lists.map((l) => (l.id === list.id ? list : l));
    saveLists(lists);
  };

  const els = {
    title: document.querySelector("[data-list-title]"),
    flag: document.querySelector("[data-list-flag]"),
    count: document.querySelector("[data-list-count]"),
    notfit: document.querySelector("[data-notfit]"),
    tabs: document.querySelector("[data-tabs]"),
    rows: document.querySelector("[data-rows]"),
    empty: document.querySelector("[data-rows-empty]"),
    heading: document.querySelector("[data-rows-heading]"),
  };
  document.title = `${list.name} · Hilora`;

  /* the status chip stands alone (no line under it). An overdue reminder only adds a
     small red dot, so the header's "N reminders overdue" can still be traced to rows;
     dates live in the candidate panel and the reminder dialog. */
  function sub(e) {
    if (!overdue(e)) return "";
    const t = `Reminder overdue since ${fmt(e.reminder)}`;
    return `<span class="em-pp__due" title="${t}"><span class="sr-only">${t}</span></span>`;
  }

  function menu(e, p) {
    return MENU[e.stage]
      .filter((it) => !(p.referred && it[0] === "request")) /* E11: a scout's referral came with contact details */
      .map((it) =>
        it === "-"
          ? `<span class="em-menu__rule" role="separator"></span>`
          : `<button type="button" role="menuitem" tabindex="-1" class="em-menu__item${it[0] === "notfit" ? " em-menu__item--danger" : ""}" data-act="${it[0]}"${PARKED.has(it[0]) ? " data-parked" : ""}>${it[1]}${it[0] === "message" ? `<span class="sr-only"> ${esc(firstName(p))}</span>` : ""}</button>`,
      )
      .join("");
  }

  function draw() {
    const live = list.people.filter((e) => e.stage !== "notfit");
    const nf = list.people.length - live.length;
    const late = live.filter(overdue).length;
    els.title.textContent = list.name;
    els.flag.hidden = !late;
    els.flag.querySelector("span").textContent = `${late} ${late === 1 ? "reminder" : "reminders"} overdue`;
    els.count.textContent = `${live.length} ${live.length === 1 ? "person" : "people"}`;
    els.notfit.hidden = !nf && view !== "notfit";
    els.notfit.textContent = `Not a fit (${nf})`;
    els.notfit.setAttribute("aria-pressed", String(view === "notfit"));

    const tab = (key, label, n) =>
      `<li><button type="button" class="em-tab" aria-pressed="${view === key}" data-view="${key}">${label}<span class="em-tab__n">${n}<span class="sr-only"> ${n === 1 ? "person" : "people"}</span></span></button></li>`;
    els.tabs.innerHTML = tab("all", "All", live.length) + STAGES.map(([k, label]) => tab(k, label, live.filter((e) => e.stage === k).length)).join("");

    const shown = view === "all" ? live : list.people.filter((e) => e.stage === view);
    els.heading.textContent = view === "all" ? "Everyone on this shortlist" : LABEL[view];
    els.rows.innerHTML = shown
      .map((e) => {
        const p = personOf(e.id);
        if (!p) return "";
        return `<li class="em-pp__row" data-row="${esc(e.id)}">
          <div class="em-pp__who">
            <span class="em-pp__av" aria-hidden="true">${esc(initials(p.name))}</span>
            <div class="em-pp__copy">
              <h3 class="em-pp__name"><button type="button" class="em-pp__open" data-open="${esc(e.id)}">${esc(p.name)}</button>${scoutTag(p)}</h3>
              <p class="em-pp__role">${esc(roleOf(p))}</p>
            </div>
          </div>
          <div class="em-pp__status">
            <span class="em-st em-st--${e.stage}">${LABEL[e.stage]}</span>
            ${sub(e)}
          </div>
          <div class="em-pp__act">
            <button type="button" class="em-pp__btn" aria-haspopup="menu" aria-expanded="false" aria-controls="em-menu-${esc(e.id)}" data-menu-btn>Actions<span class="sr-only"> for ${esc(p.name)}</span><img src="/assets/employer/sl/down.svg" width="20" height="20" alt="" /></button>
            <div class="em-menu" role="menu" id="em-menu-${esc(e.id)}" aria-label="Actions for ${esc(p.name)}" hidden>${menu(e, p)}</div>
          </div>
        </li>`;
      })
      .join("");
    els.empty.hidden = shown.length > 0;
    els.empty.querySelector("[data-empty-text]").textContent = !list.people.length
      ? "No one on this shortlist yet. Find people in search and choose Shortlist."
      : view === "notfit"
        ? "No one is marked as not a fit."
        : `No one is at ${LABEL[view] || "this stage"} right now.`;
  }

  function setStage(id, stage, extra = {}) {
    const e = entry(id);
    if (!e) return;
    Object.assign(e, { stage }, extra);
    if (stage === "notfit" || stage === "hired") delete e.reminder;
    save();
    draw();
  }

  /* ---------- tabs and Not a fit ---------- */
  els.tabs.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-view]");
    if (!b) return;
    view = b.dataset.view;
    draw();
    els.tabs.querySelector(`[data-view="${view}"]`).focus();
  });
  els.notfit.addEventListener("click", () => {
    view = view === "notfit" ? "all" : "notfit";
    draw();
    els.notfit.focus();
  });

  /* ---------- E4-01b actions menu ---------- */
  let openMenu = null;
  function closeMenu(focus = false) {
    if (!openMenu) return;
    const { btn, el } = openMenu;
    el.hidden = true;
    el.classList.remove("is-up");
    btn.setAttribute("aria-expanded", "false");
    openMenu = null;
    if (focus) btn.focus();
  }
  function showMenu(btn, focusFirst = true) {
    closeMenu();
    const el = document.getElementById(btn.getAttribute("aria-controls"));
    el.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    /* open upwards when there isn't room below */
    if (el.getBoundingClientRect().bottom > innerHeight - 8 && btn.getBoundingClientRect().top > el.offsetHeight + 16) el.classList.add("is-up");
    openMenu = { btn, el };
    if (focusFirst) el.querySelector("[role=menuitem]")?.focus();
  }
  els.rows.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-menu-btn]");
    if (btn) return btn.getAttribute("aria-expanded") === "true" ? closeMenu(true) : showMenu(btn, ev.detail === 0);
    const item = ev.target.closest("[data-act]");
    if (item) {
      const id = item.closest("[data-row]").dataset.row;
      const act = item.dataset.act;
      if (act === "message" || act === "schedule") return (location.href = threadUrl(id, act === "schedule" ? "interview" : "")); /* E5 */
      const from = openMenu?.btn;
      closeMenu();
      return act === "notfit" ? notFit(id) : act === "move" ? panel.open(id, from, true) : act === "request" ? unlock.open(id, from) : act === "hire" ? hire.open(id, from) : act === "reminder" ? reminder.open(id, from) : null;
    }
    const opener = ev.target.closest("[data-open]");
    if (opener) panel.open(opener.dataset.open, opener);
  });
  els.rows.addEventListener("keydown", (ev) => {
    if (!openMenu) {
      if (ev.target.matches("[data-menu-btn]") && (ev.key === "ArrowDown" || ev.key === "ArrowUp")) {
        ev.preventDefault();
        showMenu(ev.target);
        if (ev.key === "ArrowUp") [...openMenu.el.querySelectorAll("[role=menuitem]")].pop().focus();
      }
      return;
    }
    const items = [...openMenu.el.querySelectorAll("[role=menuitem]")];
    const i = items.indexOf(document.activeElement);
    const go = (n) => items[(n + items.length) % items.length].focus();
    if (ev.key === "ArrowDown") go(i + 1);
    else if (ev.key === "ArrowUp") go(i - 1);
    else if (ev.key === "Home") go(0);
    else if (ev.key === "End") go(items.length - 1);
    else if (ev.key === "Escape") closeMenu(true);
    else if (ev.key === "Tab") return closeMenu();
    else return;
    ev.preventDefault();
  });
  document.addEventListener("click", (ev) => openMenu && !openMenu.el.contains(ev.target) && !openMenu.btn.contains(ev.target) && closeMenu());

  /* ---------- Not a fit, with undo ---------- */
  let undo = null;
  function notFit(id) {
    const e = entry(id);
    const was = { ...e };
    const at = [...els.rows.children].findIndex((li) => li.dataset.row === id);
    setStage(id, "notfit");
    /* focus moves to the next person's Actions, or the stage tab */
    const next = els.rows.children[Math.min(at, els.rows.children.length - 1)];
    (next?.querySelector("[data-menu-btn]") || els.tabs.querySelector('[aria-pressed="true"]'))?.focus();
    undo = () => {
      Object.assign(entry(id), was);
      save();
      draw();
    };
    say(`${esc(personOf(id).name)} moved to Not a fit. <button type="button" class="em-toast__undo" data-undo>Undo</button>`);
  }
  document.addEventListener("click", (ev) => {
    if (!ev.target.closest("[data-undo]") || !undo) return;
    undo();
    undo = null;
    ev.target.closest("[data-toast]").hidden = true;
  });

  /* ---------- E4-05 candidate panel ---------- */
  const panel = (() => {
    const dlg = document.querySelector("[data-cp]");
    const stageEl = dlg.querySelector("[data-cp-stage]");
    const noteEl = dlg.querySelector("[data-cp-note]");
    const liveEl = dlg.querySelector("[data-cp-live]");
    let id = null;
    let back = null;
    stageEl.innerHTML = [...STAGES, ["notfit", "Not a fit"]].map(([k, l]) => `<option value="${k}">${l}</option>`).join("");

    function fill() {
      const p = personOf(id);
      const e = entry(id);
      const first = firstName(p);
      dlg.querySelector("[data-cp-photo]").innerHTML = p.photo
        ? `<img src="${p.photo}" width="95" height="95" alt="" />`
        : `<span>${esc(initials(p.name))}</span>`;
      dlg.querySelector("#em-cp-name").textContent = p.name;
      dlg.querySelector("[data-cp-role]").textContent = p.title;
      dlg.querySelector("[data-cp-where]").innerHTML = `${esc(p.city)}, Nigeria<span aria-hidden="true">·</span><span class="sr-only">, </span>${p.years ? `${p.years === 1 ? "1 year’s" : `${p.years} years’`} experience` : `Class of ${p.year}`}`;
      drawDates(e);
      stageEl.value = e.stage;
      noteEl.value = e.note || "";
      noteEl.closest(".em-field").classList.toggle("is-filled", !!noteEl.value);
      dlg.querySelector("[data-cp-message]").innerHTML = `Message ${esc(first)}`;
      dlg.querySelector("[data-cp-message]").onclick = () => (location.href = threadUrl(id)); /* E5 */
      const view = dlg.querySelector("[data-cp-view]");
      /* graduates have no E2 profile yet */
      const hasProfile = !!p.years;
      view.href = hasProfile ? `/employer/profile.html?id=${encodeURIComponent(p.id)}` : "#";
      view.toggleAttribute("data-parked", !hasProfile);
      view.innerHTML = `View profile<span class="sr-only"> of ${esc(p.name)}</span>`;
      /* E11: someone a scout referred has no profile; their referral (E11-05a) instead */
      if (referralLink(p)) {
        view.href = referralLink(p);
        view.removeAttribute("data-parked");
        view.innerHTML = `View referral<span class="sr-only"> of ${esc(p.name)}</span>`;
      }
    }
    /* the dates that used to sit under the status chip on the row */
    function drawDates(e) {
      const rows = [];
      if (e.sent && e.stage !== "shortlisted") rows.push(["Contact requested", fmt(e.sent, true)]);
      const iv = interviews()[e.id];
      if (iv?.state === "booked" && iv.date) rows.push(["Interview", `${fmt(iv.date, true)}, ${range(iv.start, iv.length)} · ${FORMATS[iv.format] || "Video call"}`]);
      else if (iv?.state === "proposed") rows.push(["Interview", `Times sent ${fmt(iv.sent, true)}, waiting for a reply`]);
      else if (e.interview) rows.push(["Interview", fmt(e.interview, true)]);
      if (e.starts) rows.push(["Starts", fmt(e.starts, true)]);
      if (e.reminder && e.stage !== "notfit") rows.push(["Reminder", overdue(e) ? `<span class="is-overdue">Overdue since ${fmt(e.reminder, true)}</span>` : fmt(e.reminder, true)]);
      const others = lists.filter((l) => l.id !== list.id && l.people.some((x) => x.id === e.id && x.stage !== "notfit"));
      if (others.length) rows.push(["Also on", others.map((l) => esc(l.name)).join(", ")]);
      const box = dlg.querySelector("[data-cp-dates]");
      box.hidden = !rows.length;
      box.querySelector("[data-cp-dates-list]").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    }
    function open(pid, from, focusStage = false) {
      if (!entry(pid)) return;
      id = pid;
      back = from;
      fill();
      dlg.showModal();
      dlg.scrollTop = 0;
      (focusStage ? stageEl : dlg.querySelector("[data-cp-close]")).focus();
    }
    const close = () => dlg.close();
    dlg.querySelector("[data-cp-close]").addEventListener("click", close);
    dlg.addEventListener("click", (ev) => {
      if (ev.target === dlg && ev.clientX < dlg.getBoundingClientRect().left) close();
    });
    dlg.addEventListener("close", () => {
      if (back?.isConnected) back.focus();
      else els.rows.querySelector(`[data-open="${CSS.escape(id)}"]`)?.focus();
    });

    /* Stage: moving to Contact requested uses an unlock (E4-06), to Offer or
       hired asks for the start date (E4-07); cancelling puts it back */
    stageEl.addEventListener("change", () => {
      const to = stageEl.value;
      const was = entry(id).stage;
      if (to === was) return;
      const revert = () => (stageEl.value = entry(id).stage);
      if (to === "requested") return unlock.open(id, stageEl, revert);
      if (to === "hired") return hire.open(id, stageEl, revert);
      setStage(id, to);
      liveEl.textContent = `Moved to ${LABEL[to]}.`;
    });
    let t;
    noteEl.addEventListener("input", () => {
      noteEl.closest(".em-field").classList.toggle("is-filled", !!noteEl.value);
      clearTimeout(t);
      t = setTimeout(() => {
        entry(id).note = noteEl.value.trim();
        save();
        liveEl.textContent = "Note saved.";
      }, 500);
    });
    return { open, refresh: () => dlg.open && fill(), get id() { return id; } };
  })();

  /* ---------- E4-06 use a contact unlock ---------- */
  const unlock = (() => {
    const dlg = document.querySelector("[data-ul]");
    const go = dlg.querySelector("[data-ul-go]");
    const plan = dlg.querySelector("[data-ul-plan]");
    let id = null;
    let back = null;
    let onCancel = null;
    let done = false;
    function open(pid, from, cancel = null) {
      if (planUnlocksLeft() <= 0) return openOutOfUnlocks(from), cancel?.(); /* E6-05 */
      id = pid;
      back = from;
      onCancel = cancel;
      done = false;
      const p = personOf(pid);
      const left = unlocksLeft();
      dlg.querySelector("[data-ul-left]").innerHTML = `<strong>${left}</strong> Contact Requests left`;
      dlg.querySelector("#em-ul-title").textContent = `Request ${p.name}?`;
      dlg.querySelector("#em-ul-text").textContent = left
        ? `Request ${p.name}’s contact details?`
        : `You’ve used all your contact requests. Choose a plan to get more.`;
      go.hidden = !left;
      plan.hidden = !!left;
      dlg.showModal();
      (left ? go : plan).focus();
    }
    dlg.querySelectorAll("[data-ul-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (ev) => ev.target === dlg && dlg.close());
    dlg.addEventListener("close", () => {
      if (!done) onCancel?.();
      back?.isConnected && back.focus();
    });
    go.addEventListener("click", () => {
      const left = unlocksLeft() - 1;
      const acc = loadAccount();
      saveAccount({ unlocks: left, released: [...new Set([...(acc.released || []), id])] });
      setStage(id, "requested", { sent: TODAY });
      done = true;
      const p = personOf(id);
      dlg.close();
      panel.refresh();
      say(`Contact request sent to ${esc(firstName(p))}. ${left} contact ${left === 1 ? "request" : "requests"} left.${p.years ? ` <a href="/employer/profile.html?id=${encodeURIComponent(p.id)}">View contact details</a>` : ""}`);
    });
    return { open };
  })();

  /* ---------- E4-07 mark as hired ---------- */
  const hire = (() => {
    const dlg = document.querySelector("[data-hire]");
    const form = dlg.querySelector("form");
    const input = form.elements.starts;
    const err = form.querySelector("#em-hire-err");
    let id = null;
    let back = null;
    let onCancel = null;
    let done = false;
    input.min = TODAY;
    function open(pid, from, cancel = null) {
      id = pid;
      back = from;
      onCancel = cancel;
      done = false;
      const p = personOf(pid);
      form.reset();
      showErr("");
      dlg.querySelector("[data-hire-photo]").innerHTML = p.photo ? `<img src="${p.photo}" width="82" height="82" alt="" />` : "";
      dlg.querySelector("[data-hire-photo]").hidden = !p.photo;
      dlg.querySelector("#em-hire-title").textContent = `Mark ${p.name} as hired`;
      dlg.querySelector("[data-hire-role]").textContent = roleOf(p);
      scoutHireNote(dlg, p, input); /* E11-07 */
      dlg.showModal();
      input.focus();
    }
    function showErr(msg) {
      err.textContent = msg;
      err.hidden = !msg;
      input.closest(".em-date").classList.toggle("is-invalid", !!msg);
      input.setAttribute("aria-invalid", String(!!msg));
    }
    dlg.querySelectorAll("[data-hire-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (ev) => ev.target === dlg && dlg.close());
    dlg.addEventListener("close", () => {
      if (!done) onCancel?.();
      back?.isConnected && back.focus();
    });
    dlg.querySelector("[data-cal]").addEventListener("click", () => {
      input.focus();
      try { input.showPicker(); } catch {}
    });
    input.addEventListener("input", () => err.hidden || showErr(""));
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const v = input.value;
      if (!v) return showErr("Choose their start date"), input.focus();
      if (v < TODAY) return showErr(`Choose a date from ${fmt(TODAY)} on`), input.focus();
      setStage(id, "hired", { starts: v });
      done = true;
      dlg.close();
      panel.refresh();
      say(`${esc(personOf(id).name)} marked as hired. Starts ${fmt(v, true)}.${recordScoutHire(personOf(id), v)}`); /* E11 */
    });
    return { open };
  })();

  /* ---------- Set a reminder (undesigned: a date, like E4-07's field) ---------- */
  const reminder = (() => {
    const dlg = document.querySelector("[data-rm]");
    const form = dlg.querySelector("form");
    const input = form.elements.reminder;
    const err = form.querySelector("#em-rm-err");
    const clear = dlg.querySelector("[data-rm-clear]");
    let id = null;
    let back = null;
    input.min = TODAY;
    function showErr(msg) {
      err.textContent = msg;
      err.hidden = !msg;
      input.closest(".em-date").classList.toggle("is-invalid", !!msg);
      input.setAttribute("aria-invalid", String(!!msg));
    }
    function open(pid, from) {
      id = pid;
      back = from;
      const p = personOf(pid);
      const e = entry(pid);
      form.reset();
      showErr("");
      dlg.querySelector("#em-rm-title").textContent = `Remind me about ${firstName(p)}`;
      dlg.querySelector("[data-rm-now]").textContent = e.reminder ? `Current reminder: ${fmt(e.reminder, true)}${overdue(e) ? ", overdue" : ""}.` : "";
      clear.hidden = !e.reminder;
      dlg.showModal();
      input.focus();
    }
    dlg.querySelectorAll("[data-rm-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (ev) => ev.target === dlg && dlg.close());
    dlg.addEventListener("close", () => back?.isConnected && back.focus());
    dlg.querySelector("[data-cal]").addEventListener("click", () => {
      input.focus();
      try { input.showPicker(); } catch {}
    });
    input.addEventListener("input", () => err.hidden || showErr(""));
    clear.addEventListener("click", () => {
      delete entry(id).reminder;
      save();
      draw();
      dlg.close();
      say(`Reminder about ${esc(firstName(personOf(id)))} removed.`);
    });
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const v = input.value;
      if (!v) return showErr("Choose a date for the reminder"), input.focus();
      if (v < TODAY) return showErr(`Choose a date from ${fmt(TODAY)} on`), input.focus();
      entry(id).reminder = v;
      save();
      draw();
      dlg.close();
      say(`We’ll remind you about ${esc(firstName(personOf(id)))} on ${fmt(v, true)}.`);
    });
    return { open };
  })();

  draw();

  /* ---------- preview links ---------- */
  const pid = params.get("person");
  const ask = params.get("ask");
  const rowBtn = (x) => els.rows.querySelector(`[data-row="${CSS.escape(x)}"] [data-menu-btn]`);
  if (pid && entry(pid)) {
    if (ask === "unlock") unlock.open(pid, rowBtn(pid));
    else if (ask === "hire") hire.open(pid, rowBtn(pid));
    else panel.open(pid, els.rows.querySelector(`[data-open="${CSS.escape(pid)}"]`));
  } else if (params.get("menu") && entry(params.get("menu"))) {
    const b = rowBtn(params.get("menu"));
    if (b) {
      b.scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "instant" });
      showMenu(b, false);
    }
  }
  if (showPicker()) {
    const scout = personOf(pid)?.referred; /* E11-06 / E11-07 frames are this page too */
    addPicker([...SHORTLIST_FRAMES, ...MANDATE_FRAMES], ask === "hire" && scout ? "e11-07" : ask === "unlock" ? "e4-06" : ask === "hire" ? "e4-07" : pid ? "e4-05" : params.get("menu") ? "e4-01b" : "e4-01a");
    /* the page is inert under an open dialog, so the picker moves into it */
    const pk = document.querySelector(".bz-picker");
    const top = [...document.querySelectorAll("dialog[open]")].pop();
    if (top && pk) top.append(pk);
  }
}
