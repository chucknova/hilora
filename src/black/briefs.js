/**
 * J15-05 Your briefs (05a empty, 05b with a draft), J15-01 Request a briefing,
 * J15-01a missing details, and the "brief is with your search lead" modal.
 *
 * Preview flags: ?black=default|empty|draft, ?new opens the form,
 * ?new&fill=ok fills Figma's sample, ?new&fill=missing fills it but leaves the
 * role title and salary empty and shows the errors (J15-01a), ?sent shows the
 * success modal. Fill flags are for previews only; the form is empty otherwise.
 */
import { loadAccount, saveAccount } from "./account.js";
import { BRIEFS, LEADS, STEPS, TODAY, SENIORITY, CONFIDENTIALITY, SAMPLE_FORM, fmtLong, fmtBy, fmtDate, isoOf } from "./data.js";
import { esc, toast, addPicker } from "./shell.js";
import { viewOf } from "./brief-state.js";

const $ = (s, r = document) => r.querySelector(s);

/* ---------- the list ---------- */
function draftBrief(d) {
  const title = d.fields?.title?.trim() || "Untitled brief";
  return {
    id: "draft", draft: true, title, step: 0,
    card: {
      meta: [`Last edited ${fmtLong(fmtDate(d.edited))}`],
      note: "Finish your brief to send it to the BLACK team.",
      primary: { label: "Continue brief", button: true, ghost: true },
    },
  };
}

export function allBriefs() {
  const acc = loadAccount();
  if (acc.none) return [];
  return [...(acc.draft ? [draftBrief(acc.draft)] : []), ...[...(acc.sent || []), ...BRIEFS].map((b) => viewOf(b, acc))];
}

const isOpen = (b) => !b.closed;
const TABS = [
  ["all", "All", () => true],
  ["progress", "In progress", isOpen],
  ["closed", "Closed", (b) => b.closed],
];

function stepsHtml(b) {
  return `<ol class="bk-steps" aria-label="Progress">${STEPS.map((s, i) => {
    const now = i === b.step && !b.stopped;
    const cls = i < b.step ? "is-done" : now ? "is-now" : "";
    const sr = i < b.step ? " (done)" : now ? " (now)" : "";
    return `<li class="${cls}"${now ? ' aria-current="step"' : ""}><span>${s}</span><span class="sr-only">${sr}</span></li>`;
  }).join("")}</ol>`;
}

function cardHtml(b) {
  const c = b.card;
  const pill = b.draft ? `<span class="bk-pill">Draft</span>` : b.closed ? `<span class="bk-pill">Closed</span>` : b.needs ? `<span class="bk-pill bk-pill--need">Needs you</span>` : "";
  const lead = b.lead ? LEADS[b.lead] : null;
  const href = b.draft ? null : `/black/brief.html?id=${encodeURIComponent(b.id)}`;
  const title = href ? `<a href="${href}">${esc(b.title)}</a>` : esc(b.title);
  const primary = c.primary.button
    ? `<button type="button" class="bk-btn bk-btn--ghost" data-continue>${esc(c.primary.label)}</button>`
    : `<a class="bk-btn${c.primary.ghost ? " bk-btn--ghost" : ""}" href="${c.primary.href}">${esc(c.primary.label)}</a>`;
  return `<li class="bk-card" data-id="${esc(b.id)}">
    <div class="bk-card__top">
      <div class="bk-card__copy">
        <div class="bk-card__title"><h2>${title}</h2>${pill}</div>
        <p class="bk-card__meta">${c.meta.map((m) => `<span>${esc(m)}</span>`).join("")}</p>
      </div>
      ${c.side ? `<p class="bk-card__side">${esc(c.side)}</p>` : ""}
    </div>
    ${stepsHtml(b)}
    <div class="bk-next">
      <div class="bk-next__lead">${lead ? `<span class="bk-avatar" aria-hidden="true">${lead.initials}</span>` : ""}<p>${esc(c.note)}</p></div>
      ${c.decline ? `<a class="bk-link-danger" href="${c.decline.href}">Decline<span class="sr-only"> the quote for ${esc(b.title)}</span></a>` : ""}
      ${primary}
    </div>
  </li>`;
}

/* ---------- the form (drawer) ---------- */
const FIELDS = ["title", "seniority", "reportsTo", "location", "salary", "deadline", "bring"];
const REQUIRED = {
  title: ["f-title", "e-title"],
  seniority: ["f-seniority", "e-seniority"],
  location: ["f-location", "e-location"],
  salary: ["f-salary", "e-salary"],
  bring: ["f-bring", "e-bring"],
};

export function initBriefs() {
  const list = $("[data-list]");
  const tabs = $(".bk-tabs__list");
  const sortSel = $("[data-sort]");
  let tab = "all";

  function render() {
    const briefs = allBriefs();
    const none = briefs.length === 0;
    $("[data-tabs]").hidden = none;
    $("[data-top-new]").hidden = none;
    $("[data-empty]").hidden = !none;
    $("[data-foot]").hidden = none;
    list.hidden = none;
    document.querySelector(".bk-main").classList.toggle("bk-main--empty", none);
    if (none) return;

    tabs.innerHTML = TABS.map(([k, label, f]) => {
      const on = k === tab;
      return `<button type="button" role="tab" class="bk-tab" id="bk-tab-${k}" aria-selected="${on}" tabindex="${on ? 0 : -1}" data-tab="${k}">${label}<span class="bk-tab__n">${briefs.filter(f).length}</span></button>`;
    }).join("");
    const f = TABS.find(([k]) => k === tab)[2];
    let shown = briefs.filter(f);
    if (sortSel.value === "oldest") shown = [...shown].reverse();
    if (sortSel.value === "needs") shown = [...shown].sort((a, b) => (b.needs ? 1 : 0) - (a.needs ? 1 : 0));
    list.setAttribute("aria-labelledby", `bk-tab-${tab}`);
    list.innerHTML = shown.map(cardHtml).join("") || `<li class="bk-card"><p class="bk-card__meta">Nothing here yet.</p></li>`;
  }

  tabs.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (!t) return;
    tab = t.dataset.tab;
    render();
    $(`#bk-tab-${tab}`).focus();
  });
  tabs.addEventListener("keydown", (e) => {
    const keys = TABS.map(([k]) => k);
    const i = keys.indexOf(tab);
    const next = e.key === "ArrowRight" ? (i + 1) % keys.length : e.key === "ArrowLeft" ? (i + keys.length - 1) % keys.length : e.key === "Home" ? 0 : e.key === "End" ? keys.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    tab = keys[next];
    render();
    $(`#bk-tab-${tab}`).focus();
  });
  sortSel.addEventListener("change", render);
  list.addEventListener("click", (e) => e.target.closest("[data-continue]") && openForm({ fromDraft: true }));
  document.querySelectorAll("[data-new]").forEach((b) => b.addEventListener("click", () => openForm({})));

  /* ---------- drawer ---------- */
  const dlg = $("#bk-brief");
  const form = $("[data-form]");
  const sel = $("#f-seniority");
  sel.innerHTML = `<option value="">Choose a seniority</option>` + SENIORITY.map((s) => `<option>${esc(s)}</option>`).join("");
  $("[data-conf]").innerHTML = CONFIDENTIALITY.map((o) => `<label class="bk-opt"><input type="radio" name="confidentiality" value="${o.id}" /><span class="bk-opt__radio" aria-hidden="true"></span><span><strong>${esc(o.label)}</strong><small>${esc(o.hint)}</small></span></label>`).join("");

  const dateBtn = $("[data-date-btn]");
  const dateIn = $("[data-date]");
  dateIn.min = isoOf(TODAY);
  const syncDate = () => {
    dateBtn.textContent = dateIn.value ? fmtBy(dateIn.value) : "Choose a date";
    dateBtn.classList.toggle("is-empty", !dateIn.value);
  };
  dateBtn.addEventListener("click", () => { try { dateIn.showPicker(); } catch { dateIn.focus(); } });
  dateIn.addEventListener("change", syncDate);

  /* job description */
  const jdBox = $("[data-jd]");
  const jdIn = $("[data-jd-input]");
  let jd = null; // { name, size, file?, sample? }
  const size = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
  function drawJd() {
    if (!jd) {
      jdBox.innerHTML = `<div class="bk-file bk-file--drop" data-drop><div><p class="bk-file__name" style="color:#14141f;font-size:15px">Drop a PDF here</p><p class="bk-file__hint">PDF, up to 10 MB</p></div><button type="button" class="bk-btn bk-btn--line" data-choose style="min-height:44px">Choose file</button></div>`;
    } else {
      jdBox.innerHTML = `<div class="bk-file"><span class="bk-file__icon"><img src="/assets/black/f1/pdf.svg" width="22" height="22" alt="" /></span><div class="bk-file__info"><p class="bk-file__name">${esc(jd.name)}</p><p class="bk-file__meta"><span>${esc(jd.size)}</span><span class="bk-file__ok"><img src="/assets/black/f1/tick.svg" width="16" height="16" alt="" />Uploaded</span></p></div><div class="bk-file__actions"><button type="button" class="bk-btn bk-btn--line" data-view ${jd.file ? "" : "data-parked"}>View<span class="sr-only"> ${esc(jd.name)}</span></button><button type="button" class="bk-btn bk-btn--line" data-choose>Replace<span class="sr-only"> ${esc(jd.name)}</span></button></div></div>`;
    }
  }
  function takeFile(f) {
    const err = $("#e-jd");
    if (!f) return;
    if (!/\.pdf$/i.test(f.name) || f.size > 10 * 1024 * 1024) { err.hidden = false; return; }
    err.hidden = true;
    jd = { name: f.name, size: size(f.size), file: f };
    drawJd();
    $("[data-choose]", jdBox)?.focus();
  }
  jdBox.addEventListener("click", (e) => {
    if (e.target.closest("[data-choose]")) jdIn.click();
    const v = e.target.closest("[data-view]");
    if (v && jd?.file) window.open(URL.createObjectURL(jd.file), "_blank", "noopener");
  });
  jdIn.addEventListener("change", () => { takeFile(jdIn.files[0]); jdIn.value = ""; });
  jdBox.addEventListener("dragover", (e) => { const d = e.target.closest("[data-drop]"); if (d) { e.preventDefault(); d.classList.add("is-over"); } });
  jdBox.addEventListener("dragleave", (e) => e.target.closest("[data-drop]")?.classList.remove("is-over"));
  jdBox.addEventListener("drop", (e) => { const d = e.target.closest("[data-drop]"); if (!d) return; e.preventDefault(); d.classList.remove("is-over"); takeFile(e.dataTransfer.files[0]); });

  function setErr(name, on) {
    const [fid, eid] = REQUIRED[name];
    $(`#${eid}`).hidden = !on;
    const el = $(`#${fid}`);
    if (on) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
  }
  function confErr(on) { $("#e-conf").hidden = !on; }
  Object.keys(REQUIRED).forEach((n) => {
    const el = $(`#${REQUIRED[n][0]}`);
    el.addEventListener("input", () => el.value.trim() && setErr(n, false));
    el.addEventListener("change", () => el.value.trim() && setErr(n, false));
  });
  form.addEventListener("change", (e) => e.target.name === "confidentiality" && confErr(false));

  function values() {
    const v = {};
    FIELDS.forEach((n) => (v[n] = form.elements[n].value.trim()));
    v.confidentiality = form.elements.confidentiality.value || "";
    v.replacement = form.elements.replacement.value || "";
    return v;
  }
  function fill(v, withJd) {
    FIELDS.forEach((n) => (form.elements[n].value = v[n] || ""));
    form.elements.confidentiality.value = v.confidentiality || "";
    form.elements.replacement.value = v.replacement || "";
    syncDate();
    if (withJd !== undefined) { jd = withJd; drawJd(); }
  }
  function clearErrors() { Object.keys(REQUIRED).forEach((n) => setErr(n, false)); confErr(false); $("#e-jd").hidden = true; }
  function validate() {
    const v = values();
    let first = null;
    Object.keys(REQUIRED).forEach((n) => {
      const bad = !v[n];
      setErr(n, bad);
      if (bad && !first) first = $(`#${REQUIRED[n][0]}`);
    });
    confErr(!v.confidentiality);
    if (!v.confidentiality && !first) first = form.querySelector('input[name="confidentiality"]');
    first?.focus();
    return !first;
  }

  function openForm({ fromDraft, fillMode }) {
    clearErrors();
    form.reset();
    jd = null;
    fill({}, null);
    const acc = loadAccount();
    if (fromDraft && acc.draft) fill(acc.draft.fields || {}, acc.draft.jdName ? { name: acc.draft.jdName, size: acc.draft.jdSize || "", sample: true } : null);
    if (fillMode) {
      const s = SAMPLE_FORM;
      fill(fillMode === "missing" ? { ...s, title: "", salary: "" } : s, s.jd);
      if (fillMode === "missing") validate();
    }
    dlg.showModal();
    if (!fillMode) $("#f-title").focus();
  }
  $("[data-close]", dlg).addEventListener("click", () => dlg.close());

  $("[data-save-draft]").addEventListener("click", () => {
    const v = values();
    saveAccount({ none: false, draft: { edited: isoOf(TODAY), fields: v, jdName: jd?.name, jdSize: jd?.size } });
    dlg.close();
    render();
    toast({ title: "Draft saved", text: "Pick it up from Your briefs any time." });
  });

  const sent = $("#bk-sent");
  const ordinal = (n) => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]);
  const callBy = () => {
    const d = TODAY;
    const wd = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(d);
    const mo = new Intl.DateTimeFormat("en-GB", { month: "long" }).format(d);
    return `${wd}, ${mo} ${ordinal(d.getDate())}`;
  };
  function showSent(b) {
    $("[data-sent-text]").textContent = `You will receive a phone call by 5pm on ${callBy()}. During this call, we will provide you with a fixed quote based on your requirements.`;
    $("[data-sent-view]").href = `/black/brief.html?id=${encodeURIComponent(b.id)}`;
    sent.showModal();
    $("[data-sent-view]").focus();
  }
  sent.addEventListener("click", (e) => e.target.closest("[data-close-sent]") && sent.close());

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validate()) return;
    const v = values();
    const acc = loadAccount();
    const n = (acc.sent || []).length + 1;
    const level = CONFIDENTIALITY.find((o) => o.id === v.confidentiality);
    const b = {
      id: `BLK-2612-${String(n).padStart(3, "0")}`, title: v.title, level: level.label, location: v.location,
      step: 0, lead: "DE", sentOn: isoOf(TODAY), fields: v, jdName: jd?.name,
      card: {
        meta: [`BLK-2612-${String(n).padStart(3, "0")}`, `${level.label === "Standard" ? "Standard" : level.label === "Discreet" ? "Discreet" : "Strictly confidential"} search`, v.location],
        side: "Brief received",
        note: "Damilola has your brief and will call you about a fixed quote.",
        primary: { label: "View brief", href: `/black/brief.html?id=BLK-2612-${String(n).padStart(3, "0")}`, ghost: true },
      },
    };
    saveAccount({ none: false, sent: [b, ...(acc.sent || [])], draft: null });
    dlg.close();
    tab = "all";
    render();
    showSent(b);
  });

  render();

  /* preview flags */
  const q = new URLSearchParams(location.search);
  if (q.has("new")) openForm({ fillMode: q.get("fill") || "" });
  if (q.has("sent")) showSent({ id: BRIEFS[2].id });

  addPicker([
    ["default", "J15-05 Your briefs", "/black/briefs.html?black=default"],
    ["draft", "J15-05b With a draft", "/black/briefs.html?black=draft"],
    ["empty", "J15-05a No briefs yet", "/black/briefs.html?black=empty"],
    ["form", "J15-01 Request a briefing (filled)", "/black/briefs.html?black=default&new&fill=ok"],
    ["missing", "J15-01a Missing details", "/black/briefs.html?black=default&new&fill=missing"],
    ["sent", "Brief sent", "/black/briefs.html?black=default&sent"],
  ], loadAccount().frame);
}
