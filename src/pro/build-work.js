/**
 * Step 2, Work history (P2-02 roles and qualifications, P2-02a add or edit a
 * role, P2-02b the graduate track's degree, NYSC and starting areas).
 */
import {
  esc, monthLabel, monthKey, parseMonth, spanMonths, spanText, sortRoles, NOW,
  EMPLOYMENT_TYPES, INDUSTRIES, DEGREE_CLASSES, UNIVERSITIES, START_AREAS,
} from "./profile.js";
import { field, area, select, optionsHtml, monthOptions, yearOptions, chips, fileBox, report, setNote, nid, grow } from "./build-ui.js";

const ICON = {
  work: `<span class="pb-item__icon" aria-hidden="true"><img src="/assets/pro/i-work.svg" width="20" height="20" alt="" /></span>`,
  school: `<span class="pb-item__icon" aria-hidden="true"><img src="/assets/pro/i-school.svg" width="20" height="20" alt="" /></span>`,
  add: `<img src="/assets/pro/i-add.svg" width="20" height="20" alt="" />`,
};

/* opts.root: where to draw (default [data-work]); opts.only: "roles" or
   "quals" draws one half, for F8's separate Experience and Education panels */
export function initWork(ctx, opts = {}) {
  const root = opts.root || document.querySelector("[data-work]");
  let editing = null; /* { kind: "role" | "qual", id } — id null for a new one */
  let tried = false;

  const grad = () => !!ctx.pro.graduate;

  function roleCard(r) {
    const dates = `${monthLabel(r.start)} to ${r.end ? monthLabel(r.end) : "now"} · ${spanText(spanMonths(r.start, r.end))}`;
    return `<article class="pb-item" data-role="${r.id}">
      <div class="pb-item__head">${ICON.work}
        <div class="pb-item__copy"><h3 class="pb-item__title">${esc(r.title)}</h3><p class="pb-item__org">${esc(r.company)}</p><p class="pb-item__meta">${dates}</p></div>
        <button type="button" class="pb-edit" data-edit-role="${r.id}" aria-label="Edit ${esc(r.title)} at ${esc(r.company)}">Edit</button>
      </div>
      <p class="pb-item__pills"><span class="pb-pill">${esc(r.type)}</span><span class="pb-pill">${esc(r.industry)}</span></p>
    </article>`;
  }

  function roleEditor(r = {}) {
    const titleId = nid("ed");
    const typeNote = nid();
    const now = r.id ? !r.end : false;
    return `<div class="pb-editor" role="group" aria-labelledby="${titleId}" data-editor="role">
      <h3 class="pb-editor__title" id="${titleId}" tabindex="-1">${r.id ? "Edit role" : "Add a role"}</h3>
      <div class="pb-row">${field({ name: "company", label: "Company", value: r.company || "", attrs: 'autocomplete="organization"' })}${field({ name: "jobTitle", label: "Job title", value: r.title || "", attrs: 'autocomplete="organization-title"' })}</div>
      <div class="pb-row">${select({ name: "start", label: "Start", options: monthOptions(monthKey(r.start)), value: monthKey(r.start) })}${select({ name: "end", label: "End", options: monthOptions(monthKey(r.end)), value: now ? "" : monthKey(r.end), attrs: now ? "disabled" : "" })}</div>
      <label class="pb-check"><input type="checkbox" name="now"${now ? " checked" : ""} /><span class="bz-check__box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" /></svg></span><span>I work here now</span></label>
      <div class="pb-sub-q"><p class="pb-label" id="${typeNote}-l">Employment type</p>
        <div class="bz-chips pb-chips" role="group" aria-labelledby="${typeNote}-l" aria-describedby="${typeNote}" data-single="type">${chips(EMPLOYMENT_TYPES, r.type ? [r.type] : [])}</div>
        <p class="au-note" id="${typeNote}" hidden></p></div>
      ${select({ name: "industry", label: "Industry", options: optionsHtml(INDUSTRIES, r.industry), value: r.industry || "", hint: "Pick from the list so employers can filter by it." })}
      ${area({ name: "resp", label: "Responsibilities", value: r.resp || "" })}
      ${area({ name: "ach", label: "Achievements", value: r.ach || "", hint: "Optional. One or two results with numbers work best." })}
      <div class="pb-editor__foot">
        ${r.id ? `<button type="button" class="pb-text-btn" data-remove-role="${r.id}">Remove this role</button>` : ""}
        <button type="button" class="pb-btn pb-btn--ghost" data-cancel>Cancel</button>
        <button type="button" class="pb-btn pb-btn--primary" data-save-role>Save role</button>
      </div>
    </div>`;
  }

  function qualCard(q) {
    const meta = [q.year, q.cls].filter(Boolean).join(" · ");
    return `<article class="pb-item" data-qual="${q.id}">
      <div class="pb-item__head">${ICON.school}
        <div class="pb-item__copy"><h3 class="pb-item__title">${esc(q.name)}</h3><p class="pb-item__org">${esc(q.school)}</p><p class="pb-item__meta">${esc(meta)}</p></div>
        <button type="button" class="pb-edit" data-edit-qual="${q.id}" aria-label="Edit ${esc(q.name)}">Edit</button>
      </div>
    </article>${fileBox(`qual-${q.id}`, ctx.P.files[`qual-${q.id}`], { label: `Upload your ${q.name} certificate` })}`;
  }

  function qualEditor(q = {}) {
    const titleId = nid("ed");
    const clsNote = nid();
    return `<div class="pb-editor" role="group" aria-labelledby="${titleId}" data-editor="qual">
      <h3 class="pb-editor__title" id="${titleId}" tabindex="-1">${q.id ? "Edit qualification" : "Add a qualification"}</h3>
      ${field({ name: "qualName", label: "Qualification", value: q.name || "", hint: "For example BSc Accounting or MBA." })}
      <div class="pb-row">${field({ name: "school", label: "Institution", value: q.school || "" })}${select({ name: "year", label: "Year", options: yearOptions(q.year, NOW.y - 50, NOW.y), value: q.year || "" })}</div>
      <div class="pb-sub-q"><p class="pb-label" id="${clsNote}-l">Class or grade (optional)</p>
        <div class="bz-chips pb-chips" role="group" aria-labelledby="${clsNote}-l" data-single="cls">${chips([...DEGREE_CLASSES, "Distinction", "Merit"], q.cls ? [q.cls] : [])}</div></div>
      <div class="pb-editor__foot">
        ${q.id ? `<button type="button" class="pb-text-btn" data-remove-qual="${q.id}">Remove this qualification</button>` : ""}
        <button type="button" class="pb-btn pb-btn--ghost" data-cancel>Cancel</button>
        <button type="button" class="pb-btn pb-btn--primary" data-save-qual>Save qualification</button>
      </div>
    </div>`;
  }

  const addBtn = (kind, text) => `<button type="button" class="pb-add" data-add="${kind}">${ICON.add}${text}</button>`;

  function rolesSection() {
    const roles = sortRoles(ctx.P.roles);
    const g = grad();
    let list = roles.map((r) => (editing?.kind === "role" && editing.id === r.id ? roleEditor(r) : roleCard(r))).join("");
    if (editing?.kind === "role" && !editing.id) list += roleEditor(editing.draft);
    else list += addBtn("role", roles.length ? "Add another role" : g ? "Add a role or internship" : "Add a role");
    return `<section class="pb-section" aria-labelledby="q-roles">
      <div><h2 class="pb-q" id="q-roles">${g ? "Roles and internships" : "Roles you’ve held"}</h2>${g ? `<p class="pb-q-sub">Optional. Add internships, your NYSC posting or part-time work.</p>` : ""}</div>
      <div class="pb-list" data-roles-list>${list}</div>
      <p class="au-note is-error" id="n-roles" hidden></p>
    </section>`;
  }

  function qualsSection() {
    const quals = ctx.P.quals || [];
    let list = quals.map((q) => (editing?.kind === "qual" && editing.id === q.id ? qualEditor(q) : qualCard(q))).join("");
    if (editing?.kind === "qual" && !editing.id) list += qualEditor();
    else list += addBtn("qual", quals.length ? "Add another qualification" : "Add a qualification");
    return `<section class="pb-section" aria-labelledby="q-quals">
      <h2 class="pb-q" id="q-quals">Your qualifications</h2>
      <div class="pb-list" data-quals-list>${list}</div>
      <p class="au-note is-error" id="n-quals" hidden></p>
    </section>`;
  }

  function degreeSection() {
    const g = ctx.P.grad || {};
    const nysc = [
      ["not-started", "Not started yet", ""],
      ["serving", "Serving now", "Upload your call-up letter now and your certificate when you finish."],
      ["completed", "Completed", "Upload your discharge or exemption certificate."],
    ];
    const nyscFile = g.nysc === "serving" || g.nysc === "completed"
      ? fileBox("nysc", ctx.P.files.nysc, { label: g.nysc === "serving" ? "Upload your call-up letter" : "Upload your NYSC certificate", what: "letter" })
      : "";
    return `<section class="pb-section" aria-labelledby="q-degree">
        <h2 class="pb-q" id="q-degree">Your degree</h2>
        <div class="pb-row">${select({ name: "gSchool", label: "Institution", options: optionsHtml(UNIVERSITIES, g.school), value: g.school || "" })}${field({ name: "gCourse", label: "Course", value: g.course || "" })}</div>
        <div class="pb-row pb-row--half">${select({ name: "gYear", label: "Graduation year", options: yearOptions(g.year, NOW.y - 10, NOW.y + 1), value: g.year || "" })}</div>
        <div class="pb-sub-q"><p class="pb-label" id="q-class">Degree class</p>
          <div class="bz-chips pb-chips" role="group" aria-labelledby="q-class" aria-describedby="n-class" data-single="gCls">${chips(DEGREE_CLASSES, g.cls ? [g.cls] : [])}</div>
          <p class="au-note" id="n-class" hidden></p></div>
      </section>
      <fieldset class="pb-section" aria-describedby="n-nysc">
        <legend class="pb-q">NYSC</legend>
        <div class="pb-radios">${nysc
          .map(([v, t, sub]) => `<label class="pb-radio"><input type="radio" name="gNysc" value="${v}"${g.nysc === v ? " checked" : ""} /><span class="pb-radio__dot"></span><span>${t}${sub && g.nysc === v ? `<span class="pb-radio__sub">${sub}</span>` : ""}</span></label>`)
          .join("")}</div>
        <p class="au-note is-error" id="n-nysc" hidden></p>
        <div data-nysc-file>${nyscFile}</div>
        <p class="au-note is-error" id="n-nysc-file" hidden></p>
      </fieldset>
      <section class="pb-section" aria-labelledby="q-areas">
        <div><h2 class="pb-q" id="q-areas">Areas you want to start in</h2><p class="pb-q-sub" id="q-areas-sub">Pick up to three.</p></div>
        <div class="bz-chips pb-chips" role="group" aria-labelledby="q-areas" aria-describedby="q-areas-sub n-areas" data-areas>${chips(START_AREAS, g.areas || [])}</div>
        <p class="au-note" id="n-areas" data-hint="" hidden></p>
      </section>
      <p class="pb-note"><img src="/assets/pro/i-lock.svg" width="18" height="18" alt="" />Employers can filter graduates by degree class, NYSC status and graduation year, never by age.</p>`;
  }

  function render(focusSel) {
    if (opts.only === "roles") root.innerHTML = rolesSection();
    else if (opts.only === "quals") root.innerHTML = grad() ? degreeSection() : qualsSection();
    else root.innerHTML = grad()
      ? `${rolesSection()}${degreeSection()}`
      : `${rolesSection()}${qualsSection()}<p class="pb-note"><img src="/assets/pro/i-info.svg" width="18" height="18" alt="" />Your referees will be asked to confirm these roles, so keep the dates accurate.</p>`;
    root.querySelectorAll("textarea").forEach(grow);
    if (focusSel) root.querySelector(focusSel)?.focus();
    if (tried) check(true);
    ctx.changed();
  }

  /* ---------- editor ---------- */
  const ed = () => root.querySelector("[data-editor]");
  const picked = (group) => group?.querySelector('[aria-pressed="true"]')?.dataset.chip || "";

  function saveRole(quiet = false) {
    const e = ed();
    if (!e) return;
    if (!quiet) e.dataset.tried = "1";
    const f = (n) => e.querySelector(`[name="${n}"]`);
    const now = f("now").checked;
    const start = parseMonth(f("start").value);
    const end = now ? null : parseMonth(f("end").value);
    const typeGroup = e.querySelector('[data-single="type"]');
    const ok = report([
      [f("company"), f("company").value.trim() ? "" : "Enter the company name"],
      [f("jobTitle"), f("jobTitle").value.trim() ? "" : "Enter your job title"],
      [f("start"), start ? "" : "Choose when you started"],
      [f("end"), now || end ? (end && start && end.y * 12 + end.m < start.y * 12 + start.m ? "End must be after the start" : "") : "Choose when you left, or tick “I work here now”"],
      [typeGroup, picked(typeGroup) ? "" : "Pick the employment type", typeGroup.getAttribute("aria-describedby")],
      [f("industry"), f("industry").value ? "" : "Choose the industry"],
      [f("resp"), f("resp").value.trim() ? "" : "Say what you did in a sentence or two"],
    ], quiet);
    if (!ok || quiet) return;
    const role = {
      id: editing.id || `r${Date.now()}`, company: f("company").value.trim(), title: f("jobTitle").value.trim(),
      start, end, type: picked(typeGroup), industry: f("industry").value, resp: f("resp").value.trim(), ach: f("ach").value.trim(),
    };
    const roles = (ctx.P.roles || []).filter((r) => r.id !== role.id);
    ctx.P.roles = [...roles, role];
    editing = null;
    ctx.save();
    render(`[data-edit-role="${role.id}"]`);
  }

  function saveQual(quiet = false) {
    const e = ed();
    if (!e) return;
    if (!quiet) e.dataset.tried = "1";
    const f = (n) => e.querySelector(`[name="${n}"]`);
    const ok = report([
      [f("qualName"), f("qualName").value.trim() ? "" : "Enter the qualification, like BSc Accounting"],
      [f("school"), f("school").value.trim() ? "" : "Enter where you studied"],
      [f("year"), f("year").value ? "" : "Choose the year you finished"],
    ], quiet);
    if (!ok || quiet) return;
    const q = { id: editing.id || `q${Date.now()}`, name: f("qualName").value.trim(), school: f("school").value.trim(), year: +f("year").value, cls: picked(e.querySelector('[data-single="cls"]')) };
    ctx.P.quals = [...(ctx.P.quals || []).filter((x) => x.id !== q.id), q];
    editing = null;
    ctx.save();
    render(`[data-edit-qual="${q.id}"]`);
  }

  function open(kind, id = null, draft = undefined) {
    editing = { kind, id, draft };
    render();
    ed()?.querySelector(".pb-editor__title")?.focus();
  }

  root.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.add) open(t.dataset.add);
    else if (t.dataset.editRole) open("role", t.dataset.editRole);
    else if (t.dataset.editQual) open("qual", t.dataset.editQual);
    else if (t.matches("[data-save-role]")) saveRole();
    else if (t.matches("[data-save-qual]")) saveQual();
    else if (t.matches("[data-cancel]")) {
      const back = editing.id ? `[data-edit-${editing.kind}="${editing.id}"]` : `[data-add="${editing.kind}"]`;
      editing = null;
      render(back);
    } else if (t.dataset.removeRole) {
      ctx.P.roles = ctx.P.roles.filter((r) => r.id !== t.dataset.removeRole);
      editing = null;
      ctx.save();
      render('[data-add="role"]');
    } else if (t.dataset.removeQual) {
      ctx.P.quals = ctx.P.quals.filter((q) => q.id !== t.dataset.removeQual);
      delete ctx.P.files[`qual-${t.dataset.removeQual}`];
      editing = null;
      ctx.save();
      render('[data-add="qual"]');
    } else if (t.dataset.chip) {
      const single = t.closest("[data-single]");
      const areas = t.closest("[data-areas]");
      if (single) {
        single.querySelectorAll(".bz-chip").forEach((c) => c.setAttribute("aria-pressed", String(c === t)));
        if (single.dataset.single === "gCls") setGrad({ cls: t.dataset.chip });
        if (single.dataset.single === "type") setNote(single.getAttribute("aria-describedby"), "");
      } else if (areas) {
        const on = t.getAttribute("aria-pressed") === "true";
        const count = areas.querySelectorAll('[aria-pressed="true"]').length;
        if (!on && count >= 3) return setNote("n-areas", "You can pick up to three. Unpick one first.");
        setNote("n-areas", "");
        t.setAttribute("aria-pressed", String(!on));
        setGrad({ areas: [...areas.querySelectorAll('[aria-pressed="true"]')].map((c) => c.dataset.chip) });
      }
    }
  });

  root.addEventListener("change", (e) => {
    const t = e.target;
    if (t.name === "now") {
      const end = ed().querySelector('[name="end"]');
      end.disabled = t.checked;
      if (t.checked) {
        end.value = "";
        end.closest(".bz-input").classList.remove("is-filled", "is-invalid");
        end.removeAttribute("aria-invalid");
        const n = document.getElementById(end.getAttribute("aria-describedby"));
        if (n) n.hidden = true;
      }
    } else if (t.name === "gNysc") {
      setGrad({ nysc: t.value });
      render(`[name="gNysc"][value="${t.value}"]`);
    }
  });

  root.addEventListener("input", (e) => {
    const t = e.target;
    if (t.name === "gSchool") setGrad({ school: t.value });
    else if (t.name === "gCourse") setGrad({ course: t.value.trim() });
    else if (t.name === "gYear") setGrad({ year: +t.value || "" });
  });
  root.addEventListener("change", (e) => {
    if (e.target.name === "gSchool") setGrad({ school: e.target.value });
    else if (e.target.name === "gYear") setGrad({ year: +e.target.value || "" });
  });

  /* after a failed save, clear each problem as it's fixed */
  const recheck = (e) => {
    const box = e.target.closest?.("[data-editor]");
    if (!box?.dataset.tried) return;
    setTimeout(() => (box.dataset.editor === "role" ? saveRole(true) : saveQual(true)), 0);
  };
  root.addEventListener("input", recheck);
  root.addEventListener("change", recheck);
  root.addEventListener("click", (e) => e.target.closest("[data-chip]") && recheck(e));

  function setGrad(patch) {
    ctx.P.grad = { ...(ctx.P.grad || {}), ...patch };
    ctx.save();
    if (tried) check(true);
  }

  /* ---------- Continue ---------- */
  function check(quiet = false) {
    if (ed()) {
      if (!quiet) {
        setNote(ed().dataset.editor === "role" ? "n-roles" : "n-quals", `Save or cancel the ${ed().dataset.editor === "role" ? "role" : "qualification"} you’re editing first.`);
        ed().querySelector("[data-save-role], [data-save-qual]")?.focus();
      }
      return false;
    }
    if (grad() && opts.only !== "roles") {
      const g = ctx.P.grad || {};
      const f = (n) => root.querySelector(`[name="${n}"]`);
      const nyscNeedsFile = (g.nysc === "serving" || g.nysc === "completed") && !ctx.P.files.nysc;
      return report([
        [f("gSchool"), g.school ? "" : "Choose where you studied"],
        [f("gCourse"), g.course ? "" : "Enter your course"],
        [f("gYear"), g.year ? "" : "Choose your graduation year"],
        [root.querySelector('[data-single="gCls"]'), g.cls ? "" : "Pick your degree class", "n-class"],
        [root.querySelector('[name="gNysc"]').closest(".pb-radios"), g.nysc ? "" : "Tell us where you are with NYSC", "n-nysc"],
        [root.querySelector("[data-nysc-file]"), nyscNeedsFile ? (g.nysc === "serving" ? "Upload your call-up letter" : "Upload your NYSC certificate") : "", "n-nysc-file"],
        [root.querySelector("[data-areas]"), g.areas?.length ? "" : "Pick at least one area", "n-areas"],
      ], quiet);
    }
    if (grad() && opts.only === "roles") return true;
    return report([
      [root.querySelector("[data-roles-list]"), ctx.P.roles?.length ? "" : "Add at least one role to continue.", "n-roles"],
      [root.querySelector("[data-quals-list]"), ctx.P.quals?.length ? "" : "Add your highest qualification to continue.", "n-quals"],
    ], quiet);
  }

  return {
    render: () => render(),
    /* F8: start again on a fresh copy, with no editor open */
    reset() {
      editing = null;
      tried = false;
      render();
    },
    check() {
      tried = true;
      return check(false);
    },
    /* the picker's P2-02a: "Add a role" with a sample typed in */
    draftRole: (r) => open("role", null, { ...r, id: undefined }),
    refreshFiles: () => render(),
  };
}
