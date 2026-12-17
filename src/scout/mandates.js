/**
 * S2 MANDATES (Figma section 6760:7738) and S3 REFER A CANDIDATE (6760:8684)
 *
 *   S2-01  mandates              /scout/mandates.html?scout=active (Senior Treasury Analyst open)
 *   S2-01a full brief            …&brief=full ("Read the full brief")
 *   S2-01b you referred          ?scout=referred
 *   S2-02  mandate closed        ?scout=closed&tab=closed
 *   S2-03  no open mandates      ?scout=empty
 *   S3-01  refer a candidate     …&refer (the side panel; fields start empty)
 *   S3-03  contact details blocked  a phone number or email in "Why they fit"
 *   S3-02  referral sent (toast) after Submit referral
 * ?id=<mandate> picks a mandate, ?tab=open|referred|closed a tab.
 * Referrals are saved in the account (key `referrals`); the employer only sees
 * a referral after the candidate agrees, so nothing goes to the employer side.
 */
import { nowTime } from "./referral-model.js";
import { loadAccount, saveAccount, referrals, isApproved, status } from "./account.js";
import { TODAY, OTHER_SCOUTS_REFERRALS } from "./data.js";
import { esc, addPicker, showPicker, fmt, naira, first, timeLeft, elapsed, mandates, reduce } from "./shell.js";

export const MANDATE_FRAMES = [
  ["s2-01", "S2-01 Mandates", "/scout/mandates.html?scout=active&id=treasury"],
  ["s2-01a", "S2-01a Mandates · full brief", "/scout/mandates.html?scout=active&id=treasury&brief=full"],
  ["s2-01b", "S2-01b Mandate · you referred", "/scout/mandates.html?scout=referred&id=treasury"],
  ["s2-02", "S2-02 Mandate closed", "/scout/mandates.html?scout=closed&tab=closed&id=treasury"],
  ["s2-03", "S2-03 Mandates · empty", "/scout/mandates.html?scout=empty"],
  ["s3-01", "S3-01 Refer a candidate", "/scout/mandates.html?scout=active&id=treasury&refer"],
  ["s3-03", "S3-03 Refer · contact details blocked", "/scout/mandates.html?scout=active&id=treasury&refer"],
  ["s3-02", "S3-02 Referral sent (toast)", "/scout/mandates.html?scout=referred&id=treasury&sent=chinedu"],
  ["s6-01", "S6-01 Duplicate referral", "/scout/mandates.html?scout=active&id=treasury&refer&dup"],
];

const params = new URLSearchParams(location.search);
const $ = (s, root = document) => root.querySelector(s);
const PRON = {
  he: { him: "him", he: "he", his: "his", does: "does", is: "is" },
  she: { him: "her", he: "she", his: "her", does: "does", is: "is" },
  they: { him: "them", he: "they", his: "their", does: "do", is: "are" },
};
const pr = (r) => PRON[r?.pron] || PRON.they;
const STATUS = {
  consent: (r) => `Waiting for ${pr(r).his} consent`,
  review: () => "We’re checking details",
  presented: () => "With the client",
  interviewing: () => "Interviewing",
  hired: (r) => `Hired, starts ${fmt(r.starts)}`,
  notselected: () => "Not selected",
  notfit: () => "Not taken forward",
  declined: () => "Declined",
  expired: () => "Consent link expired",
  withdrawn: () => "Withdrawn",
};
const ADD = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M15 11.7V9.2h-2.5V7.5H15V5h1.7v2.5h2.5v1.7h-2.5v2.5zM7.5 10a3.2 3.2 0 0 1-2.4-1 3.2 3.2 0 0 1-1-2.4c0-.9.4-1.7 1-2.3a3.2 3.2 0 0 1 2.4-1c.9 0 1.7.3 2.3 1 .7.6 1 1.4 1 2.3 0 1-.3 1.8-1 2.4a3.2 3.2 0 0 1-2.3 1zM.8 16.7v-2.4c0-.4.1-.9.4-1.3.2-.4.6-.7 1-.9a12.4 12.4 0 0 1 10.6 0c.4.2.8.5 1 .9.3.4.4.9.4 1.3v2.4zm1.7-1.7h10v-.7l-.1-.4-.3-.3a10.7 10.7 0 0 0-9.2 0l-.3.3-.1.4zm5-6.7c.4 0 .8-.1 1.1-.5.4-.3.5-.7.5-1.2s-.1-.8-.5-1.1a1.6 1.6 0 0 0-1.1-.5c-.5 0-.9.1-1.2.5-.3.3-.5.7-.5 1.1 0 .5.2.9.5 1.2.3.4.7.5 1.2.5z" fill="currentColor" /></svg>';
const INBOX = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2.5" /><path d="M4 13.5h4.5l1 2h5l1-2H20" /></svg>';

export function initMandates() {
  let tab = ["open", "referred", "closed"].includes(params.get("tab")) ? params.get("tab") : "open";
  let current = params.get("id");
  let full = params.get("brief") === "full";
  let sort = "closing";
  const tabsEl = $("[data-tabs]");
  const listEl = $("[data-list]");
  const briefEl = $("[data-brief]");

  const mine = (m) => referrals().filter((r) => r.mandate === m.id);
  function inTab(t) {
    const all = mandates();
    if (t === "open") return all.filter((m) => !m.closed);
    if (t === "closed") return all.filter((m) => m.closed);
    return all.filter((m) => mine(m).length);
  }
  const tabCount = (t) => (t === "referred" ? referrals().filter((r) => mandates().some((m) => m.id === r.mandate)).length : inTab(t).length);
  function sorted(list) {
    const by = {
      closing: (a, b) => (a.closed || a.closes).localeCompare(b.closed || b.closes) * (tab === "closed" ? -1 : 1),
      bounty: (a, b) => b.bounty - a.bounty,
      newest: (a, b) => b.posted.localeCompare(a.posted),
    };
    return [...list].sort(by[sort]);
  }

  /* ---------- tabs ---------- */
  function drawTabs() {
    tabsEl.innerHTML = [["open", "Open"], ["referred", "Referred"], ["closed", "Closed"]].map(([k, label]) =>
      `<button type="button" role="tab" id="sc-tab-${k}" class="sc-tab" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}" data-tab="${k}">${label}<span class="sc-tab__n">${tabCount(k)}</span></button>`).join("");
    $("[data-panel]").setAttribute("aria-labelledby", `sc-tab-${tab}`);
  }
  tabsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b || b.dataset.tab === tab) return;
    tab = b.dataset.tab;
    current = null;
    full = false;
    draw();
    $(`[data-tab="${tab}"]`).focus();
  });
  tabsEl.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const keys = ["open", "referred", "closed"];
    let i = keys.indexOf(tab);
    i = e.key === "Home" ? 0 : e.key === "End" ? 2 : (i + (e.key === "ArrowRight" ? 1 : 2)) % 3;
    e.preventDefault();
    $(`[data-tab="${keys[i]}"]`).click();
  });
  $("[data-sort]").addEventListener("change", (e) => {
    sort = e.target.value;
    drawList();
  });

  /* ---------- the list ---------- */
  function cardRight(m) {
    const n = mine(m).length;
    if (n) return `${n} from you`;
    const total = m.referrals;
    if (!total) return m.closed ? "No referrals" : "No referrals yet, be first";
    return total >= 3 ? `${total} referrals in` : `${total} referral${total === 1 ? "" : "s"}`;
  }
  /* how much of the posting window had gone (at closing, for closed ones) */
  const gone = (m) => {
    if (!m.closed) return elapsed(m);
    const t = (s) => new Date(s.length === 10 ? `${s}T12:00` : s);
    return Math.min(1, (t(m.closed) - t(m.posted)) / (t(m.closes) - t(m.posted)));
  };
  function drawList() {
    const list = sorted(inTab(tab));
    const pick = list.find((m) => m.id === current) || (matchMedia("(max-width: 900px)").matches && !current ? null : list[0]);
    current = pick?.id || null;
    if (!list.length) {
      listEl.hidden = true;
      $("[data-panel]").classList.add("is-empty");
      const t = {
        open: [isApproved() ? "No open mandates right now" : "Mandates open when you’re approved", isApproved() ? "New roles show up here as clients post them. Your referrals stay in Referrals." : "We check every scout before they can see any mandate."],
        referred: ["No referrals yet", "Pick an open mandate and refer someone you know."],
        closed: ["No closed mandates", "Mandates you referred to show here once they close."],
      }[tab];
      briefEl.innerHTML = `<div class="em-md-empty sc-md-empty"><h2 class="em-md-empty__head">${{ open: "Open mandates", referred: "Your referrals", closed: "Closed mandates" }[tab]}</h2><div class="em-md-empty__body"><span class="em-md-empty__icon sc-md-empty__icon">${INBOX}</span><p class="em-md-empty__title">${t[0]}</p><p class="em-md-empty__text">${t[1]}</p></div></div>`;
      return;
    }
    listEl.hidden = false;
    $("[data-panel]").classList.remove("is-empty");
    listEl.innerHTML = list.map((m) => {
      const hot = !m.closed && (new Date(m.closes) - new Date("2026-12-16T10:00")) < 3 * 86400000;
      return `<li><button type="button" class="sc-mcard${m.id === current ? " is-on" : ""}${hot ? " is-hot" : ""}" aria-pressed="${m.id === current}" data-pick="${m.id}">
        <span class="sc-mcard__top"><span class="sc-mcard__bounty">${naira(m.bounty)}</span>${m.top && !m.closed ? '<span class="sc-mcard__tag">Top bounty</span>' : ""}</span>
        <span class="sc-mcard__role">${esc(m.role)}</span>
        <span class="sc-mcard__where">${esc(m.seenAs)} · ${esc(m.area)}</span>
        <span class="sc-mcard__meta"><span class="sc-mcard__left">${m.closed ? `Closed ${fmt(m.closed)}` : timeLeft(m)}</span><span class="sc-mcard__refs">${cardRight(m)}</span></span>
        <span class="sc-bar" aria-hidden="true"><i style="width:${Math.round(gone(m) * 100)}%"></i></span>
      </button></li>`;
    }).join("");
    drawBrief(pick);
  }
  listEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    current = b.dataset.pick;
    full = false;
    listEl.querySelectorAll("[data-pick]").forEach((x) => {
      x.classList.toggle("is-on", x === b);
      x.setAttribute("aria-pressed", String(x === b));
    });
    drawBrief(mandates().find((m) => m.id === current), true);
    history.replaceState(null, "", `?id=${current}${tab !== "open" ? `&tab=${tab}` : ""}`);
    if (matchMedia("(max-width: 900px)").matches) briefEl.scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
  });

  /* ---------- the brief ---------- */
  function drawBrief(m, animate) {
    if (!m) { briefEl.innerHTML = ""; briefEl.hidden = true; return; }
    briefEl.hidden = false;
    const refs = mine(m);
    const latest = refs.filter((r) => ["consent", "review", "presented", "interviewing"].includes(r.status)).at(-1);
    const total = m.referrals + refs.filter((r) => r.added).length;
    const right = m.closed
      ? `${total} referrals in${m.id === "treasury" ? ", still in review" : ""}${refs.length ? ` · ${refs.length} from you` : ""}`
      : `${total} referral${total === 1 ? "" : "s"} in${refs.length ? ` · ${refs.length} from you` : ""}`;
    const sections = [["About the role", `<p>${esc(m.about)}</p>`], ["Must have", ul(m.must)], ...(m.more || []).map(([h, items]) => [h, ul(items)])];
    const shown = full ? sections : sections.slice(0, 2);
    const hidden = sections.length - 2;
    const yours = refs.length
      ? `<ul class="sc-brief__yours" role="list">${(latest ? [latest] : refs).map((r) => `<li><strong>Your referral: ${esc(r.name)}</strong> · ${STATUS[r.status](r)} <a href="/scout/referral.html?id=${r.id}">View referral<span class="sr-only">: ${esc(r.name)}</span></a></li>`).join("")}</ul>`
      : "";
    const susp = ["suspended", "appealed", "denied"].includes(loadAccount().suspension); /* S7: no new referrals (no frame) */
    const action = susp
      ? `<button type="button" class="sc-brief__refer" disabled>${ADD}Referrals are paused</button><p class="sc-brief__note">You can’t refer anyone while your account is suspended.</p>`
      : m.closed
      ? `<button type="button" class="sc-brief__refer" disabled>${ADD}Closed to new referrals</button><p class="sc-brief__note">Referrals you already sent still count.</p>`
      : `<button type="button" class="sc-brief__refer" data-refer-open>${ADD}${refs.length ? "Refer another candidate" : `Refer a candidate &amp; earn ${naira(m.bounty)}`}</button>`;
    briefEl.innerHTML = `<header class="sc-brief__hero">
        <h2 class="sc-brief__role" tabindex="-1">${esc(m.role)}</h2>
        <p class="sc-brief__sub">${esc(m.seenAs)}, ${esc(m.place)} • Salary ${esc(m.salary)}</p>
        <p class="sc-brief__meta"><span>${m.closed ? `Closed ${fmt(m.closed)}` : timeLeft(m)}</span><span>${right}</span></p>
        <span class="sc-brief__bar" aria-hidden="true"><i style="width:${m.closed ? 0 : Math.round((1 - elapsed(m)) * 60)}%"></i></span>
        ${yours}${action}
      </header>
      <div class="sc-brief__body">
        ${shown.map(([h, html]) => `<section class="sc-brief__sec"><h3>${h}</h3>${html}</section>`).join("")}
        ${hidden > 0 ? `<p class="sc-brief__more"><button type="button" class="sc-brief__toggle" aria-expanded="${full}" data-full>${full ? "Show less" : "Read the full brief"}</button>${full ? "" : ` · ${hidden} more sections`}</p>` : ""}
      </div>`;
    if (animate && !reduce()) briefEl.animate([{ opacity: 0.4, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" });
  }
  const ul = (items) => `<ul class="sc-brief__ul">${items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
  briefEl.addEventListener("click", (e) => {
    if (e.target.closest("[data-full]")) {
      full = !full;
      drawBrief(mandates().find((m) => m.id === current));
      $("[data-full]").focus();
    }
    if (e.target.closest("[data-refer-open]")) openRefer(mandates().find((m) => m.id === current), e.target.closest("[data-refer-open]"));
  });

  function draw() {
    drawTabs();
    drawList();
  }

  /* ---------- S3 refer a candidate ---------- */
  const dlg = $("[data-refer]");
  const form = $("[data-refer-form]");
  const send = $("[data-refer-send]");
  const noteErr = $("[data-note-err]");
  const dupErr = $("[data-dup-err]");
  let noteBad = false;
  let dupBad = false;
  const ALERT = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="8.5" fill="#b42318" /><path d="M10 5.5v5.5M10 13.5v1" stroke="#fff" stroke-width="2" stroke-linecap="round" /></svg>';
  let opener = null;
  let target = null;
  const PHONE = /(\+?234|0)[\s-]?[789][01]\d([\s-]?\d){7}/;
  const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;

  function personal() {
    const name = first(form.name.value);
    $("[data-consent-line]").textContent = `I confirm that ${name || "the candidate"} has agreed to be referred for this role.`;
    $("[data-refer-if]").textContent = name ? `if ${name} is hired` : "if they’re hired";
  }
  function checkNote() {
    const v = form.note.value;
    const bad = PHONE.test(v) ? "phone number" : EMAIL.test(v) ? "email address" : "";
    const name = first(form.name.value) || "the candidate";
    noteErr.hidden = !bad;
    noteErr.innerHTML = bad ? `${ALERT}Remove the ${bad} to send. We share ${esc(name)}’s contact details only after they agree.` : "";
    form.note.closest(".sc-field").classList.toggle("is-invalid", !!bad);
    form.note.toggleAttribute("aria-invalid", !!bad);
    noteBad = !!bad;
    send.disabled = noteBad || dupBad;
    return !bad;
  }
  /* S6: the same person already referred for this role, by another scout (theirs counts) or by you */
  function checkDup() {
    const email = form.email.value.trim().toLowerCase();
    const nm = form.name.value.trim().replace(/\s+/g, " ").toLowerCase();
    const same = (o) => o.mandate === target?.id && ((email && String(o.email || "").toLowerCase() === email) || (nm && o.name.toLowerCase() === nm));
    const other = OTHER_SCOUTS_REFERRALS.find(same);
    const mine = !other && referrals().find((r) => same(r) && r.status !== "withdrawn" && r.status !== "declined" && r.status !== "expired");
    const hit = other || mine;
    const viaEmail = hit && email && String(hit.email || "").toLowerCase() === email;
    dupBad = !!hit;
    dupErr.hidden = !hit;
    if (hit) {
      const p = PRON[hit.pron] || PRON.they;
      dupErr.innerHTML = other
        ? `${ALERT}${esc(hit.name)} has already been referred for this role. Another scout referred ${p.him} first, so their referral counts.`
        : `${ALERT}<span>You already referred ${esc(hit.name)} for this role. <a href="/scout/referral.html?id=${hit.id}">View referral</a></span>`;
    } else dupErr.innerHTML = "";
    [form.email, form.name].forEach((i) => {
      const on = !!hit && (i === form.email ? viaEmail : !viaEmail);
      i.closest(".sc-field").classList.toggle("is-invalid", on);
      i.toggleAttribute("aria-invalid", on);
      if (on) i.setAttribute("aria-describedby", "sc-dup-err"); else i.removeAttribute("aria-describedby");
    });
    send.disabled = noteBad || dupBad;
    return !hit;
  }
  function openRefer(m, from) {
    target = m;
    opener = from;
    form.reset();
    form.querySelectorAll(".is-invalid").forEach((f) => f.classList.remove("is-invalid"));
    form.querySelectorAll("[data-err]").forEach((e) => (e.hidden = true));
    form.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    $("[data-refer-sub]").textContent = `${m.role} · ${m.seenAs} · ${naira(m.bounty)} bounty`;
    $("[data-refer-bounty]").textContent = `${naira(m.bounty)} bounty`;
    noteErr.hidden = true;
    dupErr.hidden = true;
    noteBad = dupBad = false;
    send.disabled = false;
    personal();
    dlg.showModal();
    form.name.focus();
  }
  function closeRefer() {
    if (!dlg.open) return;
    const done = () => {
      dlg.close();
      dlg.classList.remove("is-leaving");
      opener?.isConnected ? opener.focus() : $("[data-refer-open]")?.focus();
    };
    if (reduce()) return done();
    dlg.classList.add("is-leaving");
    setTimeout(done, 200);
  }
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); closeRefer(); });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest("[data-refer-close]")) closeRefer();
  });
  form.addEventListener("input", (e) => {
    if (e.target === form.name) personal();
    if (e.target === form.note || e.target === form.name) checkNote();
    const f = e.target.closest(".sc-field");
    if (f && e.target !== form.note && f.classList.contains("is-invalid") && e.target.value.trim()) {
      f.classList.remove("is-invalid");
      f.querySelector("[data-err]").hidden = true;
      e.target.removeAttribute("aria-invalid");
    }
    if (e.target === form.consent) form.consent.closest(".sc-consent").classList.remove("is-invalid");
    if (e.target === form.name || e.target === form.email) checkDup();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!checkNote()) return form.note.focus();
    if (!checkDup()) return (dupErr.closest("fieldset").querySelector(".is-invalid input") || form.email).focus();
    const bad = [];
    form.querySelectorAll("input[required]:not([type=checkbox])").forEach((i) => {
      const ok = i.type === "email" ? EMAIL.test(i.value.trim()) : i.value.trim() !== "";
      const f = i.closest(".sc-field");
      f.classList.toggle("is-invalid", !ok);
      f.querySelector("[data-err]").hidden = ok;
      i.toggleAttribute("aria-invalid", !ok);
      if (!ok) bad.push(i);
    });
    if (!form.consent.checked) {
      form.consent.closest(".sc-consent").classList.add("is-invalid");
      bad.push(form.consent);
    }
    if (bad.length) return bad[0].focus();
    const name = form.name.value.trim().replace(/\s+/g, " ");
    const ref = {
      id: `r${Date.now()}`, mandate: target.id, name, pron: "they", sent: TODAY, updated: TODAY, status: "consent", added: true,
      role: target.role, bounty: target.bounty, ref: `RF-2612-${String(400 + referrals().length).padStart(4, "0")}`, sentAt: nowTime(),
      email: form.email.value.trim(), phone: form.phone.value.trim(), current: form.current.value.trim(), link: form.link.value.trim(), note: form.note.value.trim(),
    };
    send.classList.add("is-busy");
    send.disabled = true;
    setTimeout(() => {
      send.classList.remove("is-busy");
      saveAccount({ referrals: [...referrals(), ref] });
      opener = null;
      closeRefer();
      current = target.id;
      draw();
      $("[data-refer-open]")?.focus();
      sentToast(ref);
    }, reduce() ? 0 : 600);
  });

  /* ---------- S3-02 toast ---------- */
  const toastEl = $("[data-sc-toast]");
  let toastTimer;
  function sentToast(r) {
    toastEl.innerHTML = `<svg class="sc-toast__icon" viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="8.3" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M6.5 10.2l2.3 2.3 4.7-4.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg><span class="sc-toast__copy"><strong>Sent to ${esc(first(r.name))} for consent</strong><span>We’ll tell you when ${pr(r).he} confirm${pr(r).he === "they" ? "" : "s"}.</span></span><a href="/scout/referral.html?id=${r.id}" class="sc-toast__link">View referral</a><button type="button" class="sc-toast__close" aria-label="Dismiss"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>`;
    toastEl.hidden = false;
    toastEl.querySelector(".sc-toast__close").addEventListener("click", () => (toastEl.hidden = true));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 8000);
  }

  draw();
  if (params.has("refer") && isApproved() && !["suspended", "appealed", "denied"].includes(loadAccount().suspension)) {
    const m = mandates().find((x) => x.id === current);
    if (m && !m.closed) openRefer(m, $("[data-refer-open]"));
    /* S6-01 preview only: Figma's sample candidate is already filled in. Nothing is prefilled otherwise. */
    if (params.has("dup") && showPicker() && dlg.open) {
      Object.entries({ name: "Samuel Eke", email: "samuel.eke@yahoo.com", phone: "0803 117 2290", current: "Treasury Analyst, commercial bank", link: "linkedin.com/in/samuel-eke", note: "Treasury analyst, 6 years. Strong on FX." }).forEach(([k, v]) => (form[k].value = v));
      form.consent.checked = true;
      personal();
      checkNote();
      checkDup();
    }
  }
  const sentId = params.get("sent");
  if (sentId) {
    const r = referrals().find((x) => x.id === sentId);
    if (r) sentToast(r);
  }
  if (showPicker()) {
    const acc = loadAccount();
    const now = params.has("dup") ? "s6-01" : params.has("refer") ? "s3-01" : sentId ? "s3-02" : full ? "s2-01a" : { referred: "s2-01b", closed: "s2-02", empty: "s2-03" }[acc.frame] || (status() === "approved" ? "s2-01" : "");
    addPicker(MANDATE_FRAMES, now);
  }
}
