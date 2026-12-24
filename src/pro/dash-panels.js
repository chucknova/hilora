/**
 * Skills and preferences: two editors, each used in two places.
 *   F2 steps 6 and 7 (P2-07 Your skills, P2-08 Your preferences) show them
 *   inline in the build form and save as you pick.
 *   F8's side panels (P8-06a/06c skills, P8-06b/06d preferences) open on a
 *   copy of what's saved; Cancel, the X, Esc or the backdrop drop the
 *   changes, Save keeps them.
 * Skills: search, pick up to 12, suggestions for your profession, suggest
 * one that isn't on the list. Preferences: salary, start date, way of
 * working, travel, relocating, plus offshore work and rotation for oil and
 * gas roles. Saved as `skills`, `skillIdeas` and `prefs`.
 */
import { loadPro, savePro } from "./account.js";
import { esc } from "./profile.js";
import { plural } from "./disciplines.js";
import { field, select, optionsHtml, chips, watchFields, report, setNote } from "./build-ui.js";
import { SKILLS, ALL_SKILLS, MAX_SKILLS, START_OPTIONS, WORK_MODES, ROTATIONS, groupOf } from "./dash-data.js";

const radios = (name, list, value) =>
  `<div class="pb-radios">${list.map(([v, t]) => `<label class="pb-radio"><input type="radio" name="${name}" value="${v}"${v === value ? " checked" : ""} /><span class="pb-radio__dot"></span><span>${esc(t)}</span></label>`).join("")}</div>`;

function openPanel(d) {
  d.showModal();
  d.querySelector(".pd-panel__body").scrollTop = 0;
}

/* ===================== skills editor ===================== */
export function skillsEditor(body, { announce, onChange = () => {}, level = 3 }) {
  let picked = [];
  let query = "";
  const h = `h${level}`;
  const pro = () => loadPro();
  const suggestedList = () => SKILLS[groupOf(pro().sector)] || SKILLS.General;
  const idea = () => body.querySelector('[name="idea"]');

  function draw() {
    const title = pro().title || "Accountant";
    body.innerHTML = `
      <section class="pb-section" aria-labelledby="sk-mine">
        <${h} class="pb-q" id="sk-mine">Your skills</${h}>
        <label class="pd-search"><img src="/assets/pro/dash/s-search.svg" width="20" height="20" alt="" /><span class="sr-only">Search skills</span><input type="search" placeholder="Search skills, like budgeting" autocomplete="off" spellcheck="false" aria-describedby="n-skill-search n-skills" data-skill-search /></label>
        <div class="pd-results" data-skill-results hidden></div>
        <p class="au-note" id="n-skill-search" hidden></p>
        <div class="pb-chips pd-chips" role="group" aria-labelledby="sk-mine" data-skill-picked></div>
        <p class="pd-count" id="n-skills" data-skill-count></p>
      </section>
      <section class="pb-section" aria-labelledby="sk-suggest">
        <${h} class="pb-q" id="sk-suggest">Suggested for ${esc(plural(title))}</${h}>
        <div class="pb-chips pd-chips" role="group" aria-labelledby="sk-suggest" data-skill-suggested></div>
      </section>
      <p class="pd-suggest-line" data-idea-line>Can’t find a skill? <button type="button" class="pd-textlink" data-idea-open aria-expanded="false" aria-controls="sk-idea">Suggest one</button></p>
      <section class="pd-idea" id="sk-idea" aria-labelledby="sk-idea-title" data-idea-box hidden>
        <${h} class="pd-idea__title" id="sk-idea-title">Suggest a skill</${h}>
        <p class="pd-idea__text">Tell us what’s missing. If our team approves it, we’ll add it to your profile, usually within 2 working days.</p>
        ${field({ name: "idea", label: "Skill", attrs: 'autocomplete="off" maxlength="60"' })}
        <div class="pd-idea__actions"><button type="button" class="pb-btn pb-btn--ghost pd-btn-lg" data-idea-send>Send suggestion</button><button type="button" class="pd-textlink" data-idea-cancel>Cancel</button></div>
      </section>
      <p class="pd-idea-sent" data-idea-sent hidden></p>`;
    drawChips();
    drawIdeaSent();
  }

  function drawChips() {
    const pickedBox = body.querySelector("[data-skill-picked]");
    pickedBox.innerHTML = picked.length ? chips(picked, picked) : `<p class="pd-empty">No skills yet. Search, or pick from the suggestions below.</p>`;
    const rest = suggestedList().filter((s) => !picked.includes(s));
    body.querySelector("[data-skill-suggested]").innerHTML = rest.length ? chips(rest, []) : `<p class="pd-empty">You’ve added all of these.</p>`;
    const count = body.querySelector("[data-skill-count]");
    count.textContent = `${picked.length} of ${MAX_SKILLS} selected`;
    count.classList.remove("is-error");
    body.querySelector("[data-skill-search]").removeAttribute("aria-invalid");
    drawResults();
  }

  function drawResults() {
    const box = body.querySelector("[data-skill-results]");
    const q = query.trim().toLowerCase();
    if (!q) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const hits = ALL_SKILLS.filter((s) => s.toLowerCase().includes(q) && !picked.includes(s)).slice(0, 10);
    box.hidden = false;
    box.innerHTML = hits.length
      ? `<p class="pd-results__label" id="sk-hits">Matching “${esc(query.trim())}”</p><div class="pb-chips pd-chips" role="group" aria-labelledby="sk-hits">${chips(hits, [])}</div>`
      : `<p class="pd-results__label">No skills match “${esc(query.trim())}”. <button type="button" class="pd-textlink" data-idea-open>Suggest it</button></p>`;
  }

  function drawIdeaSent() {
    const ideas = pro().skillIdeas || [];
    const line = body.querySelector("[data-idea-sent]");
    line.hidden = !ideas.length;
    line.innerHTML = ideas.length ? `<img src="/assets/pro/i-ok.svg" width="16" height="16" alt="" />You suggested ${ideas.map((i) => `“${esc(i)}”`).join(", ")}. We’ll let you know within 2 working days.` : "";
  }

  const countError = (text) => {
    const count = body.querySelector("[data-skill-count]");
    count.textContent = text;
    count.classList.add("is-error");
    return count;
  };
  const tooMany = () => announce(countError(`You can pick up to ${MAX_SKILLS}. Remove one to add another.`).textContent);

  body.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]");
    if (chip) {
      const name = chip.dataset.chip;
      const inPicked = !!chip.closest("[data-skill-picked]");
      const next = chip.nextElementSibling?.dataset.chip || chip.previousElementSibling?.dataset.chip;
      if (inPicked) picked = picked.filter((s) => s !== name);
      else if (picked.length >= MAX_SKILLS) return tooMany();
      else picked = [...picked, name];
      const fromResults = !!chip.closest("[data-skill-results]");
      drawChips();
      onChange(picked);
      announce(`${inPicked ? "Removed" : "Added"} ${name}. ${picked.length} of ${MAX_SKILLS} selected.`);
      /* keep focus where people were in the list */
      const where = fromResults ? body.querySelector("[data-skill-results]") : inPicked ? body.querySelector("[data-skill-picked]") : body.querySelector("[data-skill-suggested]");
      const target = (next && where?.querySelector(`[data-chip="${CSS.escape(next)}"]`)) || where?.querySelector("[data-chip]") || body.querySelector("[data-skill-search]");
      target?.focus();
      return;
    }
    if (e.target.closest("[data-idea-open]")) {
      const box = body.querySelector("[data-idea-box]");
      box.hidden = false;
      body.querySelector("[data-idea-line]").hidden = true;
      if (query.trim()) {
        idea().value = query.trim();
        idea().closest(".bz-input").classList.add("is-filled");
      }
      idea().focus();
      box.scrollIntoView({ block: "nearest" });
    } else if (e.target.closest("[data-idea-cancel]")) closeIdea();
    else if (e.target.closest("[data-idea-send]")) sendIdea();
  });

  function closeIdea() {
    body.querySelector("[data-idea-box]").hidden = true;
    const line = body.querySelector("[data-idea-line]");
    line.hidden = false;
    idea().value = "";
    idea().closest(".bz-input").classList.remove("is-filled");
    report([[idea(), ""]], true);
    line.querySelector("button").focus();
  }

  function sendIdea() {
    const v = idea().value.trim().replace(/\s+/g, " ");
    const known = ALL_SKILLS.find((s) => s.toLowerCase() === v.toLowerCase());
    const ideas = pro().skillIdeas || [];
    const problem = !v ? "Enter the skill you’d like us to add" : known ? `“${known}” is already on our list. Search for it above.` : ideas.some((i) => i.toLowerCase() === v.toLowerCase()) ? "You’ve already suggested this one." : "";
    if (!report([[idea(), problem]])) return;
    savePro({ skillIdeas: [...ideas, v] });
    closeIdea();
    drawIdeaSent();
    announce(`Thanks. We’ve sent “${v}” to our team.`);
  }

  body.addEventListener("input", (e) => {
    if (e.target.matches("[data-skill-search]")) {
      query = e.target.value;
      drawResults();
    }
  });
  body.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.matches("[data-skill-search]")) {
      e.preventDefault();
      const only = body.querySelectorAll("[data-skill-results] [data-chip]");
      if (only.length === 1) only[0].click();
    }
    if (e.key === "Enter" && e.target.name === "idea") {
      e.preventDefault();
      sendIdea();
    }
  });
  watchFields(body);

  return {
    set(list) {
      picked = [...(list || [])];
      query = "";
      draw();
    },
    get picked() {
      return picked;
    },
    /* at least one skill */
    check(quiet = false) {
      if (picked.length) return true;
      if (!quiet) {
        const search = body.querySelector("[data-skill-search]");
        countError("Pick at least one skill to continue.");
        search.setAttribute("aria-invalid", "true");
        search.focus();
      }
      return false;
    },
    focus: () => body.querySelector("[data-skill-search]").focus(),
  };
}

/* ===================== preferences editor ===================== */
/* how people are paid: [chip, field label, smallest amount that makes sense, errors] */
const PAY = {
  year: ["Yearly salary", "Per year, before tax", 100000, "Enter the salary you want each year", "Enter the yearly amount in naira, like 10,800,000"],
  day: ["Day rate", "Per day, before tax", 1000, "Enter the amount you want for a day", "Enter the daily amount in naira, like 85,000"],
  project: ["Project fee", "Per project, before tax", 5000, "Enter the amount you want for a project", "Enter the project amount in naira, like 600,000"],
};
export function prefsEditor(body, { onChange = () => {}, level = 3 }) {
  let d = {};
  let amounts = {}; /* what was typed for each kind, so a salary doesn't turn into a day rate */
  let tried = false;
  const h = `h${level}`;
  const form = { get elements() { return { salary: q('[name="salary"]'), start: q('[name="start"]'), offshore: q('[name="offshore"]'), rotation: q('[name="rotation"]') }; } };
  const q = (sel) => body.querySelector(sel);
  const naira = (n) => (n ? `₦${Number(n).toLocaleString("en-NG")}` : "");

  const amountHtml = () => (d.pay ? field({ name: "salary", label: PAY[d.pay][1], value: naira(d.salary), attrs: 'inputmode="numeric" autocomplete="off"' }) : "");
  function draw() {
    const pro = loadPro();
    const city = pro.profile?.city || "Lagos";
    const offshore = groupOf(pro.sector) === "Oil and gas";
    body.innerHTML = `
      <section class="pb-section" aria-labelledby="pf-salary">
        <${h} class="pb-q" id="pf-salary">Pay expectation</${h}>
        <div class="pb-chips pd-chips" role="group" aria-labelledby="pf-salary" data-pay>${chips(Object.values(PAY).map(([name]) => name), d.pay ? [PAY[d.pay][0]] : [])}</div>
        <p class="au-note" id="n-pay" hidden></p>
        <div data-amount>${amountHtml()}</div>
        <p class="pb-note"><img src="/assets/pro/dash/lock.svg" width="18" height="18" alt="" />Hidden from employers until you accept their request to contact you.</p>
      </section>
      <section class="pb-section" aria-labelledby="pf-start">
        <${h} class="pb-q" id="pf-start">When can you start?</${h}>
        ${select({ name: "start", label: "Available from", options: optionsHtml(START_OPTIONS, d.start), value: d.start || "" })}
      </section>
      <fieldset class="pb-section" aria-describedby="n-modes">
        <legend class="pb-q">How do you want to work?</legend>
        <div class="pb-chips pd-chips" data-modes>${chips(WORK_MODES, d.modes || [])}</div>
        <p class="au-note" id="n-modes" hidden></p>
      </fieldset>
      <section class="pb-section" aria-labelledby="pf-travel">
        <${h} class="pb-q" id="pf-travel">Travel and relocation</${h}>
        <fieldset class="pd-sub" aria-describedby="n-travel">
          <legend class="sr-only">Travel for work</legend>
          ${radios("travel", [["yes", "Happy to travel for work"], ["no", "I’d rather not travel"]], d.travel)}
          <p class="au-note" id="n-travel" hidden></p>
        </fieldset>
        <fieldset class="pd-sub" aria-describedby="n-move">
          <legend class="pd-sub__q">Open to relocating?</legend>
          <div class="pb-chips pd-chips" data-move>${chips([`No, ${city} only`, "Within Nigeria", "Outside Nigeria"], d.move ? [d.move] : [])}</div>
          <p class="au-note" id="n-move" hidden></p>
        </fieldset>
      </section>
      ${offshore ? `
      <fieldset class="pb-section" aria-describedby="n-offshore">
        <legend class="pb-q">Offshore work</legend>
        <p class="pb-q-sub">Shown because you picked an oil and gas role.</p>
        ${radios("offshore", [["yes", "Yes, I’ll work offshore"], ["no", "Onshore only"]], d.offshore)}
        <p class="au-note" id="n-offshore" hidden></p>
        <div data-rotation${d.offshore === "yes" ? "" : " hidden"}>${select({ name: "rotation", label: "Rotation pattern", options: optionsHtml(ROTATIONS, d.rotation), value: d.rotation || "" })}</div>
      </fieldset>` : ""}`;
    ["n-pay", "n-modes", "n-travel", "n-move", "n-offshore"].forEach((id) => setNote(id, ""));
  }

  function check(quiet) {
    const offshore = !!form.elements.offshore;
    const [, , least, empty, low] = PAY[d.pay] || [];
    return report([
      [q("[data-pay]"), d.pay ? "" : "Choose how you’d like to be paid.", "n-pay"],
      [form.elements.salary, !d.salary ? empty : d.salary < least ? low : ""],
      [form.elements.start, d.start ? "" : "Choose when you can start"],
      [q("[data-modes]"), d.modes?.length ? "" : "Pick at least one way of working.", "n-modes"],
      [q('[aria-describedby="n-travel"] .pb-radios'), d.travel ? "" : "Choose whether you’re happy to travel.", "n-travel"],
      [q("[data-move]"), d.move ? "" : "Choose whether you’d move for work.", "n-move"],
      ...(offshore
        ? [
            [q('[aria-describedby="n-offshore"] .pb-radios'), d.offshore ? "" : "Choose offshore or onshore.", "n-offshore"],
            ...(d.offshore === "yes" ? [[form.elements.rotation, d.rotation ? "" : "Choose a rotation pattern"]] : []),
          ]
        : []),
    ], quiet);
  }

  /* what's kept: no offshore answers unless they apply */
  function value() {
    const keep = { ...d };
    if (!form.elements.offshore) {
      delete keep.offshore;
      delete keep.rotation;
    } else if (keep.offshore !== "yes") delete keep.rotation;
    return keep;
  }

  const changed = () => {
    if (tried) check(true);
    onChange(value());
  };

  body.addEventListener("input", (e) => {
    if (e.target.name === "salary") {
      const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
      d.salary = digits ? Number(digits) : 0;
      amounts[d.pay] = d.salary;
      e.target.value = naira(d.salary);
      changed();
    }
  });
  body.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "start") d.start = t.value;
    else if (t.name === "travel") d.travel = t.value;
    else if (t.name === "rotation") d.rotation = t.value;
    else if (t.name === "offshore") {
      d.offshore = t.value;
      q("[data-rotation]").hidden = t.value !== "yes";
    } else return;
    changed();
  });
  body.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]");
    if (!chip) return;
    const name = chip.dataset.chip;
    if (chip.closest("[data-pay]")) {
      const kind = Object.keys(PAY).find((k) => PAY[k][0] === name);
      if (kind !== d.pay) {
        d.pay = kind;
        d.salary = amounts[kind] || 0;
        q("[data-amount]").innerHTML = amountHtml();
        chip.parentElement.querySelectorAll("[data-chip]").forEach((c) => c.setAttribute("aria-pressed", c === chip));
      }
    } else if (chip.closest("[data-modes]")) {
      const on = chip.getAttribute("aria-pressed") !== "true";
      chip.setAttribute("aria-pressed", on);
      d.modes = WORK_MODES.filter((m) => (m === name ? on : (d.modes || []).includes(m)));
    } else if (chip.closest("[data-move]")) {
      d.move = name;
      chip.parentElement.querySelectorAll("[data-chip]").forEach((c) => c.setAttribute("aria-pressed", c === chip));
    } else return;
    changed();
  });
  watchFields(body);

  return {
    set(prefs) {
      d = structuredClone(prefs || {});
      if (d.salary && !d.pay) d.pay = "year"; /* saved before there was a choice */
      amounts = d.pay ? { [d.pay]: d.salary } : {};
      tried = false;
      draw();
    },
    value,
    check(quiet = false) {
      tried = true;
      return check(quiet);
    },
    focus: () => (q("[data-pay] [aria-pressed=true]") || q("[data-pay] button")).focus(),
  };
}

/* ===================== F8 side panels (P8-06a/c, P8-06b/d) ===================== */
export function initSkills({ announce, onSave }) {
  const panel = document.querySelector("[data-skills-panel]");
  const form = panel.querySelector("[data-skills-form]");
  const editor = skillsEditor(panel.querySelector("[data-skills-body]"), { announce });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!editor.check()) return;
    savePro({ skills: editor.picked });
    panel.close();
    onSave();
    announce(`Skills saved. ${editor.picked.length} added.`);
    document.querySelector("[data-open-skills]")?.focus();
  });

  return {
    open() {
      editor.set(loadPro().skills || []);
      openPanel(panel);
      editor.focus();
    },
  };
}

export function initPrefs({ announce, onSave }) {
  const panel = document.querySelector("[data-prefs-panel]");
  const form = panel.querySelector("[data-prefs-form]");
  const editor = prefsEditor(panel.querySelector("[data-prefs-body]"), {});

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!editor.check()) return;
    savePro({ prefs: editor.value() });
    panel.close();
    onSave();
    announce("Preferences saved.");
    document.querySelector("[data-open-prefs]")?.focus();
  });

  return {
    open() {
      editor.set(loadPro().prefs || {});
      openPanel(panel);
      editor.focus();
    },
  };
}
