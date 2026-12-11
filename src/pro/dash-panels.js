/**
 * The two "Finish your profile" side panels on the F3 dashboard.
 *   P3-08  Your skills: search, pick up to 12, suggestions for your profession
 *   P3-08a Suggest a skill that isn't on the list
 *   P3-09  Your preferences: salary, start date, way of working, travel, relocating
 *   P3-09a + offshore work and rotation, for oil and gas roles
 * Each opens on a copy of what's saved; Cancel, the X, Esc or the backdrop
 * drop the changes, Save keeps them (`skills`, `skillIdeas`, `prefs`).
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

/* ===================== P3-08 / P3-08a Your skills ===================== */
export function initSkills({ announce, onSave }) {
  const panel = document.querySelector("[data-skills-panel]");
  const form = panel.querySelector("[data-skills-form]");
  const body = panel.querySelector("[data-skills-body]");
  let picked = [];
  let query = "";
  let ideaSent = "";

  const pro = () => loadPro();
  const suggestedList = () => SKILLS[groupOf(pro().sector)] || SKILLS.General;

  function draw() {
    const title = pro().title || "Accountant";
    body.innerHTML = `
      <section class="pb-section" aria-labelledby="sk-mine">
        <h3 class="pb-q" id="sk-mine">Your skills</h3>
        <label class="pd-search"><img src="/assets/pro/dash/s-search.svg" width="20" height="20" alt="" /><span class="sr-only">Search skills</span><input type="search" placeholder="Search skills, like budgeting" autocomplete="off" spellcheck="false" aria-describedby="n-skill-search" data-skill-search /></label>
        <div class="pd-results" data-skill-results hidden></div>
        <p class="au-note" id="n-skill-search" hidden></p>
        <div class="pb-chips pd-chips" role="group" aria-labelledby="sk-mine" data-skill-picked></div>
        <p class="pd-count" id="n-skills" data-skill-count></p>
      </section>
      <section class="pb-section" aria-labelledby="sk-suggest">
        <h3 class="pb-q" id="sk-suggest">Suggested for ${esc(plural(title))}</h3>
        <div class="pb-chips pd-chips" role="group" aria-labelledby="sk-suggest" data-skill-suggested></div>
      </section>
      <p class="pd-suggest-line" data-idea-line>Can’t find a skill? <button type="button" class="pd-textlink" data-idea-open aria-expanded="false" aria-controls="sk-idea">Suggest one</button></p>
      <section class="pd-idea" id="sk-idea" aria-labelledby="sk-idea-title" data-idea-box hidden>
        <h3 class="pd-idea__title" id="sk-idea-title">Suggest a skill</h3>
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

  const tooMany = () => {
    const count = body.querySelector("[data-skill-count]");
    count.textContent = `You can pick up to ${MAX_SKILLS}. Remove one to add another.`;
    count.classList.add("is-error");
    announce(count.textContent);
  };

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
        const input = form.elements.idea;
        input.value = query.trim();
        input.closest(".bz-input").classList.add("is-filled");
      }
      form.elements.idea.focus();
      box.scrollIntoView({ block: "nearest" });
    } else if (e.target.closest("[data-idea-cancel]")) closeIdea();
    else if (e.target.closest("[data-idea-send]")) sendIdea();
  });

  function closeIdea() {
    body.querySelector("[data-idea-box]").hidden = true;
    const line = body.querySelector("[data-idea-line]");
    line.hidden = false;
    form.elements.idea.value = "";
    form.elements.idea.closest(".bz-input").classList.remove("is-filled");
    report([[form.elements.idea, ""]], true);
    line.querySelector("button").focus();
  }

  function sendIdea() {
    const v = form.elements.idea.value.trim().replace(/\s+/g, " ");
    const known = ALL_SKILLS.find((s) => s.toLowerCase() === v.toLowerCase());
    const ideas = pro().skillIdeas || [];
    const problem = !v ? "Enter the skill you’d like us to add" : known ? `“${known}” is already on our list. Search for it above.` : ideas.some((i) => i.toLowerCase() === v.toLowerCase()) ? "You’ve already suggested this one." : "";
    if (!report([[form.elements.idea, problem]])) return;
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
  watchFields(form);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!picked.length) {
      const count = body.querySelector("[data-skill-count]");
      count.textContent = "Pick at least one skill to save.";
      count.classList.add("is-error");
      body.querySelector("[data-skill-search]").focus();
      return;
    }
    savePro({ skills: picked });
    panel.close();
    onSave();
    announce(`Skills saved. ${picked.length} added.`);
    document.querySelector("[data-open-skills]")?.focus();
  });

  return {
    open() {
      picked = [...(pro().skills || [])];
      query = "";
      draw();
      openPanel(panel);
      body.querySelector("[data-skill-search]").focus();
    },
  };
}

/* ===================== P3-09 / P3-09a Your preferences ===================== */
export function initPrefs({ announce, onSave }) {
  const panel = document.querySelector("[data-prefs-panel]");
  const form = panel.querySelector("[data-prefs-form]");
  const body = panel.querySelector("[data-prefs-body]");
  let d = {};
  let tried = false;

  const naira = (n) => (n ? `₦${Number(n).toLocaleString("en-NG")}` : "");

  function draw() {
    const pro = loadPro();
    const city = pro.profile?.city || "Lagos";
    const offshore = groupOf(pro.sector) === "Oil and gas";
    body.innerHTML = `
      <section class="pb-section" aria-labelledby="pf-salary">
        <h3 class="pb-q" id="pf-salary">Salary expectation</h3>
        ${field({ name: "salary", label: "Per year, before tax", value: naira(d.salary), attrs: 'inputmode="numeric" autocomplete="off"' })}
        <p class="pb-note"><img src="/assets/pro/dash/lock.svg" width="18" height="18" alt="" />Hidden from employers until you accept their request to contact you.</p>
      </section>
      <section class="pb-section" aria-labelledby="pf-start">
        <h3 class="pb-q" id="pf-start">When can you start?</h3>
        ${select({ name: "start", label: "Available from", options: optionsHtml(START_OPTIONS, d.start), value: d.start || "" })}
      </section>
      <fieldset class="pb-section" aria-describedby="n-modes">
        <legend class="pb-q">How do you want to work?</legend>
        <div class="pb-chips pd-chips" data-modes>${chips(WORK_MODES, d.modes || [])}</div>
        <p class="au-note" id="n-modes" hidden></p>
      </fieldset>
      <section class="pb-section" aria-labelledby="pf-travel">
        <h3 class="pb-q" id="pf-travel">Travel and relocation</h3>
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
  }

  function check(quiet) {
    const offshore = !!form.elements.offshore;
    const salary = form.elements.salary.value.replace(/\D/g, "");
    return report([
      [form.elements.salary, !salary ? "Enter the salary you want each year" : Number(salary) < 100000 ? "Enter the yearly amount in naira, like 10,800,000" : ""],
      [form.elements.start, d.start ? "" : "Choose when you can start"],
      [body.querySelector("[data-modes]"), d.modes?.length ? "" : "Pick at least one way of working.", "n-modes"],
      [body.querySelector('[aria-describedby="n-travel"] .pb-radios'), d.travel ? "" : "Choose whether you’re happy to travel.", "n-travel"],
      [body.querySelector("[data-move]"), d.move ? "" : "Choose whether you’d move for work.", "n-move"],
      ...(offshore
        ? [
            [body.querySelector('[aria-describedby="n-offshore"] .pb-radios'), d.offshore ? "" : "Choose offshore or onshore.", "n-offshore"],
            ...(d.offshore === "yes" ? [[form.elements.rotation, d.rotation ? "" : "Choose a rotation pattern"]] : []),
          ]
        : []),
    ], quiet);
  }

  body.addEventListener("input", (e) => {
    if (e.target.name === "salary") {
      const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 12);
      d.salary = digits ? Number(digits) : 0;
      e.target.value = naira(d.salary);
    }
    if (tried) check(true);
  });
  body.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "start") d.start = t.value;
    if (t.name === "travel") d.travel = t.value;
    if (t.name === "rotation") d.rotation = t.value;
    if (t.name === "offshore") {
      d.offshore = t.value;
      body.querySelector("[data-rotation]").hidden = t.value !== "yes";
    }
    if (tried) check(true);
  });
  body.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]");
    if (!chip) return;
    const name = chip.dataset.chip;
    if (chip.closest("[data-modes]")) {
      const on = chip.getAttribute("aria-pressed") !== "true";
      chip.setAttribute("aria-pressed", on);
      d.modes = WORK_MODES.filter((m) => (m === name ? on : (d.modes || []).includes(m)));
    } else if (chip.closest("[data-move]")) {
      d.move = name;
      chip.parentElement.querySelectorAll("[data-chip]").forEach((c) => c.setAttribute("aria-pressed", c === chip));
    }
    if (tried) check(true);
  });
  watchFields(form);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    tried = true;
    if (!check(false)) return;
    const keep = { ...d };
    if (!form.elements.offshore) {
      delete keep.offshore;
      delete keep.rotation;
    } else if (keep.offshore !== "yes") delete keep.rotation;
    savePro({ prefs: keep });
    panel.close();
    onSave();
    announce("Preferences saved.");
    document.querySelector("[data-open-prefs]")?.focus();
  });

  return {
    open() {
      d = structuredClone(loadPro().prefs || {});
      tried = false;
      draw();
      ["n-modes", "n-travel", "n-move", "n-offshore"].forEach((id) => setNote(id, ""));
      openPanel(panel);
      form.elements.salary.focus();
    },
  };
}
