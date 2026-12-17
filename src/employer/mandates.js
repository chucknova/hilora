/**
 * E11 SCOUT MANDATES (Figma section 851:14172)
 *
 *   E11-01  scout mandates, empty        /employer/mandates.html (no mandates yet)
 *   E11-02  post a confidential mandate  /employer/mandates.html?view=new  (?edit=<id> edits one)
 *   E11-03  scout mandates               /employer/mandates.html
 *   E11-04  mandate in review            the list right after publishing (&sent=<id>)
 *   E11-04a mandate needs changes        the list while a mandate is sent back
 *   E11-05  mandate detail               /employer/mandates.html?id=finance-director
 *   E11-05a referred candidate (panel)   …&person=halima
 *   E11-06  shortlist, referred by scout /employer/shortlist.html?id=finance-director
 *                                        ("Referred by a scout" tag: scoutTag())
 *   E11-07  mark as hired, scout bounty  the E4-07 dialog with scoutHireNote(), then
 *                                        recordScoutHire() closes the mandate
 *   E11-08  pay the scout bounty         /employer/pay-bounty.html?id=finance-director
 *                                        (the E6-02 checkout, one-off)
 *
 * State: account key `mandates` (see account.js); missing means Okafor
 * Logistics' sample, MANDATES below. Referred people are in talent.js
 * (SHORTLISTED, with `referred: <mandate id>`) and in the Finance Director
 * shortlist; their stage is read from the shortlist.
 * Preview links carry `mandates=empty|sample|live|changes|hired`, which puts that
 * state in the account first, then drops the flag.
 * Not built yet, so parked: Schedule interview (E5), Download invoice, and
 * the CV file.
 */
import { loadAccount, saveAccount } from "./account.js";
import { SHORTLISTS, personOf } from "./talent.js";
import { addPicker, esc, toast } from "./shell.js";
import { busy } from "../shared/auth-kit.js";

export const MANDATE_FRAMES = [
  ["e11-01", "E11-01 Scout mandates · empty", "/employer/mandates.html?mandates=empty"],
  ["e11-02", "E11-02 Post a mandate", "/employer/mandates.html?view=new&mandates=sample"],
  ["e11-03", "E11-03 Scout mandates", "/employer/mandates.html?mandates=sample"],
  ["e11-04", "E11-04 Mandate in review", "/employer/mandates.html?sent=fleet-ops&mandates=sample"],
  ["e11-04a", "E11-04a Mandate needs changes", "/employer/mandates.html?mandates=changes"],
  ["e11-05", "E11-05 Mandate detail", "/employer/mandates.html?id=finance-director&mandates=sample&sample"],
  ["e11-05a", "E11-05a Referred candidate", "/employer/mandates.html?id=finance-director&person=halima&mandates=sample&sample"],
  ["e11-06", "E11-06 Shortlist · referred by a scout", "/employer/shortlist.html?id=finance-director&mandates=sample&sample"],
  ["e11-07", "E11-07 Mark as hired · scout bounty", "/employer/shortlist.html?id=finance-director&person=halima&ask=hire&mandates=sample&sample"],
  ["e11-08", "E11-08 Pay the scout bounty", "/employer/pay-bounty.html?id=finance-director&mandates=hired"],
];

const TODAY = "2026-12-16"; /* Wed 16 Dec 2026 */
const BOUNTY_DAYS = 30;
const MIN_BOUNTY = 100000;
const RECEIPT = "HL-SCB-2612-0218";
const params = new URLSearchParams(location.search);
const showPicker = () => import.meta.env?.DEV || params.has("preview");
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, root = document) => root.querySelector(s);

/* ---------- dates: "Fri 18 Dec", with the year when it isn't 2026 ---------- */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const d = (iso) => new Date(`${iso}T12:00:00`);
/* year: true always, false never, unset when it isn't 2026 */
export function fmt(iso, { weekday = true, year } = {}) {
  const t = d(iso);
  const withYear = year ?? t.getFullYear() !== 2026;
  return `${weekday ? `${DAYS[t.getDay()]} ` : ""}${t.getDate()} ${MONTHS[t.getMonth()]}${withYear ? ` ${t.getFullYear()}` : ""}`;
}
export function addDays(iso, n) {
  const t = d(iso);
  t.setDate(t.getDate() + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
const naira = (n) => `₦${Number(n).toLocaleString("en-US")}`;
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const firstName = (p) => p.name.split(" ")[0];
const her = (p) => ({ she: "her", he: "him" })[p.pron] || "them";
const hers = (p) => ({ she: "her", he: "his" })[p.pron] || "their";
const sheIs = (p) => ({ she: "she", he: "he" })[p.pron] || "they";

/* ---------- options for the form (E11-02) ---------- */
const OPTIONS = {
  locations: ["Apapa, Lagos", "Ikeja, Lagos", "Lekki, Lagos", "Victoria Island, Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Anywhere in Nigeria"],
  seniority: ["Manager", "Senior manager", "Head of department", "Director", "C-suite"],
  seenAs: ["Listed logistics company", "Large logistics group", "Mid-sized logistics company", "Logistics company"],
};
/* closing dates: the next eight Fridays */
const closingDates = () => Array.from({ length: 8 }, (_, i) => addDays("2026-12-18", i * 7));
/* the optional brief sections under "Add more, optional" */
const EXTRAS = [
  ["nice", "Nice to have"],
  ["do", "What you’ll do"],
  ["package", "The package"],
  ["notfit", "Not a fit"],
];

/* ---------- Okafor Logistics' mandates, as drawn ----------
   state: "draft" | "review" | "changes" | "live" | "closed"
   sent = referrals scouts sent; presented = people Hilora checked and who
   agreed (they're in the shortlist named like the mandate);
   hire = { person, name, starts, due, paid, receipt } once someone a scout
   referred is hired (E11-07); the bounty is due 30 days after they start. */
export const MANDATES = [
  {
    id: "fleet-ops", role: "Head of Fleet Operations", location: "Apapa, Lagos", seniority: "Head of department", salary: "₦30m to ₦38m a year",
    seenAs: "Listed logistics company", reportsTo: "COO", bounty: 450000, closes: "2027-01-15", state: "review", posted: "2026-11-30",
    about: "Our 300-truck fleet in Apapa needs a head of operations to run maintenance, routing and driver safety across three depots.",
    must: "10 or more years running fleets of 100 trucks or more\nA record on driver safety and fuel cost\nLeads teams across several depots",
    extras: {}, sent: 0, presented: [],
  },
  {
    id: "finance-director", role: "Finance Director", location: "Apapa, Lagos", seniority: "Director", salary: "₦45m to ₦60m a year",
    seenAs: "Listed logistics company", reportsTo: "CEO", bounty: 600000, closes: "2026-12-18", state: "live", posted: "2026-11-20", shortlist: "finance-director",
    about: "A listed logistics company in Lagos is hiring a Finance Director to lead group finance across four subsidiaries. You’d own reporting, treasury and the audit relationship, and work with the CEO and board on a planned debt raise.",
    must: "12 or more years in finance, 5 as a director or deputy\nICAN or ACCA\nHas led a group audit and a debt raise\nIFRS group consolidation",
    extras: {}, sent: 3,
    presented: [
      { id: "halima", presented: "2026-12-02", email: "halima.yusuf@gmail.com", phone: "0803 552 1904", cv: "halima-yusuf-cv.pdf", note: "Twelve years in finance, six as FD of a listed FMCG group. ACCA. Led the 2024 group audit and a ₦12bn debt raise." },
      { id: "tolu", presented: "2026-12-04", email: "tolu.adeniran@gmail.com", phone: "0803 552 2217", cv: "tolu-adeniran-cv.pdf", note: "Ten years in group reporting at a logistics holding company. ICAN. Runs the monthly consolidation for six subsidiaries." },
    ],
  },
  {
    id: "offshore-lead", role: "Lead Offshore Engineer", location: "Port Harcourt", seniority: "Head of department", salary: "₦40m to ₦52m a year",
    seenAs: "Large logistics group", reportsTo: "Head of Marine", bounty: 500000, closes: "2026-11-27", state: "closed", posted: "2026-10-16", closed: "2026-11-20",
    about: "Leads offshore engineering for a marine logistics arm: vessel upkeep, offshore supply runs and the engineering crew.",
    must: "10 or more years offshore\nLeads engineering crews on rotation",
    extras: {}, sent: 4, presented: [],
    hire: { name: "Someone a scout referred", starts: "2026-10-05", due: "2026-11-04", paid: "2026-11-04", receipt: "HL-SCB-2611-0107" },
  },
];

/* ---------- state ---------- */
export const mandates = () => structuredClone(loadAccount().mandates || MANDATES);
const saveMandates = (list) => saveAccount({ mandates: list });
const mandateOf = (id) => mandates().find((m) => m.id === id);
function update(id, fn) {
  const list = mandates();
  const m = list.find((x) => x.id === id);
  if (!m) return null;
  fn(m);
  saveMandates(list);
  return m;
}
const shortlistsNow = () => loadAccount().shortlists || structuredClone(SHORTLISTS);
function stageOf(m, pid) {
  const l = shortlistsNow().find((x) => x.id === (m.shortlist || m.id));
  return l?.people.find((e) => e.id === pid)?.stage || "shortlisted";
}
const STAGE = { shortlisted: "Shortlisted", requested: "Contact requested", conversation: "In conversation", interviewing: "Interviewing", hired: "Offer or hired", notfit: "Not a fit" };

/* preview links (?mandates=…): put a state in the account, then drop the flag */
export function applyMandatePreview() {
  const v = params.get("mandates");
  if (!v) return;
  const list = structuredClone(MANDATES);
  if (v === "empty") saveMandates([]);
  else if (v === "sample") saveAccount({ mandates: undefined });
  else if (v === "live") {
    list[0].state = "live";
    saveMandates(list);
  } else if (v === "changes") {
    Object.assign(list[0], { state: "changes", sentBack: "2026-12-01", reason: "“Our 300-truck fleet in Apapa” could tell scouts it’s you. Change the wording and send it again." });
    saveMandates(list);
  } else if (v === "hired") {
    Object.assign(list[1], { state: "closed", closed: TODAY, hire: { person: "halima", starts: "2027-01-05", due: addDays("2027-01-05", BOUNTY_DAYS) } });
    saveMandates(list);
  }
  params.delete("mandates");
  const now = new URLSearchParams(location.search); /* other preview flags may be gone already */
  now.delete("mandates");
  history.replaceState(null, "", location.pathname + (now.size ? `?${now}` : ""));
}

/* ======================================================================
   E11-06 / E11-07 HOOKS FOR THE E4 SHORTLIST (shortlists.js calls these)
   ====================================================================== */
/* the "Referred by a scout" tag next to a name in the pipeline */
export const scoutTag = (p) => (p?.referred ? ` <span class="em-md-tag">Referred by a scout</span>` : "");

/* where a referred person's details live (the E11-05a panel), or null */
export const referralLink = (p) => (p?.referred ? `/employer/mandates.html?id=${encodeURIComponent(p.referred)}&person=${encodeURIComponent(p.id)}` : null);

/* E11-07: the bounty note in the Mark as hired dialog; follows the start date */
let note = null; /* { box, m, p, input } for the dialog that's open */
function sayDue() {
  if (!note) return;
  const { box, m, p, input } = note;
  const due = input.value && input.value >= TODAY ? fmt(addDays(input.value, BOUNTY_DAYS), { year: true }) : "";
  box.querySelector("span").textContent = `A ${naira(m.bounty)} bounty is due ${BOUNTY_DAYS} days after ${sheIs(p)} start${sheIs(p) === "they" ? "" : "s"}${due ? `, on ${due}` : ""}.`;
}
export function scoutHireNote(dlg, p, input) {
  let box = dlg.querySelector("[data-md-bounty]");
  const m = p?.referred && mandateOf(p.referred);
  if (!m) {
    box?.remove();
    note = null;
    return;
  }
  if (!box) {
    box = document.createElement("div");
    box.className = "em-md-bounty";
    box.dataset.mdBounty = "";
    box.innerHTML = `<img src="/assets/employer/md/earn.svg" width="22" height="22" alt="" /><p><strong></strong><span></span></p>`;
    input.closest(".em-hire__field").after(box);
  }
  if (!input.dataset.mdBound) {
    input.addEventListener("input", sayDue);
    input.addEventListener("change", sayDue);
    input.dataset.mdBound = "1";
  }
  note = { box, m, p, input };
  box.querySelector("strong").textContent = `A scout referred ${firstName(p)}`;
  sayDue();
}

/* E11-07 → E11-08: hiring someone a scout referred closes the mandate and
   sets the bounty's due date. Returns extra toast text (or ""). */
export function recordScoutHire(p, starts) {
  if (!p?.referred) return "";
  const due = addDays(starts, BOUNTY_DAYS);
  const m = update(p.referred, (x) => {
    Object.assign(x, { state: "closed", closed: TODAY, hire: { person: p.id, starts, due } });
  });
  if (!m) return "";
  return ` The ${naira(m.bounty)} scout bounty is due ${fmt(due, { year: true })}. <a href="/employer/mandates.html?id=${encodeURIComponent(m.id)}">View mandate</a>`;
}

/* ======================================================================
   E11-01 … E11-05a  employer/mandates.html
   ====================================================================== */
export function initMandates() {
  const view = params.get("view") === "new" ? "new" : params.get("edit") ? "edit" : params.get("id") ? "detail" : "list";
  const top = { title: $("[data-title]"), back: $("[data-back]"), btn: $("[data-top-btn]") };
  if (view === "list") showList();
  else if (view === "detail") showDetail(params.get("id"));
  else showForm(view === "edit" ? params.get("edit") : null);

  /* ---------- E11-01 / 03 / 04 / 04a the list ---------- */
  function showList() {
    $("[data-list-view]").hidden = false;
    const list = mandates();
    const rows = $("[data-rows]");
    $("[data-empty]").hidden = list.length > 0;
    rows.hidden = !list.length;
    const TAG = { draft: ["Draft", "draft"], review: ["In review", "review"], changes: ["Needs changes", "changes"], live: ["Live", "live"], closed: ["Closed", "closed"] };
    function meta(m) {
      if (m.state === "draft") return `Draft · saved ${fmt(m.saved || TODAY)}`;
      if (m.state === "review") return `Posted ${fmt(m.posted)}`;
      if (m.state === "changes") return `Posted ${fmt(m.posted)} · sent back ${fmt(m.sentBack)}`;
      if (m.state === "live") return `Live · ${m.sent} ${m.sent === 1 ? "referral" : "referrals"}, ${m.presented.length} presented · closes ${fmt(m.closes)}`;
      return `Closed ${fmt(m.closed)}${m.hire ? " · hired through a scout" : ""}`;
    }
    rows.innerHTML = list
      .map((m) => {
        const [label, key] = TAG[m.state];
        const href = m.state === "draft" || m.state === "changes" ? `?edit=${encodeURIComponent(m.id)}` : `?id=${encodeURIComponent(m.id)}`;
        return `<li class="em-md-item">
          <div class="em-md-item__copy">
            <h2 class="em-md-item__name"><a href="/employer/mandates.html${href}">${esc(m.role || "Untitled mandate")}</a></h2>
            <p class="em-md-item__meta">${esc(meta(m))}</p>
          </div>
          <div class="em-md-item__status">
            <p class="em-md-item__bounty">${m.bounty ? `${naira(m.bounty)} bounty` : ""}</p>
            <span class="em-md-st em-md-st--${key}">${label}</span>
          </div>
          <img class="em-md-item__chev" src="/assets/employer/md/right.svg" width="22" height="22" alt="" />
        </li>`;
      })
      .join("");

    /* E11-04a: a sent-back mandate stays flagged until it's fixed;
       E11-04: right after publishing (?sent=<id>) */
    const back = list.find((m) => m.state === "changes");
    const sent = list.find((m) => m.id === params.get("sent") && m.state === "review");
    const banner = $("[data-banner]");
    if (back) {
      banner.innerHTML = `<div class="em-vb em-md-banner em-md-banner--changes" role="status">
        <span class="em-vb__icon em-md-banner__warn" aria-hidden="true">!</span>
        <p class="em-vb__text"><span class="em-vb__title">Your ${esc(back.role)} mandate needs a change.</span><span class="em-md-banner__why">${esc(back.reason || "Some wording could tell scouts it’s you. Change it and send it again.")}</span></p>
        <a class="em-vb__fix em-md-banner__fix" href="/employer/mandates.html?edit=${encodeURIComponent(back.id)}">Edit mandate<span class="sr-only">: ${esc(back.role)}</span></a>
      </div>`;
    } else if (sent) {
      banner.innerHTML = `<div class="em-vb em-vb--review em-md-banner" role="status">
        <img src="/assets/employer/md/clock.svg" width="36" height="36" alt="" />
        <p class="em-vb__text"><span class="em-vb__title">We’re checking your ${esc(sent.role)} mandate.</span><span>We make sure scouts can’t tell it’s you. We’ll email you when it’s live.</span></p>
      </div>`;
    }
    if (params.has("closed")) {
      const c = list.find((m) => m.id === params.get("closed"));
      if (c) toast(`${esc(c.role)} is closed. Scouts can’t refer anyone now.`);
    }
    if (showPicker()) addPicker(MANDATE_FRAMES, !list.length ? "e11-01" : back ? "e11-04a" : sent ? "e11-04" : "e11-03");
  }

  /* ---------- E11-02 post or edit a mandate ---------- */
  function showForm(editId) {
    const editing = editId ? mandateOf(editId) : null;
    if (editId && !editing) return location.replace("/employer/mandates.html");
    $("[data-form-view]").hidden = false;
    top.back.hidden = false;
    top.btn.hidden = true;
    top.title.textContent = editing ? `Edit ${editing.role || "mandate"}` : "Post a mandate";
    document.title = `${top.title.textContent} · Hilora`;
    const form = $("[data-form]");
    const live = $("[data-form-live]");

    /* selects: an empty first option, nothing pre-chosen */
    const fillSelect = (sel, values, label) => {
      sel.innerHTML = `<option value="" disabled selected hidden></option>` + values.map((v) => `<option value="${esc(v)}">${esc(label ? label(v) : v)}</option>`).join("");
    };
    form.querySelectorAll("[data-options]").forEach((sel) => {
      const key = sel.dataset.options;
      if (key === "closes") {
        const dates = closingDates();
        if (editing?.closes && !dates.includes(editing.closes)) dates.unshift(editing.closes);
        fillSelect(sel, dates, (v) => fmt(v, { year: true }));
      } else fillSelect(sel, OPTIONS[key]);
    });

    /* Add more, optional: each adds a brief section once */
    const extrasEl = $("[data-extras]");
    const moreEl = $("[data-more]");
    function addExtra(key, value = "", focus = true) {
      const label = EXTRAS.find(([k]) => k === key)[1];
      const wrap = document.createElement("div");
      wrap.className = "em-field em-md-area";
      wrap.dataset.extra = key;
      wrap.innerHTML = `<label class="em-field__box"><span class="em-field__label">${esc(label)}</span><textarea name="extra-${key}" rows="3" maxlength="1200"></textarea></label>
        <button type="button" class="em-md-remove" data-remove-extra="${key}">Remove ${esc(label.toLowerCase())}</button>`;
      const ta = wrap.querySelector("textarea");
      ta.value = value;
      extrasEl.append(wrap);
      fill(ta);
      drawMore();
      if (focus) ta.focus();
    }
    function drawMore() {
      const have = new Set([...extrasEl.children].map((x) => x.dataset.extra));
      const left = EXTRAS.filter(([k]) => !have.has(k));
      moreEl.hidden = !left.length;
      moreEl.innerHTML = `<span>Add more, optional:</span>` + left.map(([k, l], i) => `${i ? `<span class="em-md-more__dot" aria-hidden="true">·</span>` : ""}<button type="button" class="em-md-more__btn" data-add-extra="${k}"><span class="sr-only">Add </span>${esc(l)}</button>`).join("");
    }
    moreEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-add-extra]");
      if (b) addExtra(b.dataset.addExtra);
    });
    extrasEl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-remove-extra]");
      if (!b) return;
      b.closest("[data-extra]").remove();
      drawMore();
      moreEl.querySelector(`[data-add-extra="${b.dataset.removeExtra}"]`)?.focus();
    });

    /* floating labels */
    const fill = (el) => el.closest(".em-field")?.classList.toggle("is-filled", !!el.value);
    form.addEventListener("input", (e) => {
      fill(e.target);
      clearErr(e.target.name);
      preview();
    });
    form.addEventListener("change", (e) => {
      fill(e.target);
      clearErr(e.target.name);
      preview();
    });

    /* editing: the saved values (an existing mandate, not a prefill) */
    if (editing) {
      for (const k of ["role", "location", "seniority", "salary", "seenAs", "reportsTo", "about", "must", "closes"]) if (editing[k]) form.elements[k].value = editing[k];
      if (editing.bounty) form.elements.bounty.value = Number(editing.bounty).toLocaleString("en-US");
      Object.entries(editing.extras || {}).forEach(([k, v]) => v && addExtra(k, v, false));
      if (editing.state === "changes") {
        $("[data-form-note]").hidden = false;
        $("[data-form-reason]").textContent = editing.reason || "Some wording could tell scouts it’s you.";
      }
      if (editing.state === "live") $("[data-publish]").textContent = "Send changes";
      if (editing.state === "changes") $("[data-publish]").textContent = "Send it again";
    }
    drawMore();
    form.querySelectorAll(".em-field :is(input, select, textarea)").forEach(fill);

    /* bounty: digits only, shown with commas */
    const bountyEl = form.elements.bounty;
    bountyEl.addEventListener("input", () => {
      const digits = bountyEl.value.replace(/[^\d]/g, "").slice(0, 10);
      bountyEl.value = digits ? Number(digits).toLocaleString("en-US") : "";
    });
    const bountyNum = () => Number(bountyEl.value.replace(/[^\d]/g, "")) || 0;

    /* What scouts see: follows the form */
    function preview() {
      const v = (k) => form.elements[k].value.trim();
      const set = (sel, text, empty) => {
        const el = $(sel);
        el.textContent = text || empty;
        el.classList.toggle("is-empty", !text);
      };
      set("[data-pv-bounty]", bountyNum() ? naira(bountyNum()) : "", "₦ bounty");
      set("[data-pv-role]", v("role"), "The role");
      const area = v("location").split(",")[0];
      set("[data-pv-who]", [v("seenAs"), area].filter(Boolean).join(" · "), "How scouts see you · where");
      set("[data-pv-closes]", v("closes") ? `Closes ${fmt(v("closes"))}` : "", "Closing date");
      set("[data-pv-salary]", v("salary"), "Salary band");
      const daysLeft = v("closes") ? Math.max(0, (d(v("closes")) - d(TODAY)) / 864e5) : 0;
      $("[data-pv-fill]").style.width = v("closes") ? `${Math.max(6, Math.min(100, 100 - (daysLeft / 56) * 100))}%` : "0%";
    }
    preview();

    /* ---------- checks ---------- */
    const errEl = (name) => document.getElementById(`em-md-${name}-err`);
    function showErr(name, msg) {
      const el = errEl(name);
      if (!el) return;
      el.textContent = msg;
      el.hidden = !msg;
      const field = form.elements[name];
      field.closest(".em-field").classList.toggle("is-invalid", !!msg);
      field.setAttribute("aria-invalid", String(!!msg));
    }
    function clearErr(name) {
      if (errEl(name) && !errEl(name).hidden) showErr(name, "");
    }
    const RULES = {
      role: (v) => (!v ? "Enter the role" : ""),
      location: (v) => (!v ? "Choose where the job is" : ""),
      seniority: (v) => (!v ? "Choose the seniority" : ""),
      salary: (v) => (!v ? "Enter the salary band, like ₦45m to ₦60m a year" : ""),
      seenAs: (v) => (!v ? "Choose how scouts will see you" : ""),
      about: (v) => (!v ? "Describe the role" : v.length < 60 ? "Say a little more about the role, at least 60 characters" : ""),
      must: (v) => (!v ? "Add at least one must-have" : ""),
      bounty: () => (!bountyEl.value ? "Enter the bounty" : bountyNum() < MIN_BOUNTY ? `The bounty starts at ${naira(MIN_BOUNTY)}` : ""),
      closes: (v) => (!v ? "Choose a closing date" : ""),
    };
    function check(names) {
      let first = null;
      for (const n of names) {
        const msg = RULES[n](form.elements[n].value.trim());
        showErr(n, msg);
        if (msg && !first) first = form.elements[n];
      }
      return first;
    }
    function values() {
      const v = (k) => form.elements[k].value.trim();
      const extras = Object.fromEntries([...extrasEl.querySelectorAll("textarea")].map((t) => [t.name.replace("extra-", ""), t.value.trim()]).filter(([, x]) => x));
      return { role: v("role"), location: v("location"), seniority: v("seniority"), salary: v("salary"), seenAs: v("seenAs"), reportsTo: v("reportsTo"), about: v("about"), must: v("must"), bounty: bountyNum() || null, closes: v("closes"), extras };
    }
    function store(patch) {
      const list = mandates();
      if (editing) {
        const m = list.find((x) => x.id === editing.id);
        Object.assign(m, values(), patch);
        if (patch.state === "review") delete m.reason;
        saveMandates(list);
        return m;
      }
      const vals = values();
      const id = `${vals.role.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mandate"}-${Date.now().toString(36)}`;
      const m = { id, ...vals, sent: 0, presented: [], ...patch };
      saveMandates([m, ...list]);
      return m;
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const bad = check(Object.keys(RULES));
      if (bad) {
        live.textContent = "Some details need fixing.";
        return bad.focus();
      }
      const m = store({ state: "review", posted: editing?.posted && editing.state !== "draft" ? editing.posted : TODAY });
      location.href = `/employer/mandates.html?sent=${encodeURIComponent(m.id)}`;
    });
    $("[data-draft]").addEventListener("click", () => {
      Object.keys(RULES).forEach((n) => n !== "role" && showErr(n, ""));
      const bad = check(["role"]);
      if (bad) return bad.focus();
      if (editing && editing.state !== "draft") {
        /* a mandate scouts can already see stays as it is; changes need sending */
        live.textContent = "";
        return toast("This mandate is already with scouts or with us. Send your changes to save them.");
      }
      const m = store({ state: "draft", saved: TODAY });
      if (!editing) history.replaceState(null, "", `/employer/mandates.html?edit=${encodeURIComponent(m.id)}`);
      toast(`Draft saved. <a href="/employer/mandates.html">See your mandates</a>`);
    });

    if (!editing) form.elements.role.focus({ preventScroll: true });
    if (showPicker()) addPicker(MANDATE_FRAMES, "e11-02");
  }

  /* ---------- E11-05 mandate detail, E11-05a panel ---------- */
  function showDetail(id) {
    let m = mandateOf(id);
    if (!m) return location.replace("/employer/mandates.html");
    $("[data-detail-view]").hidden = false;
    top.back.hidden = false;
    top.title.textContent = m.role;
    document.title = `${m.role} · Scout mandates · Hilora`;
    if (m.state === "closed") top.btn.hidden = true;
    else {
      top.btn.textContent = "Edit mandate";
      top.btn.href = `/employer/mandates.html?edit=${encodeURIComponent(m.id)}`;
    }
    const main = $("[data-detail-main]");
    const side = $("[data-detail-side]");
    const listName = shortlistsNow().find((l) => l.id === (m.shortlist || m.id))?.name;

    function draw() {
      m = mandateOf(id);
      const people = m.presented.map((r) => ({ r, p: personOf(r.id) })).filter((x) => x.p);
      const intro = m.state === "review"
        ? "Scouts can refer people once we’ve checked the wording. We’ll email you when it’s live."
        : m.state === "changes"
          ? "We sent this back. Change the wording and send it again, then scouts can refer people."
          : `People show here once they’ve agreed and we’ve checked them.${listName ? ` They’re also in your <a href="/employer/shortlist.html?id=${encodeURIComponent(m.shortlist || m.id)}">${esc(listName)} shortlist</a>.` : ""}`;
      main.innerHTML = `<section class="em-md-card em-md-refs" aria-labelledby="em-md-refs-h">
          <div class="em-md-refs__head">
            <h2 class="em-md-h" id="em-md-refs-h">Referred candidates</h2>
            <p>${intro}</p>
          </div>
          ${people.length
            ? `<ul class="em-md-refs__list" role="list">${people.map(({ r, p }) => {
                const st = stageOf(m, p.id);
                return `<li class="em-md-ref">
                  <span class="em-md-av" aria-hidden="true">${esc(initials(p.name))}</span>
                  <div class="em-md-ref__copy">
                    <h3 class="em-md-ref__name"><button type="button" class="em-md-ref__open" data-open="${esc(p.id)}" aria-haspopup="dialog">${esc(p.name)}</button></h3>
                    <p>${esc(p.role || p.title)} · presented ${fmt(r.presented)}</p>
                  </div>
                  <span class="em-md-st em-md-st--${st === "notfit" ? "notfit" : st === "hired" ? "live" : "closed"}">${STAGE[st]}</span>
                </li>`;
              }).join("")}</ul>`
            : m.state === "live" ? `<p class="em-md-refs__none">No one yet. Scouts have ${m.sent ? `sent ${m.sent} ${m.sent === 1 ? "referral" : "referrals"}; we’re checking ${m.sent === 1 ? "it" : "them"}` : "only just seen it"}.</p>` : ""}
        </section>`;

      const TAG = { draft: ["Draft", "draft"], review: ["In review", "review"], changes: ["Needs changes", "changes"], live: ["Live", "live"], closed: ["Closed", "closed"] };
      const row = (k, v) => `<div class="em-md-fact"><dt>${k}</dt><dd>${v}</dd></div>`;
      const h = m.hire;
      const hired = h?.person ? personOf(h.person) : null;
      side.innerHTML = `<dl class="em-md-card em-md-facts">
          ${row("Status", `<span class="em-md-st em-md-st--${TAG[m.state][1]}">${TAG[m.state][0]}</span>`)}
          ${row("Scouts see", esc(m.seenAs))}
          ${row("Location", esc(m.location))}
          ${row("Salary band", esc(m.salary))}
          ${row("Bounty on hire", naira(m.bounty))}
          ${m.state === "closed" ? row("Closed", fmt(m.closed)) : row("Closes", fmt(m.closes))}
          ${row("Referrals", `${m.sent} sent, ${m.presented.length} presented`)}
        </dl>
        ${h
          ? `<section class="em-md-card em-md-closebox" aria-labelledby="em-md-bounty-h">
              <h2 class="em-md-closebox__h" id="em-md-bounty-h">Scout bounty</h2>
              ${h.paid
                ? `<p>${naira(m.bounty)} paid on ${fmt(h.paid)}. We pay the scout once your payment clears.</p>`
                : `<p>You hired ${esc(hired ? hired.name : "someone a scout referred")}${h.starts ? `, starting ${fmt(h.starts)}` : ""}. The ${naira(m.bounty)} bounty is due ${fmt(h.due, { year: true })}.</p>
                   <a class="em-btn em-md-closebox__btn" href="/employer/pay-bounty.html?id=${encodeURIComponent(m.id)}">Pay the bounty</a>`}
            </section>`
          : m.state === "closed"
            ? ""
            : `<section class="em-md-card em-md-closebox" aria-labelledby="em-md-close-h">
                <h2 class="em-md-closebox__h" id="em-md-close-h">Filled the role another way?</h2>
                <p>Close the mandate so scouts stop referring people.</p>
                <button type="button" class="em-md-closebox__link" data-close-open>Close mandate</button>
              </section>`}`;
    }
    draw();
    if (params.get("paid")) toast(`${naira(m.bounty)} paid. We pay the scout once it clears.`);

    /* close mandate (undesigned confirm) */
    const cdlg = $("[data-close-dlg]");
    let closeFrom = null;
    side.addEventListener("click", (e) => {
      if (!e.target.closest("[data-close-open]")) return;
      closeFrom = e.target.closest("[data-close-open]");
      const names = m.presented.map((r) => personOf(r.id)?.name.split(" ")[0]).filter(Boolean);
      $("#em-md-close-title").textContent = `Close the ${m.role} mandate?`;
      $("#em-md-close-text").textContent = `Scouts stop referring people and it can’t be opened again.${names.length && listName ? ` ${names.join(" and ")} stay in your ${listName} shortlist.` : ""}`;
      cdlg.showModal();
      cdlg.querySelector("[data-close-cancel]").focus();
    });
    cdlg.querySelectorAll("[data-close-cancel]").forEach((b) => b.addEventListener("click", () => cdlg.close()));
    cdlg.addEventListener("click", (e) => e.target === cdlg && cdlg.close());
    cdlg.addEventListener("close", () => closeFrom?.isConnected && closeFrom.focus());
    cdlg.querySelector("[data-close-go]").addEventListener("click", () => {
      update(m.id, (x) => Object.assign(x, { state: "closed", closed: TODAY }));
      location.href = `/employer/mandates.html?closed=${encodeURIComponent(m.id)}`;
    });

    /* E11-05a referred candidate */
    const panel = $("[data-panel]");
    let pid = null;
    let back = null;
    function openPanel(id, from) {
      const r = m.presented.find((x) => x.id === id);
      const p = personOf(id);
      if (!r || !p) return;
      pid = id;
      back = from;
      const role = p.role || p.title;
      $("[data-p-kicker]").textContent = `${m.role} · referred candidate`;
      $("[data-p-initials]").textContent = initials(p.name);
      $("#em-md-p-name").textContent = p.name;
      $("[data-p-role]").textContent = role;
      $("[data-p-agreed]").textContent = `Agreed to be put forward on ${fmt(r.presented)}. Hilora checked ${hers(p)} details before presenting ${her(p)}.`;
      $("[data-p-rows]").innerHTML = [
        ["Email", `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>`],
        ["Phone", `<a href="tel:${esc(r.phone.replace(/\s/g, ""))}">${esc(r.phone)}</a>`],
        ["Current role", esc(role)],
        ["CV", `<a href="#" class="em-md-cv" data-parked>${esc(r.cv)}</a>`],
        ["Presented", fmt(r.presented)],
      ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
      $("[data-p-why]").textContent = `Why the scout put ${her(p)} forward`;
      $("[data-p-note]").textContent = r.note;
      $("[data-p-private]").textContent = `${firstName(p)} isn’t on Hilora yet, so there’s no verified profile. The scout’s name stays private.`;
      drawStage();
      panel.showModal();
      panel.scrollTop = 0;
      $("[data-p-close]").focus();
      const url = new URL(location.href);
      url.searchParams.set("person", id);
      history.replaceState(null, "", url);
    }
    function drawStage() {
      const st = stageOf(m, pid);
      const out = st === "notfit" || st === "hired" || m.state === "closed";
      $("[data-p-actions]").hidden = out;
      const stEl = $("[data-p-stage]");
      stEl.hidden = !out;
      stEl.innerHTML = out ? `${STAGE[st]} in your <a href="/employer/shortlist.html?id=${encodeURIComponent(m.shortlist || m.id)}">${esc(listName || m.role)} shortlist</a>.` : "";
    }
    main.addEventListener("click", (e) => {
      const b = e.target.closest("[data-open]");
      if (b) openPanel(b.dataset.open, b);
    });
    $("[data-p-close]").addEventListener("click", () => panel.close());
    panel.addEventListener("click", (e) => e.target === panel && e.clientX < panel.getBoundingClientRect().left && panel.close());
    panel.addEventListener("close", () => {
      const url = new URL(location.href);
      url.searchParams.delete("person");
      history.replaceState(null, "", url);
      if (back?.isConnected) back.focus();
      else main.querySelector(`[data-open="${CSS.escape(pid)}"]`)?.focus();
    });
    /* Not a fit: moves them in the shortlist, like E4's row menu */
    $("[data-p-notfit]").addEventListener("click", () => {
      const lists = shortlistsNow();
      const l = lists.find((x) => x.id === (m.shortlist || m.id));
      const e = l?.people.find((x) => x.id === pid);
      if (e) {
        e.stage = "notfit";
        delete e.reminder;
        saveAccount({ shortlists: lists });
      }
      const p = personOf(pid);
      panel.close();
      draw();
      toast(`${esc(p.name)} moved to Not a fit.`);
    });

    if (params.get("person")) openPanel(params.get("person"), main.querySelector(`[data-open="${CSS.escape(params.get("person"))}"]`));
    if (showPicker()) {
      addPicker(MANDATE_FRAMES, panel.open ? "e11-05a" : "e11-05");
      const pk = $(".bz-picker");
      if (panel.open && pk) panel.append(pk);
      panel.addEventListener("close", () => pk && document.body.append(pk));
    }
  }
}

/* ======================================================================
   E11-08 PAY THE SCOUT BOUNTY  employer/pay-bounty.html?id=<mandate id>
   The E6-02 checkout (billing.js, em-billing.css), for a one-off payment.
   ====================================================================== */
const METHODS = [["card", "Card", "m-card"], ["transfer", "Bank transfer", "m-bank"], ["ussd", "USSD", "m-dial"]];
const NEXT = {
  card: ["card-lg", "Pay with your card in Paystack’s secure window", "A one-off payment. Nothing renews."],
  transfer: ["m-bank", "Pay by bank transfer in Paystack’s secure window", "Paystack gives you an account to pay into. A one-off payment."],
  ussd: ["m-dial", "Pay with a USSD code in Paystack’s secure window", "Pick your bank and dial the code Paystack shows you. A one-off payment."],
};
export function initPayBounty() {
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());
  const m = mandateOf(params.get("id"));
  if (!m?.hire || m.hire.paid) {
    location.replace(m ? `/employer/mandates.html?id=${encodeURIComponent(m.id)}` : "/employer/mandates.html");
    return;
  }
  const h = m.hire;
  const p = h.person ? personOf(h.person) : null;
  const price = naira(m.bounty);
  const form = $("[data-pay-form]");
  const go = $("[data-go]");
  document.title = `Pay the ${m.role} scout bounty · Hilora`;
  $("[data-co-h1]").textContent = `Pay the ${m.role} scout bounty`;
  $("[data-co-due]").textContent = `Due by ${fmt(h.due, { year: false })}`;
  $("[data-co-amount]").textContent = price;
  $("[data-co-what]").innerHTML = `Scout bounty <span aria-hidden="true">·</span><span class="sr-only">,</span> ${esc(m.role)}`;
  $("[data-co-hired]").textContent = p ? p.name : "Someone a scout referred";
  $("[data-co-started]").textContent = fmt(h.starts, { year: true });
  $("[data-co-date]").textContent = fmt(h.due, { year: true });

  /* Card first, as in E6-02 */
  $("[data-methods]").innerHTML = METHODS
    .map(([v, label, icon], i) => `<label class="bz-co__method pc-method"><input type="radio" name="method" value="${v}"${i === 0 ? " checked" : ""} /><span class="bz-co__micon" style="--icon: url(/assets/pro/pay/${icon}.svg)"></span>${esc(label)}</label>`)
    .join("");
  function show(method, animate) {
    const [icon, title, text] = NEXT[method];
    $("[data-next-icon]").style.setProperty("--icon", `url(/assets/pro/pay/${icon}.svg)`);
    $("[data-next-title]").textContent = title;
    $("[data-next-text]").textContent = text;
    if (animate && !reduce()) $("[data-next]").animate([{ opacity: 0.2, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }
  go.textContent = `Continue to pay ${price}`;
  show("card", false);
  form.addEventListener("change", (e) => e.target.name === "method" && show(e.target.value, true));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const method = form.method.value;
    busy(go, true);
    go.setAttribute("aria-label", "Waiting for Paystack");
    form.querySelectorAll("input").forEach((i) => (i.disabled = true));
    $("[data-announce]").textContent = "Opening Paystack’s secure window.";
    setTimeout(() => {
      update(m.id, (x) => (x.hire = { ...x.hire, paid: TODAY, receipt: RECEIPT, method }));
      location.href = `/employer/mandates.html?id=${encodeURIComponent(m.id)}&paid=1`;
    }, reduce() ? 300 : 1400);
  });
  if (showPicker()) addPicker(MANDATE_FRAMES, "e11-08");
}
