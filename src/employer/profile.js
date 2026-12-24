/**
 * E2 view a profile (Figma 851:4605): a side panel over the search results.
 *
 *   /employer/profile.html?id=<person id from talent.js>   (default amaka)
 *   E2-01   contact details hidden until the person accepts your request
 *   E2-01a  contact released: ?state=released, or the id is in the account's
 *           "released" list (the unlock flow, E4-06, will add it)
 *   E2-01b  recently placed: someone placed through Hilora (Yinka), or ?state=placed
 *
 * Closing the panel goes back to the search the employer came from, or shows
 * the default search underneath. Message and Shortlist open the verify prompt
 * (E3-01, company.js) until the company is verified; after that Shortlist
 * opens E4-02 (shortlists.js) and Message opens E5-01 (messages.js).
 */
import { loadAccount } from "./account.js";
import { personOf, PRO_FILTERS, PROFILE_FRAMES, profileOf } from "./talent.js";
import { addPicker, esc } from "./shell.js";
import { VERIFY_FRAMES, isVerifyPreview, verifyPickerKey } from "./company.js";
import { openUpgrade } from "./billing.js";
import { planNeeded } from "./plan-access.js";
import { SHORTLIST_FRAMES } from "./shortlists.js";

export function initProfile() {
  const params = new URLSearchParams(location.search);
  const p = personOf(params.get("id")) || personOf("amaka");
  const state = params.get("state");
  /* above the plan: search stays, with the upgrade pop-up and nothing about who it was */
  const need = state ? null : planNeeded(p);
  if (need) {
    document.querySelector("[data-profile]").remove();
    history.replaceState(null, "", "/employer/search.html");
    document.title = "Search talent · Hilora";
    openUpgrade(need, p.years, document.getElementById("main"));
    return;
  }
  const pf = profileOf(p);
  const placed = p.placed || state === "placed";
  const released = !placed && (state === "released" || (loadAccount().released || []).includes(p.id));
  const first = p.name.split(" ")[0];

  const dlg = document.querySelector("[data-profile]");
  const body = document.querySelector("[data-profile-body]");
  document.title = `${p.name} · Hilora`;

  const tag = (cls, icon, label) => `<span class="em-tag em-tag--${cls}"><img src="/assets/employer/s/${icon}.svg" width="12" height="12" alt="" />${label}</span>`;
  const photo = p.photo
    ? `<img class="em-pf__photo" src="${p.photo}" width="128" height="128" alt="" />`
    : `<span class="em-pf__photo em-pf__photo--none" aria-hidden="true"><img src="/assets/employer/s/person.svg" width="44" height="44" alt="" /></span>`;
  const profLabel = PRO_FILTERS[0].options.find((o) => o.v === p.prof)?.label || p.title.split(" at ")[0];
  const similar = p.cls ? "/employer/search.html?for=graduates" : `/employer/search.html?q=${encodeURIComponent(profLabel)}&where=${encodeURIComponent(p.city)}`;

  const actions = placed
    ? `<div class="em-pf__placed">
        <p>${esc(first)} started a new role this month, so they can’t be contacted.</p>
        <div class="em-pf__actions"><a class="em-btn em-btn--ghost em-pf__wide" href="${similar}">Find similar professionals instead</a></div>
      </div>`
    : `<div class="em-pf__actions">
        <button type="button" class="em-btn" data-needs-verify="message" data-person="${esc(first)}" data-message="${esc(p.id)}">Message ${esc(first)}</button>
        <button type="button" class="em-btn em-btn--ghost em-pf__wide" data-needs-verify="shortlist" data-person="${esc(first)}" data-shortlist="${esc(p.id)}">Shortlist<span class="sr-only"> ${esc(p.name)}</span></button>
      </div>`;

  const c = pf.contact || {};
  const field = (label, value) =>
    `<div><dt>${label}</dt><dd>${released ? esc(value) : `Hidden<img src="/assets/employer/p/lock.svg" width="16" height="16" alt="" />`}</dd></div>`;
  const contact = placed
    ? ""
    : `<section class="em-pf__contact${released ? " is-released" : ""}" aria-labelledby="em-pf-contact">
        <div class="em-pf__contact-head">
          <h2 id="em-pf-contact">Contact details</h2>
          ${released ? "" : `<p>Shown after ${esc(first)} accepts your request.</p>`}
        </div>
        <dl class="em-pf__fields">${field("Phone", c.phone)}${field("Email", c.email)}${field("Salary expectation", c.salary)}</dl>
      </section>`;

  const item = (kind, icon, title, lines, extra = "") => `<li class="em-pf__item">
      <span class="em-pf__tile em-pf__tile--${kind}" aria-hidden="true"><img src="/assets/employer/p/${icon}.svg" width="24" height="24" alt="" /></span>
      <div class="em-pf__copy"><h3>${esc(title)}</h3>${lines}</div>${extra}
    </li>`;
  const section = (key, title, inner) => `<section class="em-pf__sec" aria-labelledby="em-pf-${key}"><h2 id="em-pf-${key}">${title}</h2>${inner}</section>`;

  const resume = [
    section("summary", "Summary", `<p>${esc(pf.summary)}</p>`),
    !pf.roles.length ? "" : section("experience", "Experience", `<ul class="em-pf__list" role="list">${pf.roles
      .map((r) => item("work", "work", r.title, `<p class="em-pf__org">${esc([r.company, r.industry].filter(Boolean).join(" · "))}</p><p>${esc(r.dates)}</p>${r.points.length ? `<ul class="em-pf__points">${r.points.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}`))
      .join("")}</ul>`),
    pf.quals.length ? section("education", "Education", `<ul class="em-pf__list" role="list">${pf.quals.map((q) => item("school", "school", q.name, `<p>${esc(q.school)}</p><p>${q.year}</p>`)).join("")}</ul>`) : "",
    pf.creds.length
      ? section("credentials", "Credentials", `<ul class="em-pf__list" role="list">${pf.creds
          .map((cr) => item("doc", "doc", cr.name, `<p>${esc(cr.body)}</p>`, `<span class="em-pf__ok"><img src="/assets/employer/p/check.svg" width="18" height="18" alt="" />Verified</span>`))
          .join("")}</ul>`)
      : "",
    pf.skills.length ? section("skills", "Skills", `<ul class="em-pf__skills" role="list">${pf.skills.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`) : "",
    section("references", "References", `<p>2 of 2 complete and passed. Employers never see what referees wrote.</p>`),
  ].join("");

  body.innerHTML = `
    <div class="em-pf__hero">
      ${photo}
      <h2 class="em-pf__name" id="em-pf-name">${esc(p.name)}</h2>
      <p class="em-pf__role">${esc(p.title)}</p>
      <p class="em-pf__where">${esc(p.city)}, Nigeria<span aria-hidden="true">·</span><span class="sr-only">, </span>${p.years == null ? `Class of ${p.year}` : `${p.years === 1 ? "1 year’s" : `${p.years} years’`} experience`}</p>
      <div class="em-pf__badges">
        ${tag("ok", "verified", "Verified")}
        ${placed ? `<span class="em-pill">Placed through Hilora</span>` : pf.demand ? tag("hot", "hot", "In demand") : ""}
        ${!placed && pf.note ? `<span class="em-pf__note">${esc(pf.note)}</span>` : ""}
      </div>
      ${actions}
    </div>
    ${released ? contact : ""}
    <div class="em-pf__resume">${resume}</div>
    ${released ? "" : contact}`;

  /* closing goes back to the search the employer came from */
  const fromSearch = document.referrer.startsWith(`${location.origin}/employer/search.html`);
  function leave() {
    if (fromSearch && history.length > 1) return history.back();
    dlg.close();
    history.replaceState(null, "", "/employer/search.html");
    document.title = "Search talent · Hilora";
    document.getElementById("main").focus();
  }
  dlg.querySelector("[data-profile-close]").addEventListener("click", leave);
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault();
    leave();
  });
  /* a click on the dimmed page beside the panel closes it too */
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) {
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left) leave();
    }
  });
  dlg.showModal();
  dlg.scrollTop = 0;

  if (import.meta.env?.DEV || params.has("preview")) {
    if (params.get("ask") === "shortlist") addPicker(SHORTLIST_FRAMES, "e4-02");
    else if (isVerifyPreview()) addPicker(VERIFY_FRAMES, verifyPickerKey());
    else addPicker(PROFILE_FRAMES, placed ? "e2-01b" : released ? "e2-01a" : "e2-01");
    /* the rest of the page is inert while the panel is open, so the picker lives in it */
    dlg.append(document.querySelector(".bz-picker"));
  }
}
