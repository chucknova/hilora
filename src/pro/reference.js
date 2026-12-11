/**
 * F4 REFEREE'S FORM, no account (P0): frames P4-01 to P4-08.
 *
 *   professional/reference-email.html?ref=0|1   P4-01 the email the referee gets
 *   professional/reference.html?ref=0|1         P4-02 about you, P4-03 her work,
 *                                               P4-04 recommendation, P4-05 thank you,
 *                                               P4-06 already sent, P4-07 link expired,
 *                                               P4-08 saved for later
 *
 * The referees are the two from F2/F3 (Tunde Bakare and Chioma Eze by default).
 * Answers save as you go under `refForms[i]` in sessionStorage "hilora:pro":
 *   { part: 1..3, a: { answers }, state: "open" | "sent", sentOn }
 * Submitting marks that referee "replied" on the professional's dashboard (F3):
 * the first reply moves the review to "one", the second to "review".
 *
 * Dates follow the F3/F4 Figma frames: links went out Tue 10 Dec 2024 and
 * expire after 7 days (17 December); a reference sent "today" is 11 December.
 */
import { loadPro, savePro, normalPhone } from "./account.js";
import { esc, SAMPLE_PROFILE, headlineRole, monthKey, parseMonth } from "./profile.js";
import { EMAIL_RE } from "../shared/auth-kit.js";
import { field, area, select, monthOptions, optionsHtml, report, watchFields, grow } from "./build-ui.js";
import { SAMPLE_REFS } from "./dash-data.js";

const TODAY = { day: "11 Dec", long: "11 December", at: "Wed 11 Dec, 3:40pm" };
const EXPIRES = "17 December";
const STATES = [
  ["part1", "P4-02 About you"],
  ["part2", "P4-03 Her work"],
  ["part3", "P4-04 Recommendation"],
  ["sent", "P4-05 Thank you"],
  ["already", "P4-06 Already sent"],
  ["expired", "P4-07 Link expired"],
  ["saved", "P4-08 Saved for later"],
];
const RATINGS = [
  ["perf", "Overall job performance"],
  ["reliable", "Reliability and punctuality"],
  ["honest", "Honesty and integrity"],
  ["team", "Working with others"],
];
const LENGTHS = ["Under 6 months", "6 to 12 months", "1 to 3 years", "Over 3 years"];
const TYPES = ["Full-time", "Part-time", "Contract"];
const TICK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>`;
const $ = (s, root = document) => root.querySelector(s);
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- who is asking whom ---------- */
function context() {
  const params = new URLSearchParams(location.search);
  const i = params.get("ref") === "1" ? 1 : 0;
  const pro = loadPro();
  const P = pro.profile || {};
  const refs = pro.review?.refs?.length === 2 ? pro.review.refs : P.refs?.filter((r) => r?.name && r?.email).length === 2 ? P.refs : SAMPLE_REFS;
  const ref = refs[i];
  const first = P.first || "Amaka";
  const name = P.first ? `${P.first} ${P.last || ""}`.trim() : "Amaka Obi";
  const initials = `${first[0]}${(P.first ? P.last : "Obi")?.[0] || ""}`.toUpperCase();
  /* the role this referee can speak to: the one at their company, else the latest */
  const roles = P.roles?.length ? P.roles : SAMPLE_PROFILE.roles;
  const co = (s) => (s || "").toLowerCase().replace(/\s+/g, " ").trim();
  const role = roles.find((r) => co(r.company) === co(ref.company)) || headlineRole(roles);
  const short = (role.company || "").replace(/\s+(of Nigeria|Nigeria|Plc|PLC|Limited|Ltd\.?)$/i, "").trim();
  /* Figma says "her" for Amaka; anyone else is called by name */
  const sample = !P.first || /^amaka$/i.test(P.first);
  const her = sample ? "her" : first;
  const hers = sample ? "her" : `${first}’s`;
  const she = sample ? "she" : first;
  return { i, pro, ref, refs, first, name, initials, role, short, her, hers, she, params };
}

export function initReferenceEmail() {
  const c = context();
  $("[data-mail-to]").textContent = `From Hilora Verification <verify@hilora.ng>  ·  To ${c.ref.email}`;
  $("[data-mail-subject]").textContent = `Subject: Quick reference check for ${c.name} — Hilora`;
  $("[data-mail-title]").textContent = `Can you vouch for ${c.first}?`;
  $("[data-mail-hi]").textContent = `Hi ${c.ref.name.split(/\s+/)[0]},`;
  $("[data-mail-p1]").textContent = `${c.name} has listed you as a professional reference as part of ${c.hers} verification on Hilora, a professional recruitment platform.`;
  $("[data-mail-p2]").textContent = `Could you complete a short reference check? It takes about 5 minutes and helps us confirm ${c.hers} work history before ${c.hers} profile goes live.`;
  $("[data-mail-go]").href = `/professional/reference.html?ref=${c.i}`;
  $("[data-mail-foot]").textContent = `This link is just for you and expires in 7 days. Not the right person? Reply to this email and we’ll ask ${c.first} for someone else.`;
}

export function initReference() {
  const c = context();
  const { i, ref } = c;
  const root = $("[data-ref]");
  const main = $("[data-main]");
  $("[data-for]").textContent = `Reference for ${c.name}`;
  document.title = `Reference for ${c.name} · Hilora`;

  const forms = () => loadPro().refForms || {};
  const mine = () => forms()[i] || { part: 1, a: {}, state: "open" };
  const keep = (patch) => savePro({ refForms: { ...forms(), [i]: { ...mine(), ...patch } } });
  const announce = (text) => {
    const box = $("[data-announce]");
    box.textContent = "";
    setTimeout(() => (box.textContent = text), 60);
  };

  /* ---------- ?state= from the preview picker ---------- */
  const asked = c.params.get("state");
  if (STATES.some(([s]) => s === asked)) {
    if (asked.startsWith("part")) keep({ part: +asked.slice(4), state: "open", view: null });
    else if (asked === "already" || asked === "sent") keep({ state: "sent", sentOn: TODAY });
    else keep({ state: "open", view: asked });
    c.params.delete("state");
    history.replaceState(null, "", `${location.pathname}?${c.params}`);
  }

  /* the link has run out for a referee who never replied while F3 shows "expired" */
  const expired = () => mine().view === "expired" || (loadPro().review?.state === "expired" && ref.status !== "replied" && mine().state !== "sent");

  /* ---------- end cards (P4-05 to P4-08) ---------- */
  const forWhom = (sent) => `<div class="rf-for"><span class="rf-for__pic" aria-hidden="true">${esc(c.initials)}</span><span class="rf-for__copy"><strong>${esc(c.name)}</strong><span>${esc(c.role.title)} at ${esc(c.role.company)}</span></span>${sent ? `<span class="rf-for__when">${esc(sent)}</span>` : ""}</div>`;
  const hiring = `<aside class="rf-hire" aria-label="Hiring too?"><div class="rf-hire__copy"><p class="rf-hire__title">Hiring too?</p><p>Every professional on Hilora is checked the way ${esc(c.first)} was, with real referees like you.</p></div><a class="rf-hire__link" href="/">Browse verified talent</a></aside>`;
  const icon = (kind) => `<span class="rf-card__icon is-${kind}" aria-hidden="true"><img src="/assets/pro/ref/${{ ok: "ok-green", done: "ok-navy", late: "clock" }[kind]}.svg" width="28" height="28" alt="" /></span>`;

  function endCard(view) {
    root.dataset.view = "card";
    const refFirst = esc(ref.name.split(/\s+/)[0]);
    const sentOn = mine().sentOn || TODAY;
    const html = {
      sent: `<section class="rf-card" aria-labelledby="rf-h">${icon("ok")}<h1 class="rf-card__title" id="rf-h" tabindex="-1">Thank you, ${refFirst}</h1><p class="rf-card__text">Your reference is with our team. You don’t need to do anything else, and ${esc(c.first)} won’t see what you wrote.</p>${forWhom("Sent today")}</section>${hiring}`,
      already: `<section class="rf-card" aria-labelledby="rf-h">${icon("done")}<h1 class="rf-card__title" id="rf-h" tabindex="-1">You’ve already sent this reference</h1><p class="rf-card__text">Thanks, it reached us on ${esc(sentOn.long)}. Each link can only be used once, so there’s nothing more to do.</p>${forWhom(`Sent ${sentOn.day}`)}</section>${hiring}`,
      expired: `<section class="rf-card" aria-labelledby="rf-h">${icon("late")}<h1 class="rf-card__title" id="rf-h" tabindex="-1">This link has expired</h1><p class="rf-card__text">Reference links last 7 days. We’ve let ${esc(c.first)} know, and ${esc(c.she)} may ask someone else.</p>${forWhom()}<p class="rf-card__help">Still happy to help? <a href="mailto:verify@hilora.ng">Contact verify@hilora.ng</a></p></section>`,
      saved: `<section class="rf-card rf-card--flat" aria-labelledby="rf-h"><h1 class="rf-card__title" id="rf-h" tabindex="-1">Saved. Finish any time before ${EXPIRES}</h1><p class="rf-card__text">Use the same link from your email to pick up where you left off. Your answers are saved on this link only.</p></section>`,
    }[view];
    main.innerHTML = `<div class="rf-cards">${html}</div>`;
    window.scrollTo(0, 0);
    $("#rf-h").focus({ preventScroll: true });
  }

  /* ---------- the form (P4-02 to P4-04) ---------- */
  const A = structuredClone(mine().a || {});
  /* "Who you are" starts from what the professional entered in F2 */
  for (const [k, v] of [["name", ref.name], ["title", ref.title], ["company", ref.company], ["email", ref.email], ["phone", ref.phone]]) if (A[k] == null) A[k] = v || "";

  const radios = (name, list, legend, extra = "") => `<fieldset class="pb-section" aria-describedby="n-${name}"><legend class="pb-q">${legend}</legend><div class="pb-radios" data-group="${name}">${list
    .map(([v, t]) => `<label class="pb-radio"><input type="radio" name="${name}" value="${esc(v)}"${A[name] === v ? " checked" : ""} /><span class="pb-radio__dot"></span><span>${esc(t)}</span></label>`)
    .join("")}</div><p class="au-note is-error" id="n-${name}" hidden></p>${extra}</fieldset>`;
  const single = (name, list, legend, extra = "") => `<fieldset class="pb-section" aria-describedby="n-${name}"><legend class="pb-q">${legend}</legend><div class="bz-chips pb-chips" role="radiogroup" aria-label="${esc(legend)}" data-single="${name}">${list
    .map((t) => `<button type="button" class="bz-chip" role="radio" aria-checked="${A[name] === t}" aria-pressed="${A[name] === t}" tabindex="${A[name] === t || (!A[name] && t === list[0]) ? 0 : -1}" data-chip="${esc(t)}">${TICK}${esc(t)}</button>`)
    .join("")}</div><p class="au-note is-error" id="n-${name}" hidden></p>${extra}</fieldset>`;
  const scale = ([key, label]) => `<fieldset class="rf-rate" aria-describedby="n-rate-${key} rf-legend-${key}"><legend class="rf-rate__q">${label}</legend><div class="rf-rate__scale" data-group="rate-${key}">${[1, 2, 3, 4, 5]
    .map((n) => `<label class="rf-rate__opt"><input type="radio" name="rate-${key}" value="${n}"${+A[`rate-${key}`] === n ? " checked" : ""} /><span>${n}<span class="sr-only">${n === 1 ? ", poor" : n === 5 ? ", excellent" : ""}</span></span></label>`)
    .join("")}</div><p class="rf-rate__legend" id="rf-legend-${key}" aria-hidden="true"><span>1 Poor</span><span>5 Excellent</span></p><p class="au-note is-error" id="n-rate-${key}" hidden></p></fieldset>`;
  const titles = (n, h, sub) => `<div class="rf-head"><div class="pb-progress"><p class="rf-progress__label">Part ${n} of 3</p><div class="pb-progress__bar" aria-hidden="true">${[1, 2, 3].map((k) => `<i${k <= n ? ' class="is-on"' : ""}></i>`).join("")}</div></div><div class="pb-titles"><h1 class="pb-title" id="h-${n}" tabindex="-1">${h}</h1><p class="pb-sub">${sub}</p></div></div>`;

  const current = !c.role.end;
  const endOpts = `<option value=""></option><option value="now"${A.end === "now" ? " selected" : ""}>Still employed</option>${monthOptions(A.end === "now" ? "" : A.end).replace('<option value=""></option>', "")}`;

  const part1 = `<section class="rf-pane" data-part="1" aria-labelledby="h-1">
    ${titles(1, "About you", `${esc(c.name)} named you as a referee. It takes about 5 minutes.`)}
    <div class="pb-sections rf-sections">
      <p class="pb-note"><img src="/assets/pro/i-lock.svg" width="18" height="18" alt="" /><span>${esc(c.first)} won’t see your answers. We only use them to verify ${esc(c.hers)} profile. <a href="#" class="rf-inline" data-parked>Read our privacy notice.</a></span></p>
      <section class="pb-section" aria-labelledby="q-who"><h2 class="pb-q" id="q-who">Who you are</h2>
        <div class="pb-row">${field({ name: "name", label: "Your full name", value: A.name, attrs: 'autocomplete="name"' })}${field({ name: "title", label: "Your job title", value: A.title, attrs: 'autocomplete="organization-title"' })}</div>
        <div class="pb-row">${field({ name: "company", label: "Company", value: A.company, attrs: 'autocomplete="organization"' })}${field({ name: "email", label: "Work email", type: "email", value: A.email, attrs: 'autocomplete="email" spellcheck="false"' })}</div>
        <div class="pb-row pb-row--half">${field({ name: "phone", label: "Phone (optional)", type: "tel", value: A.phone, attrs: 'autocomplete="tel" inputmode="tel"' })}</div>
      </section>
      ${radios("how", [["manager", `I was ${c.hers} direct manager`], ["hr", "HR representative"], ["colleague", "Colleague at the same level"], ["client", "Client"], ["other", "Something else"]], `How do you know ${esc(c.first)}?`, `<div data-if="how=other"${A.how === "other" ? "" : " hidden"}>${field({ name: "howOther", label: `How you know ${c.her}`, value: A.howOther || "" })}</div>`)}
      ${single("length", LENGTHS, `How long have you worked with ${esc(c.her)}?`)}
    </div>
  </section>`;

  const part2 = `<section class="rf-pane" data-part="2" aria-labelledby="h-2">
    ${titles(2, `${esc(c.first)}’s work at ${esc(c.short)}`, "Rate what you saw first-hand.")}
    <div class="pb-sections rf-sections">
      ${radios("confirm", [["yes", "Yes"], ["no", "No"]], `Can you confirm ${esc(c.first)} worked at ${esc(c.role.company)} as ${/^[aeiou]/i.test(c.role.title) ? "an" : "a"} ${esc(c.role.title)}?`, `
        <div data-if="confirm=no"${A.confirm === "no" ? "" : " hidden"}>${area({ name: "differs", label: "What’s different? Their real role, company or dates", value: A.differs || "" })}</div>
        <div class="pb-row" role="group" aria-label="When ${esc(c.she)} worked with you">${select({ name: "start", label: "Start date", options: monthOptions(A.start) })}${select({ name: "end", label: "End date", options: endOpts })}</div>
        <div class="bz-chips pb-chips" role="radiogroup" aria-label="Employment type" aria-describedby="n-type" data-single="type">${TYPES.map((t) => `<button type="button" class="bz-chip" role="radio" aria-checked="${A.type === t}" aria-pressed="${A.type === t}" tabindex="${A.type === t || (!A.type && t === TYPES[0]) ? 0 : -1}" data-chip="${t}">${TICK}${t}</button>`).join("")}</div>
        <p class="au-note is-error" id="n-type" hidden></p>`)}
      <section class="pb-section rf-ratings" aria-labelledby="q-rate"><h2 class="pb-q" id="q-rate">Your ratings</h2>${RATINGS.map(scale).join("")}</section>
      <section class="pb-section" aria-labelledby="q-words"><h2 class="pb-q" id="q-words">In your words</h2>
        ${area({ name: "strengths", label: "Key strengths", value: A.strengths || "", rows: 2 })}
        ${area({ name: "improve", label: "Areas to improve (optional)", value: A.improve || "", rows: 2 })}
      </section>
      ${radios("concern", [["no", "No"], ["yes", "Yes"]], "Any disciplinary action, performance issue or conduct concern?", `<div data-if="concern=yes"${A.concern === "yes" ? "" : " hidden"}>${area({ name: "concernText", label: "Tell us what happened", value: A.concernText || "", rows: 2 })}</div>`)}
      <section class="pb-section" aria-labelledby="q-leave"><h2 class="pb-q" id="q-leave">${current ? `Why is ${esc(c.she)} leaving, as far as you know?` : `Why did ${esc(c.she)} leave, as far as you know?`}</h2>
        ${area({ name: "leaving", label: "Your answer", value: A.leaving || "", rows: 2 })}
      </section>
    </div>
  </section>`;

  const part3 = `<section class="rf-pane" data-part="3" aria-labelledby="h-3">
    ${titles(3, "Your recommendation", "Last part. Then you’re done.")}
    <div class="pb-sections rf-sections">
      ${single("rehire", ["Yes", "No", "Not applicable"], `Would you rehire ${esc(c.first)}?`)}
      ${single("recommend", ["Yes", "No"], `Would you recommend ${esc(c.her)} for a similar role elsewhere?`)}
      <section class="pb-section" aria-labelledby="q-more"><h2 class="pb-q" id="q-more">Anything else? (optional)</h2>
        <div class="pb-field"><label class="bz-input pb-area rf-area is-filled"><span class="bz-input__label">Comments</span><textarea name="comments" rows="2" placeholder="Anything that would help an employer">${esc(A.comments || "")}</textarea></label></div>
      </section>
      <div class="rf-declare">
        <p class="rf-declare__title" id="q-declare">Declaration</p>
        <label class="pb-declare rf-declare__check">
          <input type="checkbox" name="declared" aria-describedby="n-declared"${A.declared ? " checked" : ""} />
          <span class="bz-check__box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" /></svg></span>
          <span>The information I’ve given is true and accurate to the best of my knowledge. I understand Hilora and prospective employers may rely on it, and that knowingly giving false information could expose me to legal liability.</span>
        </label>
        <p class="au-note is-error" id="n-declared" hidden></p>
      </div>
    </div>
  </section>`;

  function drawForm() {
    root.dataset.view = "form";
    main.innerHTML = `<form class="rf-form pf" novalidate data-form>${part1}${part2}${part3}
      <div class="rf-actions"><div class="rf-actions__left"><button type="button" class="pb-btn pb-btn--ghost" data-back>Back</button><button type="button" class="bz-link rf-later" data-later>Save and finish later</button></div><button type="submit" class="pb-btn pb-btn--primary" data-next>Continue</button></div>
    </form>`;
    const form = $("[data-form]");
    watchFields(form);
    form.querySelectorAll("textarea").forEach(grow);
    wire(form);
    show(mine().part || 1, { focus: false });
  }

  let part = 1;
  const tried = new Set();
  function show(n, { focus = true } = {}) {
    part = n;
    const form = $("[data-form]");
    form.querySelectorAll("[data-part]").forEach((p) => (p.hidden = +p.dataset.part !== n));
    form.querySelector("[data-back]").hidden = n === 1;
    form.querySelector("[data-next]").textContent = n === 3 ? "Submit reference" : "Continue";
    form.querySelector("[data-later]").hidden = n === 3;
    form.querySelectorAll(`[data-part="${n}"] textarea`).forEach(grow);
    keep({ part: n });
    if (focus) {
      window.scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" });
      $(`#h-${n}`).focus({ preventScroll: true });
    }
  }

  function wire(form) {
    const el = (n) => form.elements[n];
    const save = () => keep({ a: A });

    form.addEventListener("input", (e) => {
      const t = e.target;
      if (!t.name) return;
      if (t.type === "checkbox") A[t.name] = t.checked;
      else A[t.name] = t.value;
      if (t.type === "radio") {
        form.querySelectorAll(`[data-if^="${t.name}="]`).forEach((box) => (box.hidden = box.dataset.if !== `${t.name}=${t.value}`));
      }
      save();
      if (tried.has(part)) check(part, true);
    });

    /* single-choice chips behave like radios: click, or arrows to move */
    const pickChip = (chip) => {
      const group = chip.closest("[data-single]");
      group.querySelectorAll("[data-chip]").forEach((b) => {
        const on = b === chip;
        b.setAttribute("aria-checked", on);
        b.setAttribute("aria-pressed", on);
        b.tabIndex = on ? 0 : -1;
      });
      A[group.dataset.single] = chip.dataset.chip;
      save();
      if (tried.has(part)) check(part, true);
    };
    form.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-single] [data-chip]");
      if (chip) pickChip(chip);
      if (e.target.closest("[data-parked]")) e.preventDefault();
    });
    form.addEventListener("keydown", (e) => {
      const chip = e.target.closest?.("[data-single] [data-chip]");
      if (!chip || !["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
      e.preventDefault();
      const all = [...chip.parentElement.children];
      const next = all[(all.indexOf(chip) + (/Right|Down/.test(e.key) ? 1 : all.length - 1)) % all.length];
      pickChip(next);
      next.focus();
    });

    form.querySelector("[data-back]").addEventListener("click", () => part > 1 && show(part - 1));
    form.querySelector("[data-later]").addEventListener("click", () => {
      save();
      keep({ view: null });
      endCard("saved");
      announce(`Saved. Finish any time before ${EXPIRES}.`);
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      tried.add(part);
      if (!check(part)) return;
      if (part < 3) return show(part + 1);
      send(form.querySelector("[data-next]"));
    });

    /* ---------- checks ---------- */
    const chipsOf = (name) => form.querySelector(`[data-single="${name}"]`);
    const groupOf = (name) => form.querySelector(`[data-group="${name}"]`);
    const need = (v, msg) => (String(v ?? "").trim() ? "" : msg);
    function check(n, quiet = false) {
      const list = [];
      if (n === 1) {
        const phone = (A.phone || "").trim();
        list.push(
          [el("name"), need(A.name, "Enter your full name")],
          [el("title"), need(A.title, "Enter your job title")],
          [el("company"), need(A.company, "Enter the company you work for")],
          [el("email"), !A.email?.trim() ? "Enter your work email" : EMAIL_RE.test(A.email.trim()) ? "" : "Enter an email address like name@company.com"],
          [el("phone"), phone && !normalPhone(phone) ? "Enter all 11 digits, like 0802 555 0144, or leave it blank." : ""],
          [groupOf("how"), A.how ? "" : `Choose how you know ${c.first}.`, "n-how"],
        );
        if (A.how === "other") list.push([el("howOther"), need(A.howOther, `Say how you know ${c.her}`)]);
        list.push([chipsOf("length"), A.length ? "" : `Choose how long you’ve worked with ${c.her}.`, "n-length"]);
      }
      if (n === 2) {
        const s = parseMonth(A.start);
        const e = A.end && A.end !== "now" ? parseMonth(A.end) : null;
        list.push([groupOf("confirm"), A.confirm ? "" : "Choose yes or no.", "n-confirm"]);
        if (A.confirm === "no") list.push([el("differs"), need(A.differs, "Tell us what’s different, so we can check it")]);
        list.push(
          [el("start"), A.start ? "" : `Choose when ${c.she} started`],
          [el("end"), !A.end ? `Choose when ${c.she} left, or “Still employed”` : s && e && monthKey(e) < monthKey(s) ? "The end date can’t be before the start date" : ""],
          [chipsOf("type"), A.type ? "" : "Pick the employment type.", "n-type"],
        );
        for (const [key, label] of RATINGS) list.push([groupOf(`rate-${key}`), A[`rate-${key}`] ? "" : `Rate ${label.toLowerCase()} from 1 to 5.`, `n-rate-${key}`]);
        list.push([el("strengths"), need(A.strengths, `Tell us ${c.hers} key strengths`)], [groupOf("concern"), A.concern ? "" : "Choose no or yes.", "n-concern"]);
        if (A.concern === "yes") list.push([el("concernText"), need(A.concernText, "Tell us briefly what happened")]);
        list.push([el("leaving"), need(A.leaving, "Tell us what you know, or write “I don’t know”")]);
      }
      if (n === 3) {
        list.push(
          [chipsOf("rehire"), A.rehire ? "" : "Choose yes, no or not applicable.", "n-rehire"],
          [chipsOf("recommend"), A.recommend ? "" : "Choose yes or no.", "n-recommend"],
          [form.querySelector(".rf-declare__check"), A.declared ? "" : "Tick the box to confirm your answers are true.", "n-declared"],
        );
      }
      return report(list, quiet);
    }
  }

  /* ---------- P4-05: send, and tell the professional's dashboard ---------- */
  function send(btn) {
    btn.disabled = true;
    btn.classList.add("is-busy");
    btn.textContent = "Sending…";
    setTimeout(() => {
      keep({ a: A, state: "sent", sentOn: TODAY, view: null });
      const p = loadPro();
      if (p.review?.refs?.length === 2) {
        const refs = p.review.refs.map((r, k) => (k === i ? { ...r, status: "replied" } : r));
        const both = refs.every((r) => r.status === "replied");
        const waiting = ["asked", "one", "expired"].includes(p.review.state);
        const other = refs[1 - i].name.split(/\s+/)[0];
        const me = ref.name.split(/\s+/)[0];
        savePro({
          review: {
            ...p.review,
            refs,
            ...(waiting
              ? both
                ? { state: "review", latest: { at: TODAY.at, text: "Both referees have replied! We’re now checking your identity, credentials and references." } }
                : { state: "one", latest: { at: TODAY.at, text: `${me} has replied. It remains ${other}.` } }
              : {}),
          },
        });
      }
      endCard("sent");
      announce("Reference sent. Thank you.");
    }, still() ? 200 : 900);
  }

  /* ---------- start ---------- */
  const m = mine();
  if (m.state === "sent") endCard(asked === "sent" ? "sent" : "already");
  else if (expired()) endCard("expired");
  else if (m.view === "saved") {
    keep({ view: null });
    endCard("saved");
  } else drawForm();

  if (import.meta.env?.DEV || c.params.has("preview")) addPicker(c.i);
}

function addPicker(i) {
  const box = document.createElement("div");
  box.className = "bz-picker";
  box.innerHTML = `<label>Preview state<select>${optionsHtml(STATES, "").replace('<option value=""></option>', '<option value="">Choose a frame</option>')}</select></label><label>Referee<select data-who><option value="0"${i === 0 ? " selected" : ""}>Referee 1</option><option value="1"${i === 1 ? " selected" : ""}>Referee 2</option></select></label><a href="/professional/reference-email.html?ref=${i}">P4-01 The email</a>`;
  box.querySelector("select").addEventListener("change", (e) => {
    if (!e.target.value) return;
    const url = new URL(location.href);
    url.searchParams.set("state", e.target.value);
    location.href = url;
  });
  box.querySelector("[data-who]").addEventListener("change", (e) => {
    const url = new URL(location.href);
    url.searchParams.set("ref", e.target.value);
    location.href = url;
  });
  document.body.append(box);
}
