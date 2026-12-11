/**
 * F8 the side panel for a verified section (P8-02 experience, P8-02b personal
 * details, P8-02c education, P8-02d credentials, P8-02e work authorisation,
 * P8-02f references) and P8-03a, the same panel while a change waits for
 * our team.
 *
 * Each opens on a copy of what employers see now (or of the version already
 * sent). "Send for checking" keeps the copy in home.pending; nothing employers
 * see changes. Cancel, the X, Esc or the backdrop drop the copy. Experience
 * and education reuse F2's role and qualification editors (build-work.js),
 * the headshot F2's crop dialog (build-photo.js).
 */
import { loadPro, savePro, normalPhone } from "./account.js";
import { esc, monthLabel, spanMonths, spanText, sortRoles, fileSize, dateLabel, COUNTRIES, NATIONALITIES, LANGUAGES, KNOW_HOW, NOW } from "./profile.js";
import { EMAIL_RE } from "../shared/auth-kit.js";
import { field, select, optionsHtml, yearOptions, monthOptions, dateSelects, chips, fileBox, takeFile, fileProblem, viewFile, dropFile, report, setNote, watchFields } from "./build-ui.js";
import { initWork } from "./build-work.js";
import { initPhoto } from "./build-photo.js";
import { SECTORS, GRADUATE, findTitle } from "./disciplines.js";
import { credentialsFor } from "./credentials.js";
import { ANSWER_DAY } from "./home-data.js";
import { FIELDS, TITLES, current, pendingVersion } from "./edit-data.js";

const $ = (s, root = document) => root.querySelector(s);
const TICK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>`;
const radios = (name, list, value) =>
  `<div class="pb-radios">${list.map(([v, t]) => `<label class="pb-radio"><input type="radio" name="${name}" value="${v}"${v === value ? " checked" : ""} /><span class="pb-radio__dot"></span><span>${esc(t)}</span></label>`).join("")}</div>`;

/* the part of a profile one section owns (files: only that section's) */
function slice(P, sec) {
  const out = {};
  for (const k of FIELDS[sec]) {
    if (k === "files") {
      const prefix = sec === "credentials" ? "cred-" : "qual-";
      out.files = Object.fromEntries(Object.entries(P.files || {}).filter(([key]) => key.startsWith(prefix) || (sec === "education" && key === "nysc")));
    } else if (P[k] !== undefined) out[k] = P[k];
  }
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function initEditPanel({ onDone }) {
  const panel = $("[data-edit-panel]");
  const form = $("[data-edit-form]", panel);
  const body = $("[data-edit-body]", panel);
  const titleEl = $("[data-edit-title]", panel);
  const subEl = $("[data-edit-sub]", panel);
  const waitBox = $("[data-edit-pending]", panel);
  const errorBox = $("[data-edit-error]", panel);
  const secondary = $("[data-edit-secondary]", panel);
  const primary = $("[data-edit-primary]", panel);
  const box = (sec) => $(`[data-sec="${sec}"]`, body);

  let sec = null;
  let mode = "edit"; /* "edit" or "pending" (P8-03a) */
  let draft = {};
  let opener = null;
  let tried = false;

  const ctx = {
    get P() {
      return draft;
    },
    get pro() {
      return loadPro();
    },
    save() {},
    changed() {},
    setTitle() {},
  };
  const work = initWork(ctx, { root: box("experience"), only: "roles" });
  const edu = initWork(ctx, { root: box("education"), only: "quals" });
  const photo = initPhoto(ctx);
  watchFields(form);

  const renewalDue = () => !loadPro().home?.renewal;

  /* ===================== personal details (P8-02b) ===================== */
  function drawPersonal() {
    $("[data-personal-names]", body).innerHTML = `<div class="pb-row">${field({ name: "first", label: "First name", value: draft.first || "", attrs: 'autocomplete="given-name"' })}${field({ name: "last", label: "Last name", value: draft.last || "", attrs: 'autocomplete="family-name"' })}</div>`;
    const cities = COUNTRIES[draft.country] || [];
    $("[data-personal-rest]", body).innerHTML = `
      <section class="pb-section" aria-labelledby="pe-based">
        <h3 class="pb-q" id="pe-based">Where are you based?</h3>
        <div class="pb-row">${select({ name: "city", label: "City", options: optionsHtml(cities.includes(draft.city) || !draft.city ? cities : [draft.city, ...cities], draft.city), value: draft.city || "" })}${select({ name: "country", label: "Country", options: optionsHtml(Object.keys(COUNTRIES), draft.country), value: draft.country || "" })}</div>
      </section>
      <section class="pb-section" aria-labelledby="pe-nat">
        <h3 class="pb-q" id="pe-nat">Nationality and languages</h3>
        ${select({ name: "nationality", label: "Nationality", options: optionsHtml(NATIONALITIES, draft.nationality), value: draft.nationality || "" })}
        <div class="bz-chips pb-chips" role="group" aria-label="Languages you speak" aria-describedby="pe-n-langs" data-langs></div>
        <p class="au-note is-error" id="pe-n-langs" hidden></p>
      </section>
      <fieldset class="pb-section" aria-describedby="pe-n-dob">
        <legend class="pb-q">Date of birth</legend>
        <div class="pb-row pb-row--date" role="group" aria-label="Date of birth">${dateSelects("dob", draft.dob || {})}</div>
        <p class="au-note is-error" id="pe-n-dob" hidden></p>
        <p class="pb-note"><img src="/assets/pro/i-lock.svg" width="18" height="18" alt="" />Hidden from employers. We only use it to confirm your identity.</p>
      </fieldset>`;
    drawLangs();
    photo.show();
  }
  function drawLangs() {
    const all = [...LANGUAGES, ...(draft.langs || []).filter((l) => !LANGUAGES.includes(l))];
    $("[data-langs]", body).innerHTML = `${chips(all, draft.langs || [])}<button type="button" class="bz-chip pb-chip-add" data-add-lang>+ Add language</button>`;
  }
  function checkPersonal(quiet) {
    const el = (n) => form.elements[n];
    const d = draft.dob || {};
    return report([
      [el("first"), draft.first ? "" : "Enter your first name"],
      [el("last"), draft.last ? "" : "Enter your last name"],
      [el("city"), draft.city ? "" : "Choose your city"],
      [el("country"), draft.country ? "" : "Choose your country"],
      [el("nationality"), draft.nationality ? "" : "Choose your nationality"],
      [$("[data-langs]", body), draft.langs?.length ? "" : "Pick at least one language you speak.", "pe-n-langs"],
      [el("dob-d").closest(".pb-row"), d.d && d.m && d.y ? "" : "Enter your full date of birth.", "pe-n-dob"],
    ], quiet);
  }

  /* ===================== credentials (P8-02d) ===================== */
  const professionOptions = (value) => `<option value=""></option>${[...SECTORS, GRADUATE]
    .map((s) => `<optgroup label="${esc(s.name)}">${s.titles.map((t) => `<option${t === value ? " selected" : ""}>${esc(t)}</option>`).join("")}</optgroup>`)
    .join("")}`;

  function drawCreds(focusSel) {
    const list = credentialsFor(draft.sector);
    const held = list.filter((c) => draft.creds?.[c.id]);
    const details = held
      .map((c) => {
        const s = draft.creds[c.id];
        const date = c.kind === "member"
          ? select({ name: `date-${c.id}`, label: c.dateLabel, options: yearOptions(s.date, NOW.y - 50, NOW.y), value: s.date || "" })
          : select({ name: `date-${c.id}`, label: c.dateLabel, options: monthOptions(s.date || "", { ahead: true }), value: s.date || "" });
        const renew = c.id === "ICAN" && renewalDue();
        return `<section class="pb-section" aria-labelledby="pe-cd-${c.id}">
            <h3 class="pb-q" id="pe-cd-${c.id}">${esc(c.id)} details</h3>
            <div class="pb-row">${field({ name: `num-${c.id}`, label: c.numLabel, value: s.number || "" })}${date}</div>
          </section>
          <section class="pb-section" aria-labelledby="pe-cc-${c.id}"${renew ? ` aria-describedby="pe-renew-${c.id}"` : ""}>
            <h3 class="pb-q" id="pe-cc-${c.id}">${esc(c.id)} certificate</h3>
            ${renew ? `<p class="pb-q-sub" id="pe-renew-${c.id}">Your membership expires on 31 December. Replace this with your renewed certificate.</p>` : ""}
            ${fileBox(`cred-${c.id}`, draft.files[`cred-${c.id}`], { label: `Upload your ${c.id} certificate` })}
            <p class="au-note is-error" id="pe-n-file-${c.id}" hidden></p>
          </section>`;
      })
      .join("");
    box("credentials").innerHTML = `
      ${select({ name: "profession", label: "Profession", options: professionOptions(draft.title), value: draft.title || "", hint: "Changing this changes the credentials below." })}
      <fieldset class="pb-section" aria-describedby="pe-n-creds">
        <legend class="pb-q">Which do you hold?</legend>
        <div class="pe-opts" data-cred-list>${list
          .map((c) => `<label class="pe-opt"><input type="checkbox" name="cred" value="${esc(c.id)}"${draft.creds?.[c.id] ? " checked" : ""} /><span class="pe-opt__box" aria-hidden="true">${TICK}</span><span class="pe-opt__copy"><span class="pe-opt__name">${esc(c.id)}</span>${c.full ? `<span class="pe-opt__full">${esc(c.full)}</span>` : ""}</span></label>`)
          .join("")}</div>
        <p class="au-note is-error" id="pe-n-creds" hidden></p>
      </fieldset>
      ${details}`;
    if (focusSel) $(focusSel, body)?.focus();
    if (tried) checkCreds(true);
  }
  function checkCreds(quiet) {
    const list = credentialsFor(draft.sector);
    const held = list.filter((c) => draft.creds?.[c.id]);
    const was = current(loadPro()).files["cred-ICAN"];
    const problems = [[form.elements.profession, draft.title ? "" : "Choose your profession"]];
    problems.push([$("[data-cred-list]", body), held.length || draft.sector === GRADUATE.name ? "" : "Pick at least one credential you hold.", "pe-n-creds"]);
    for (const c of held) {
      const s = draft.creds[c.id];
      const key = `cred-${c.id}`;
      const file = draft.files[key];
      let fileMsg = fileProblem(key) ? "Choose a PDF, JPG or PNG under 10 MB." : file ? "" : `Upload your ${c.id} certificate`;
      if (!fileMsg && c.id === "ICAN" && renewalDue() && was && same(file, was)) fileMsg = "Upload your renewed ICAN certificate. This one runs out on 31 December.";
      problems.push(
        [form.elements[`num-${c.id}`], s.number ? "" : `Enter your ${c.numLabel.toLowerCase()}`],
        [form.elements[`date-${c.id}`], s.date ? "" : c.kind === "member" ? `Choose the year (${c.dateLabel.toLowerCase()})` : "Choose when it expires"],
        [$(`[data-file-box="${key}"]`, body), fileMsg, `pe-n-file-${c.id}`],
      );
    }
    return report(problems, quiet);
  }

  /* ===================== work authorisation (P8-02e) ===================== */
  function drawAuth() {
    const no = draft.citizen === "no";
    box("auth").innerHTML = `
      <fieldset class="pb-section" aria-describedby="pe-n-citizen">
        <legend class="pb-q">Are you a Nigerian citizen?</legend>
        ${radios("citizen", [["yes", "Yes"], ["no", "No"]], draft.citizen)}
        <p class="au-note is-error" id="pe-n-citizen" hidden></p>
        ${no ? select({ name: "citizenship", label: "Citizenship", options: optionsHtml(NATIONALITIES.filter((n) => n !== "Nigerian"), draft.citizenship), value: draft.citizenship || "" }) : ""}
      </fieldset>
      ${no ? `<fieldset class="pb-section" aria-describedby="pe-n-permit">
        <legend class="pb-q">Can you work in Nigeria?</legend>
        ${radios("permit", [["yes", "Yes, I already have a permit"], ["sponsor", "Not yet, an employer would need to sponsor me"]], draft.permit)}
        <p class="au-note is-error" id="pe-n-permit" hidden></p>
      </fieldset>` : ""}
      <fieldset class="pb-section" aria-describedby="pe-q-off pe-n-offshore">
        <legend class="pb-q">Will you need documents for offshore or overseas postings?</legend>
        <p class="pb-q-sub" id="pe-q-off">For example a visa or a seaman’s book.</p>
        ${radios("offshore", [["yes", "Yes"], ["no", "No"]], draft.offshore)}
        <p class="au-note is-error" id="pe-n-offshore" hidden></p>
      </fieldset>`;
  }
  function checkAuth(quiet) {
    const group = (n) => $(`[name="${n}"]`, body)?.closest(".pb-radios");
    const list = [[group("citizen"), draft.citizen ? "" : "Tell us if you’re a Nigerian citizen.", "pe-n-citizen"]];
    if (draft.citizen === "no") {
      list.push([form.elements.citizenship, draft.citizenship ? "" : "Choose your citizenship."], [group("permit"), draft.permit ? "" : "Tell us if you can work in Nigeria.", "pe-n-permit"]);
    }
    list.push([group("offshore"), draft.offshore ? "" : "Choose yes or no.", "pe-n-offshore"]);
    return report(list, quiet);
  }

  /* ===================== references (P8-02f) ===================== */
  function drawRefs() {
    box("references").innerHTML = `<section class="pb-section" aria-labelledby="pe-refs"><h3 class="pb-q" id="pe-refs">Your referees</h3><div class="pb-refs">${[0, 1]
      .map((i) => {
        const r = draft.refs[i] || {};
        return `<div class="pb-ref" role="group" aria-labelledby="pe-ref-${i}">
          <h4 class="pb-ref__title" id="pe-ref-${i}">Referee ${i + 1}</h4>
          <div class="pb-row">${field({ name: `ref${i}-name`, label: "Full name", value: r.name || "", attrs: 'autocomplete="off"' })}${field({ name: `ref${i}-title`, label: "Their job title", value: r.title || "", attrs: 'autocomplete="off"' })}</div>
          <div class="pb-row">${field({ name: `ref${i}-company`, label: "Company", value: r.company || "", attrs: 'autocomplete="off"' })}${select({ name: `ref${i}-how`, label: "How you know them", options: optionsHtml(KNOW_HOW, r.how), value: r.how || "" })}</div>
          <div class="pb-row">${field({ name: `ref${i}-email`, label: "Work email", type: "email", value: r.email || "", attrs: 'autocomplete="off" spellcheck="false"' })}${field({ name: `ref${i}-phone`, label: "Phone", type: "tel", value: r.phone || "", attrs: 'autocomplete="off" inputmode="tel"' })}</div>
        </div>`;
      })
      .join("")}</div></section>`;
  }
  function checkRefs(quiet) {
    const own = (loadPro().email || "").toLowerCase();
    const list = [];
    draft.refs.forEach((r = {}, i) => {
      const f = (k) => form.elements[`ref${i}-${k}`];
      const other = draft.refs[1 - i] || {};
      const email = (r.email || "").toLowerCase();
      let emailProblem = "";
      if (!email) emailProblem = "Enter their work email";
      else if (!EMAIL_RE.test(email)) emailProblem = "Enter a full email address, like name@company.com";
      else if (email === own) emailProblem = "Use your referee’s email, not your own.";
      else if (i === 1 && email === (other.email || "").toLowerCase()) emailProblem = "Each referee needs their own email address.";
      let nameProblem = r.name ? "" : "Enter their full name";
      if (!nameProblem && i === 1 && r.name.toLowerCase() === (other.name || "").toLowerCase()) nameProblem = "Your two referees must be different people.";
      list.push(
        [f("name"), nameProblem],
        [f("title"), r.title ? "" : "Enter their job title"],
        [f("company"), r.company ? "" : "Enter where they work, or worked, with you"],
        [f("how"), r.how ? "" : "Choose how you know them"],
        [f("email"), emailProblem],
        [f("phone"), !r.phone ? "Enter their phone number" : normalPhone(r.phone) ? "" : "Enter all 11 digits, like 0802 555 0144."],
      );
    });
    return report(list, quiet);
  }

  /* ===================== P8-03a: the version waiting for our team ===================== */
  const fileLine = (f) => (f ? `<div class="pb-file"><span class="pb-file__icon" aria-hidden="true"><img src="/assets/pro/i-pdf.svg" width="22" height="22" alt="" /></span><div class="pb-file__text"><strong>${esc(f.name)}</strong><p class="pb-file__meta">${fileSize(f.size)}<span class="pb-file__ok"><img src="/assets/pro/i-ok.svg" width="16" height="16" alt="" />Uploaded</span></p></div></div>` : "");
  const dl = (rows) => `<dl class="pe-dl">${rows.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;

  function readOnly(P) {
    if (sec === "experience") {
      return `<section class="pb-section" aria-labelledby="pe-ro-roles"><h3 class="pb-q" id="pe-ro-roles">Roles you’ve held</h3><div class="pb-list">${sortRoles(P.roles)
        .map((r) => `<article class="pb-item"><div class="pb-item__head"><span class="pb-item__icon" aria-hidden="true"><img src="/assets/pro/i-work.svg" width="20" height="20" alt="" /></span><div class="pb-item__copy"><h4 class="pb-item__title">${esc(r.title)}</h4><p class="pb-item__org">${esc(r.company)}</p><p class="pb-item__meta">${monthLabel(r.start)} to ${r.end ? monthLabel(r.end) : "now"} · ${spanText(spanMonths(r.start, r.end))}</p></div></div><p class="pb-item__pills"><span class="pb-pill">${esc(r.type)}</span><span class="pb-pill">${esc(r.industry)}</span></p></article>`)
        .join("")}</div></section>`;
    }
    if (sec === "education") {
      return `<section class="pb-section" aria-labelledby="pe-ro-quals"><h3 class="pb-q" id="pe-ro-quals">Your qualifications</h3><div class="pb-list">${(P.quals || [])
        .map((q) => `<article class="pb-item"><div class="pb-item__head"><span class="pb-item__icon" aria-hidden="true"><img src="/assets/pro/i-school.svg" width="20" height="20" alt="" /></span><div class="pb-item__copy"><h4 class="pb-item__title">${esc(q.name)}</h4><p class="pb-item__org">${esc(q.school)}</p><p class="pb-item__meta">${esc([q.year, q.cls].filter(Boolean).join(" · "))}</p></div></div></article>${fileLine(P.files?.[`qual-${q.id}`])}`)
        .join("")}</div></section>`;
    }
    if (sec === "personal") {
      return dl([["Name", `${P.first} ${P.last}`], ["Headshot", P.photo ? P.photoName || "headshot.jpg" : ""], ["City", [P.city, P.country].filter(Boolean).join(", ")], ["Nationality", P.nationality], ["Languages", (P.langs || []).join(", ")], ["Date of birth", `${dateLabel(P.dob)} (hidden from employers)`]]);
    }
    if (sec === "credentials") {
      return `${dl([["Profession", P.title]])}${credentialsFor(P.sector)
        .filter((c) => P.creds?.[c.id])
        .map((c) => `<section class="pb-section" aria-labelledby="pe-ro-${c.id}"><h3 class="pb-q" id="pe-ro-${c.id}">${esc(c.id)}</h3>${dl([[c.numLabel, P.creds[c.id].number], [c.dateLabel, P.creds[c.id].date]])}${fileLine(P.files?.[`cred-${c.id}`])}</section>`)
        .join("")}`;
    }
    if (sec === "auth") {
      return dl([["Nigerian citizen", P.citizen === "no" ? `No, ${P.citizenship || ""} citizen` : "Yes"], ["Documents for offshore or overseas postings", P.offshore === "yes" ? "Yes" : "No"]]);
    }
    return (P.refs || []).map((r, i) => `<section class="pb-ref" aria-labelledby="pe-ro-ref${i}"><h3 class="pb-ref__title" id="pe-ro-ref${i}">Referee ${i + 1}</h3>${dl([["Name", r.name], ["Job title", r.title], ["Company", r.company], ["How you know them", r.how], ["Work email", r.email], ["Phone", r.phone]])}</section>`).join("");
  }

  /* ===================== opening, sending, withdrawing ===================== */
  const DRAW = { personal: drawPersonal, credentials: () => drawCreds(), auth: drawAuth, references: drawRefs, experience: () => work.reset(), education: () => edu.reset() };
  const CHECK = { personal: checkPersonal, credentials: checkCreds, auth: checkAuth, references: checkRefs, experience: (q) => (q ? true : work.check()), education: (q) => (q ? true : edu.check()) };

  function showError(text) {
    errorBox.textContent = text;
    errorBox.hidden = !text;
  }

  function open(section, from) {
    const pro = loadPro();
    sec = section;
    opener = from || null;
    tried = false;
    const sent = pro.home?.pending?.[sec];
    mode = sent ? "pending" : "edit";
    draft = structuredClone(sent ? pendingVersion(pro, sec) : current(pro));
    draft.refs = (draft.refs || []).slice(0, 2);
    titleEl.textContent = `Edit ${TITLES[sec].toLowerCase()}`;
    subEl.textContent = "Changes here are checked before employers see them. Your current version stays live.";
    body.querySelectorAll("[data-sec]").forEach((b) => (b.hidden = true));
    showError("");
    waitBox.hidden = mode !== "pending";
    $("[data-readonly]", body).hidden = mode !== "pending";
    if (mode === "pending") {
      $("[data-pending-since]", waitBox).textContent = `Waiting for our team since ${sent.on}`;
      $("[data-readonly]", body).innerHTML = readOnly(draft);
      secondary.textContent = "Withdraw change";
      primary.textContent = "Close";
    } else {
      box(sec).hidden = false;
      DRAW[sec]();
      secondary.textContent = "Cancel";
      primary.textContent = "Send for checking";
    }
    panel.showModal();
    body.scrollTop = 0;
    if (mode === "pending") primary.focus();
    else if (sec === "credentials" && renewalDue() && draft.creds?.ICAN) {
      /* "Upload renewal" (P8-04) lands on the certificate */
      const input = $('[data-file-input="cred-ICAN"]', body);
      input?.closest(".pb-section")?.scrollIntoView({ block: "center" });
      input?.focus();
    } else box(sec).querySelector("input, select, button:not([hidden])")?.focus();
  }

  function send() {
    tried = true;
    if (!CHECK[sec](false)) return;
    const pro = loadPro();
    const next = slice(draft, sec);
    if (same(next, slice(current(pro), sec))) {
      showError("You haven’t changed anything yet. Make a change, or cancel.");
      errorBox.focus();
      return;
    }
    const home = pro.home || {};
    const patch = { pending: { ...(home.pending || {}), [sec]: { on: ANSWER_DAY, data: next } } };
    if (sec === "credentials" && !home.renewal) patch.renewal = "sent";
    savePro({ home: { ...home, ...patch } });
    const done = sec;
    opener = null;
    panel.close();
    onDone(done, "sent");
  }

  function withdraw() {
    const home = loadPro().home || {};
    const { [sec]: _, ...rest } = home.pending || {};
    const patch = { pending: rest };
    if (sec === "credentials" && home.renewal === "sent") patch.renewal = undefined;
    savePro({ home: { ...home, ...patch } });
    const done = sec;
    opener = null;
    panel.close();
    onDone(done, "withdrawn");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (mode === "pending") panel.close();
    else send();
  });
  secondary.addEventListener("click", () => (mode === "pending" ? withdraw() : panel.close()));
  panel.addEventListener("click", (e) => {
    if (e.target === panel || e.target.closest("[data-close]")) panel.close();
  });
  panel.addEventListener("close", () => {
    opener?.focus();
    opener = null;
  });

  /* ---------- typing into the copy ---------- */
  const recheck = () => tried && CHECK[sec](true);
  body.addEventListener("input", (e) => {
    const t = e.target;
    showError("");
    if (["first", "last"].includes(t.name)) draft[t.name] = t.value.trim();
    const ref = /^ref(\d)-(\w+)$/.exec(t.name || "");
    if (ref) draft.refs[+ref[1]] = { ...(draft.refs[+ref[1]] || {}), [ref[2]]: t.value.trim() };
    if (t.name?.startsWith("num-")) draft.creds[t.name.slice(4)] = { ...draft.creds[t.name.slice(4)], number: t.value.trim() };
    recheck();
  });
  body.addEventListener("change", (e) => {
    const t = e.target;
    showError("");
    if (["city", "nationality", "citizenship"].includes(t.name)) draft[t.name] = t.value;
    else if (t.name === "country") {
      draft.country = t.value;
      if (!(COUNTRIES[t.value] || []).includes(draft.city)) draft.city = "";
      drawPersonal();
      form.elements.country.focus();
    } else if (/^dob-[dmy]$/.test(t.name)) draft.dob = { ...(draft.dob || {}), [t.name.slice(4)]: +t.value || undefined };
    else if (t.name === "citizen" || t.name === "permit" || t.name === "offshore") {
      draft[t.name] = t.value;
      if (t.name === "citizen") {
        drawAuth();
        $(`[name="citizen"][value="${t.value}"]`, body).focus();
      }
    } else if (t.name === "profession") {
      const found = findTitle(t.value);
      if (found) {
        draft.title = found.title;
        draft.sector = found.sector;
        const keep = new Set(credentialsFor(found.sector).map((c) => c.id));
        draft.creds = Object.fromEntries(Object.entries(draft.creds || {}).filter(([id]) => keep.has(id)));
        drawCreds('[name="profession"]');
      }
    } else if (t.name === "cred") {
      if (t.checked) draft.creds = { ...draft.creds, [t.value]: { number: "", date: "" } };
      else {
        const { [t.value]: _, ...rest } = draft.creds;
        draft.creds = rest;
        dropFile(`cred-${t.value}`, draft);
      }
      drawCreds(`[name="cred"][value="${t.value}"]`);
    } else if (t.name?.startsWith("date-")) draft.creds[t.name.slice(5)] = { ...draft.creds[t.name.slice(5)], date: t.value };
    else if (t.name?.match(/^ref\d-how$/)) {
      const i = +t.name[3];
      draft.refs[i] = { ...(draft.refs[i] || {}), how: t.value };
    } else if (t.matches("[data-file-input]") && t.files[0]) {
      const key = t.dataset.fileInput;
      const ok = takeFile(key, t.files[0], draft);
      if (sec === "education") edu.refreshFiles();
      else drawCreds();
      const again = $(`[data-file-box="${key}"] ${ok ? "label" : "input"}`, body);
      (ok ? $(`[data-file-box="${key}"] [data-file-input]`, body) : again)?.focus();
    }
    recheck();
  });
  body.addEventListener("click", (e) => {
    const view = e.target.closest("[data-file-view]");
    if (view) return viewFile(view.dataset.fileView);
    const chip = e.target.closest("[data-langs] [data-chip]");
    if (chip) {
      const on = chip.getAttribute("aria-pressed") !== "true";
      chip.setAttribute("aria-pressed", on);
      draft.langs = on ? [...(draft.langs || []), chip.dataset.chip] : draft.langs.filter((l) => l !== chip.dataset.chip);
      showError("");
      return recheck();
    }
    const add = e.target.closest("[data-add-lang]");
    if (add) {
      add.outerHTML = `<span class="pb-chip-input"><input type="text" aria-label="Add a language, then press Enter" placeholder="Type a language" data-lang-input /></span>`;
      $("[data-lang-input]", body).focus();
    }
  });
  body.addEventListener("keydown", (e) => {
    if (!e.target.matches("[data-lang-input]")) return;
    if (e.key === "Enter") {
      e.preventDefault();
      const v = e.target.value.trim().replace(/^\w/, (c) => c.toUpperCase());
      if (v && !draft.langs.some((l) => l.toLowerCase() === v.toLowerCase())) draft.langs = [...draft.langs, v];
      drawLangs();
      ($(`[data-langs] [data-chip="${CSS.escape(v)}"]`, body) || $("[data-add-lang]", body)).focus();
      recheck();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      drawLangs();
      $("[data-add-lang]", body).focus();
    }
  });

  return { open };
}
