/**
 * F2 Build your profile (professional/build.html, "?step=1" to "?step=8").
 *   1 About you (P2-01, 01a crop, 01b errors, 01c not a citizen)
 *   2 Work history (P2-02, 02a, 02b)          build-work.js
 *   3 Profession and credentials (P2-03, 03a, 03b, 03c)  build-creds.js
 *   4 References (P2-04, 04a)
 *   5 Summary (P2-05, 05a)
 *   6 Your skills (P2-07)                     dash-panels.js, shared with F8
 *   7 Your preferences (P2-08, 08a day rate)                dash-panels.js, shared with F8
 *   8 Review and submit (P2-06, 06a)
 * Answers are saved as you go (sessionStorage "hilora:pro" -> profile), so
 * "Save and finish later" and coming back via sign-in (P1-05) pick up here.
 */
import { loadPro, savePro, normalPhone } from "./account.js";
import { SAMPLE_PROFILE, STEP_LABELS, STEPS, COUNTRIES, NATIONALITIES, LANGUAGES, KNOW_HOW, NOW, wordCount } from "./profile.js";
import { EMAIL_RE, busy, setError } from "../shared/auth-kit.js";
import { field, select, optionsHtml, dateSelects, chips, report, watchFields, grow, takeFile, viewFile } from "./build-ui.js";
import { initWork } from "./build-work.js";
import { initCreds } from "./build-creds.js";
import { initPhoto } from "./build-photo.js";
import { renderPreview, avatarHtml } from "./build-preview.js";
import { startReview } from "./dashboard.js";
import { titleRecord } from "./disciplines.js";
import { signupPicker, startState } from "./signup-picker.js";
import { skillsEditor, prefsEditor } from "./dash-panels.js";

const STEP1 = ["first", "last", "photo", "photoName", "city", "country", "nationality", "langs", "dob", "citizen", "offshore"];
const MIN_WORDS = 150;
const MAX_WORDS = 250;

/* the step each picker frame opens on */
const FRAME_STEP = { "P2-07": 6, "P2-08": 7, "P2-08a": 7, "P2-06": 8, "P2-06a": 8 };

export function initBuild() {
  const frame = startState();
  const form = document.querySelector("[data-build]");
  const panes = [...form.querySelectorAll("[data-pane]")];
  const nextBtn = document.querySelector("[data-next]");
  const backBtn = document.querySelector("[data-back]");
  const previewRoot = document.querySelector("[data-preview]");

  /* ---------- the saved profile ---------- */
  let pro = loadPro();
  if (!pro.title) pro = savePro({ title: "Accountant", discipline: "Finance, banking and insurance", sector: "Accounting and finance", bodies: "ICAN, ACCA, ANAN, CITN or CPA", graduate: false });
  const P = structuredClone(pro.profile || {});
  const done = pro.stepsDone || 0;
  /* someone who signed back in part-way (P1-05) gets the steps they'd saved */
  if (done >= 1 && !P.first) STEP1.forEach((k) => (P[k] = structuredClone(SAMPLE_PROFILE[k])));
  if (done >= 2 && !P.roles) {
    P.roles = structuredClone(SAMPLE_PROFILE.roles);
    P.quals = structuredClone(SAMPLE_PROFILE.quals);
    P.files = { ...SAMPLE_PROFILE.files, ...(P.files || {}) };
  }
  P.files ||= {};
  P.langs ||= [];
  P.refs ||= [{}, {}];

  let step = 1;
  const tried = new Set();

  const ctx = {
    P,
    get pro() {
      return loadPro();
    },
    save() {
      savePro({ profile: P });
      preview();
    },
    setTitle(t) {
      savePro(titleRecord(t));
      work.render();
    },
    changed: () => blocked(),
    say: (t) => say(t),
  };

  const preview = () => renderPreview(previewRoot, { P, pro: loadPro(), step });

  /* ---------- step 1: about you ---------- */
  const pane1 = form.querySelector('[data-pane="1"]');
  const el = (name) => form.elements[name];
  const photo = initPhoto(ctx);

  function fillStep1() {
    el("first").value = P.first || "";
    el("last").value = P.last || "";
    el("country").innerHTML = optionsHtml(Object.keys(COUNTRIES), P.country);
    el("nationality").innerHTML = optionsHtml(NATIONALITIES, P.nationality);
    el("citizenship").innerHTML = optionsHtml(NATIONALITIES.filter((n) => n !== "Nigerian"), P.citizenship);
    cities();
    pane1.querySelector('[data-date="dob"]').innerHTML = dateSelects("dob", P.dob || {});
    langs();
    for (const name of ["citizen", "permit", "offshore"]) {
      form.querySelectorAll(`[name="${name}"]`).forEach((r) => (r.checked = r.value === P[name]));
    }
    conditional();
    pane1.querySelectorAll(".bz-input input, .bz-input select").forEach((i) => i.closest(".bz-input").classList.toggle("is-filled", i.value !== ""));
  }

  function cities() {
    const list = COUNTRIES[P.country || "Nigeria"] || [];
    if (P.city && !list.includes(P.city)) P.city = "";
    el("city").innerHTML = optionsHtml(list, P.city);
    el("city").closest(".bz-input").classList.toggle("is-filled", !!P.city);
  }

  function langs() {
    const all = [...LANGUAGES, ...P.langs.filter((l) => !LANGUAGES.includes(l))];
    pane1.querySelector("[data-langs]").innerHTML = `${chips(all, P.langs)}<button type="button" class="bz-chip pb-chip-add" data-add-lang>+ Add language</button>`;
  }

  function conditional() {
    form.querySelectorAll("[data-if-citizen]").forEach((n) => (n.hidden = P.citizen !== "no"));
    form.querySelector("[data-if-offshore]").hidden = P.offshore !== "yes";
  }

  function readStep1(t) {
    if (t.name === "first" || t.name === "last") P[t.name] = t.value.trim();
    else if (t.name === "country") {
      P.country = t.value;
      cities();
    } else if (["city", "nationality", "citizenship"].includes(t.name)) P[t.name] = t.value;
    else if (t.name?.startsWith("dob-")) P.dob = { ...(P.dob || {}), [t.name.slice(4)]: +t.value || null };
    else if (["citizen", "permit", "offshore"].includes(t.name)) {
      P[t.name] = t.value;
      conditional();
    } else return;
    ctx.save();
  }

  pane1.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]");
    if (chip) {
      const on = chip.getAttribute("aria-pressed") !== "true";
      chip.setAttribute("aria-pressed", String(on));
      P.langs = on ? [...P.langs, chip.dataset.chip] : P.langs.filter((l) => l !== chip.dataset.chip);
      ctx.save();
      if (tried.has(1)) checkStep(1, true);
      return;
    }
    if (e.target.closest("[data-add-lang]")) {
      const btn = e.target.closest("[data-add-lang]");
      btn.outerHTML = `<span class="pb-chip-input"><input type="text" aria-label="Add a language, then press Enter" placeholder="Type a language" data-lang-input /></span>`;
      pane1.querySelector("[data-lang-input]").focus();
    }
  });
  pane1.addEventListener("keydown", (e) => {
    if (!e.target.matches("[data-lang-input]")) return;
    if (e.key === "Enter") {
      e.preventDefault();
      const v = e.target.value.trim().replace(/^\w/, (c) => c.toUpperCase());
      if (v && !P.langs.some((l) => l.toLowerCase() === v.toLowerCase())) P.langs = [...P.langs, v];
      ctx.save();
      langs();
      pane1.querySelector(`[data-chip="${CSS.escape(v)}"]`)?.focus() || pane1.querySelector("[data-add-lang]").focus();
      if (tried.has(1)) checkStep(1, true);
    } else if (e.key === "Escape") {
      langs();
      pane1.querySelector("[data-add-lang]").focus();
    }
  });
  pane1.addEventListener("focusout", (e) => {
    if (e.target.matches("[data-lang-input]") && !e.target.value.trim()) setTimeout(() => pane1.querySelector("[data-lang-input]") && !pane1.contains(document.activeElement?.closest?.("[data-lang-input]")) && langs(), 0);
  });

  function checkStep1(quiet) {
    const dob = P.dob || {};
    let dobProblem = "";
    if (!dob.d || !dob.m || !dob.y) dobProblem = "Enter your full date of birth.";
    else if (new Date(dob.y, dob.m - 1, dob.d).getDate() !== dob.d) dobProblem = "Check the date. That day doesn’t exist.";
    else if (NOW.y * 12 + NOW.m - (dob.y * 12 + dob.m) < 18 * 12) dobProblem = "You need to be 18 or over to join Hilora.";
    const radio = (name) => form.querySelector(`[name="${name}"]`).closest(".pb-radios");
    const list = [
      [el("first"), P.first ? "" : "Enter your first name"],
      [el("last"), P.last ? "" : "Enter your last name"],
      [form.querySelector("[data-photo]"), P.photo ? "" : "Add a headshot so employers can recognise you.", "n-photo"],
      [el("city"), P.city ? "" : "Choose the city you live in."],
      [el("country"), P.country ? "" : "Choose the country you live in."],
      [el("nationality"), P.nationality ? "" : "Choose your nationality."],
      [pane1.querySelector("[data-langs]"), P.langs.length ? "" : "Pick at least one language you speak.", "n-langs"],
      [pane1.querySelector('[data-date="dob"]'), dobProblem, "n-dob"],
      [radio("citizen"), P.citizen ? "" : "Tell us if you’re a Nigerian citizen.", "n-citizen"],
    ];
    if (P.citizen === "no") {
      list.push([el("citizenship"), P.citizenship ? "" : "Choose your citizenship."]);
      list.push([radio("permit"), P.permit ? "" : "Tell us if you can work in Nigeria.", "n-permit"]);
    }
    list.push([radio("offshore"), P.offshore ? "" : "Choose yes or no.", "n-offshore"]);
    /* the date selects show red too */
    pane1.querySelectorAll('[data-date="dob"] select').forEach((s) => s.closest(".bz-input").classList.toggle("is-invalid", !!dobProblem && (!s.value || !dobProblem.startsWith("Enter"))));
    /* an empty city says what to do inside the box too (P2-01b) */
    if (!P.city) {
      el("city").options[0].textContent = "Choose your city";
      el("city").closest(".bz-input").classList.add("is-filled");
    }
    return report(list, quiet);
  }

  /* ---------- step 4: references ---------- */
  const refsRoot = form.querySelector("[data-refs]");
  function fillRefs() {
    refsRoot.innerHTML = [0, 1]
      .map((i) => {
        const r = P.refs[i] || {};
        return `<div class="pb-ref" role="group" aria-labelledby="ref-${i}">
          <h3 class="pb-ref__title" id="ref-${i}">Referee ${i + 1}</h3>
          <div class="pb-row">${field({ name: `ref${i}-name`, label: "Full name", value: r.name || "", attrs: 'autocomplete="off"' })}${field({ name: `ref${i}-title`, label: "Their job title", value: r.title || "", attrs: 'autocomplete="off"' })}</div>
          <div class="pb-row">${field({ name: `ref${i}-company`, label: "Company", value: r.company || "", attrs: 'autocomplete="off"' })}${select({ name: `ref${i}-how`, label: "How you know them", options: optionsHtml(KNOW_HOW, r.how), value: r.how || "" })}</div>
          <div class="pb-row">${field({ name: `ref${i}-email`, label: "Work email", type: "email", value: r.email || "", attrs: 'autocomplete="off" spellcheck="false"' })}${field({ name: `ref${i}-phone`, label: "Phone", type: "tel", value: r.phone || "", attrs: 'autocomplete="off" inputmode="tel"' })}</div>
        </div>`;
      })
      .join("");
  }
  function readRef(t) {
    const m = /^ref(\d)-(\w+)$/.exec(t.name || "");
    if (!m) return;
    P.refs[+m[1]] = { ...(P.refs[+m[1]] || {}), [m[2]]: t.value.trim() };
    ctx.save();
  }
  function checkStep4(quiet) {
    const own = (loadPro().email || "").toLowerCase();
    const list = [];
    P.refs.forEach((r = {}, i) => {
      const f = (k) => el(`ref${i}-${k}`);
      const other = P.refs[1 - i] || {};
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

  /* ---------- step 5: summary ---------- */
  const summary = el("summary");
  const words = form.querySelector("[data-words]");
  function countWords(showError) {
    const n = wordCount(P.summary);
    words.textContent = `${n} of ${MIN_WORDS} to ${MAX_WORDS} words`;
    let problem = "";
    if (n < MIN_WORDS) problem = `Add at least ${MIN_WORDS - n} more ${MIN_WORDS - n === 1 ? "word" : "words"} to continue.`;
    else if (n > MAX_WORDS) problem = `Cut ${n - MAX_WORDS} ${n - MAX_WORDS === 1 ? "word" : "words"} to continue.`;
    const show = showError ? problem : "";
    setError(summary, show);
    words.classList.toggle("is-error", !!show);
    return !problem;
  }
  summary.addEventListener("input", () => {
    P.summary = summary.value;
    ctx.save();
    countWords(tried.has(5));
    blocked();
  });
  function checkStep5(quiet) {
    const ok = countWords(true);
    if (!ok && !quiet) summary.focus();
    return ok;
  }

  /* ---------- steps 6 and 7: skills and preferences (saved as `skills`, `prefs`) ---------- */
  const say = (t) => {
    const live = document.querySelector("[data-announce]");
    live.textContent = "";
    setTimeout(() => (live.textContent = t), 30);
  };
  const skills = skillsEditor(form.querySelector("[data-skills]"), {
    announce: say,
    level: 2,
    onChange: (list) => {
      savePro({ skills: list });
      preview();
      blocked();
    },
  });
  const prefs = prefsEditor(form.querySelector("[data-prefs]"), {
    level: 2,
    onChange: (d) => {
      savePro({ prefs: d });
      blocked();
    },
  });

  /* ---------- step 8: review and submit ---------- */
  const declared = el("declared");
  declared.addEventListener("change", () => {
    P.declared = declared.checked;
    ctx.save();
    if (tried.has(STEPS)) checkStep(STEPS, true);
  });
  const checkReview = (quiet) => report([[form.querySelector("[data-declare]"), P.declared ? "" : "Tick the box to confirm everything here is true.", "n-declared"]], quiet);

  const sent = document.querySelector("[data-sent]");
  function submit() {
    busy(nextBtn, true);
    setTimeout(() => {
      busy(nextBtn, false);
      const before = loadPro().review;
      const again = before?.state === "declined";
      /* first time: the reference checks start (P3-01); after "Fix and resubmit" (P3-07): back in review */
      const review = again
        ? { ...before, state: "review", refs: before.refs.map((r) => ({ ...r, status: "replied" })), latest: { at: "Mon 16 Dec, 2:30pm", text: "Thanks for sending your profile back. We’re checking your corrected details now." } }
        : startReview("asked");
      savePro({ stepsDone: STEPS, submitted: true, review });
      const names = P.refs.map((r) => (r.name || "").split(/\s+/)[0]).filter(Boolean);
      sent.querySelector("[data-sent-pic]").innerHTML = avatarHtml(P, loadPro(), 120);
      sent.querySelector("[data-sent-text]").textContent = again
        ? "Our team will check your corrected details, usually within 2 working days. You won’t pay anything until we approve you."
        : `We’ve emailed ${names.length === 2 ? `${names[0]} and ${names[1]}` : "your referees"}. Most referees reply within 3 days. You won’t pay anything until we approve you.`;
      sent.showModal();
    }, 700);
  }
  sent.querySelector("[data-sent-close]").addEventListener("click", () => sent.close());
  sent.addEventListener("click", (e) => e.target === sent && sent.close());

  /* ---------- steps 2 and 3 ---------- */
  const work = initWork(ctx);
  const creds = initCreds(ctx);

  /* ---------- documents, in steps 2 and 3 ---------- */
  form.addEventListener("change", (e) => {
    const input = e.target.closest("[data-file-input]");
    if (!input || !input.files[0]) return;
    const key = input.dataset.fileInput;
    takeFile(key, input.files[0], P);
    ctx.save();
    (step === 2 ? work : creds).refreshFiles();
    form.querySelector(`[data-file-box="${CSS.escape(key)}"] input, [data-file-box="${CSS.escape(key)}"] button`)?.focus();
  });
  form.addEventListener("click", (e) => {
    const v = e.target.closest("[data-file-view]");
    if (v) viewFile(v.dataset.fileView);
  });

  /* every typed or picked answer in steps 1 and 4 */
  form.addEventListener("input", (e) => {
    if (step === 1) readStep1(e.target);
    if (step === 4) readRef(e.target);
    if (tried.has(step) && (step === 1 || step === 4)) checkStep(step, true);
  });
  form.addEventListener("change", (e) => {
    if (step === 1 && e.target.matches("select, [type=radio]")) readStep1(e.target);
    if (step === 4 && e.target.matches("select")) readRef(e.target);
    if (tried.has(step) && (step === 1 || step === 4)) checkStep(step, true);
  });
  watchFields(form);

  /* ---------- moving between steps ---------- */
  function checkStep(n, quiet = false) {
    let ok = true;
    if (n === 1) ok = checkStep1(quiet);
    else if (n === 2) ok = quiet ? true : work.check();
    else if (n === 3) ok = quiet ? true : creds.check();
    else if (n === 4) ok = checkStep4(quiet);
    else if (n === 5) ok = checkStep5(quiet);
    else if (n === 6) ok = skills.check(quiet);
    else if (n === 7) ok = prefs.check(quiet);
    else if (n === STEPS) ok = checkReview(quiet);
    blocked();
    return ok;
  }

  /* Continue looks paler while something on the step needs fixing (P2-03b, 04a, 05a) */
  function blocked() {
    const pane = panes[step - 1];
    const bad = pane.querySelector('[aria-invalid="true"], .is-invalid, .pb-file.is-error, .au-note.is-error:not([hidden])');
    nextBtn.classList.toggle("is-blocked", !!bad);
  }

  function go(n, { push = true, focus = true } = {}) {
    step = n;
    panes.forEach((p, i) => (p.hidden = i !== n - 1));
    form.querySelector("[data-step-num]").textContent = n;
    form.querySelector("[data-step-name]").textContent = STEP_LABELS[n - 1];
    form.querySelectorAll("[data-bar] i").forEach((b, i) => b.classList.toggle("is-on", i < n));
    nextBtn.textContent = n === STEPS ? "Submit for review" : "Continue";
    if (n === 2) work.render();
    if (n === 3) creds.render();
    /* skills and preferences are drawn fresh from what's saved (F8 edits them too) */
    if (n === 6) skills.set(loadPro().skills || []);
    if (n === 7) prefs.set(loadPro().prefs || {});
    if (n === 5) {
      grow(summary);
      countWords(tried.has(5));
    }
    if (push) history.pushState({ step: n }, "", `?step=${n}`);
    preview();
    blocked();
    if (focus) {
      window.scrollTo(0, 0);
      document.getElementById(`h-${n}`)?.focus({ preventScroll: true });
    }
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    tried.add(step);
    if (!checkStep(step)) return;
    if (step === STEPS) {
      /* skills and preferences are saved as you go: send people back to whichever is missing */
      const saved = loadPro();
      const gap = !saved.skills?.length ? 6 : !saved.prefs?.salary ? 7 : 0;
      if (gap) {
        go(gap);
        tried.add(gap);
        checkStep(gap);
        say(`Finish step ${gap}, ${STEP_LABELS[gap - 1]}, before you submit.`);
        return;
      }
      return submit();
    }
    savePro({ stepsDone: Math.max(loadPro().stepsDone || 0, step) });
    go(step + 1);
  });
  /* from step 1, Back leaves for "Welcome back" (P1-05); everything typed is saved */
  backBtn.addEventListener("click", () => (step > 1 ? go(step - 1) : location.assign("/professional/welcome-back.html")));
  window.addEventListener("popstate", (e) => go(e.state?.step || 1, { push: false }));
  previewRoot.addEventListener("click", (e) => {
    const b = e.target.closest("[data-goto]");
    if (b) go(+b.dataset.goto);
  });

  /* ---------- start ---------- */
  fillStep1();
  fillRefs();
  summary.value = P.summary || "";
  summary.closest(".bz-input").classList.toggle("is-filled", !!summary.value);
  declared.checked = !!P.declared;
  savePro({ profile: P });

  const furthest = Math.min((loadPro().stepsDone || 0) + 1, STEPS);
  const asked = (frame && (FRAME_STEP[frame] || +frame.slice(3, 5))) || +new URLSearchParams(location.search).get("step") || furthest;
  const first = Math.min(Math.max(asked, 1), furthest);
  history.replaceState({ step: first }, "", `?step=${first}`);
  go(first, { push: false, focus: false });

  /* ---------- the preview picker's frames ---------- */
  if (["P2-01b", "P2-04a", "P2-05a", "P2-06a"].includes(frame)) form.requestSubmit();
  if (frame === "P2-01a") photo.crop(SAMPLE_PROFILE.photoName, SAMPLE_PROFILE.photo);
  if (frame === "P2-02a") work.draftRole(SAMPLE_PROFILE.roles[1]);
  if (frame === "P2-03b") {
    takeFile("cred-ICAN", { name: "ican-certificate-scan.pdf", type: "application/pdf", size: 14 * 1024 * 1024 }, P);
    creds.refreshFiles();
  }
  const NOW_ON = { 1: "P2-01", 2: "P2-02", 3: "P2-03", 4: "P2-04", 5: "P2-05", 6: "P2-07", 7: "P2-08", 8: "P2-06" };
  signupPicker(frame || NOW_ON[first]);
}
