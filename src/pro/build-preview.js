/**
 * "How employers will see you": the résumé preview beside every F2 step.
 * Sections fill in as steps are done; the one being worked on is outlined
 * ("Editing now"). On step 6 every section gets an Edit link.
 */
import { esc, monthLabel, sortRoles, headlineRole, yearsOfExperience } from "./profile.js";
import { credentialsFor } from "./credentials.js";
import { credDone } from "./build-creds.js";
import { firstName } from "./account.js";

const SECTION_STEP = { header: 1, summary: 5, experience: 2, education: 2, credentials: 3, references: 4 };

export function initials(P, pro) {
  const a = (P.first || firstName(pro.email) || "").trim()[0] || "";
  const b = (P.last || "").trim()[0] || "";
  return (a + b).toUpperCase() || "?";
}

export function avatarHtml(P, pro, size) {
  return P.photo
    ? `<img class="pb-avatar" src="${esc(P.photo)}" width="${size}" height="${size}" alt="" />`
    : `<span class="pb-avatar pb-avatar--letters" style="--s:${size}px" aria-hidden="true">${esc(initials(P, pro))}</span>`;
}

export function renderPreview(root, { P, pro, step }) {
  const grad = !!pro.graduate;
  const active = (name) => {
    if (step === 6) return false;
    if (name === "education") return step === 2 && grad;
    if (name === "experience") return step === 2 && !grad;
    return SECTION_STEP[name] === step;
  };
  const edit = (name, label) => (step === 6 ? `<button type="button" class="pb-edit" data-goto="${SECTION_STEP[name]}" aria-label="Edit ${label}">Edit</button>` : "");
  const pill = `<span class="pb-pill pb-pill--now">Editing now</span>`;
  const placeholder = (n, name) => `<span class="pb-pv__bar" aria-hidden="true"></span><span class="pb-pv__bar pb-pv__bar--short" aria-hidden="true"></span><p class="pb-pv__later">Added in step ${n}, ${name}</p>`;

  function section(name, label, body, emptyStep, emptyName) {
    const on = active(name);
    const empty = !body;
    return `<section class="pb-pv__sec${on ? " is-now" : ""}${empty ? " is-empty" : ""}" aria-label="${label}">
      <div class="pb-pv__sec-head"><h3>${label}</h3>${on ? pill : edit(name, label)}</div>
      ${empty ? placeholder(emptyStep, emptyName) : body}
    </section>`;
  }

  /* header */
  const name = `${P.first || ""} ${P.last || ""}`.trim();
  const role = headlineRole(P.roles);
  const line = role ? `${role.title} at ${role.company}` : pro.title || "Your job title";
  const years = yearsOfExperience(P.roles);
  const place = [P.city, P.country].filter(Boolean).join(", ");
  const meta = [place, role ? (years >= 1 ? `${years} ${years === 1 ? "year’s" : "years’"} experience` : "Less than a year’s experience") : grad && P.grad?.year ? `Graduated ${P.grad.year}` : ""].filter(Boolean);
  const head = `<header class="pb-pv__header${active("header") ? " is-now" : ""}">
    ${avatarHtml(P, pro, 88)}
    <div class="pb-pv__who"><p class="pb-pv__name${name ? "" : " is-blank"}">${esc(name || "Your name")}</p><p class="pb-pv__line">${esc(line)}</p>${meta.length ? `<p class="pb-pv__meta">${meta.map(esc).join('<span aria-hidden="true">·</span>')}</p>` : ""}</div>
    ${step === 6 ? edit("header", "About you") : ""}
  </header>`;

  /* summary: shown as written, up to three lines */
  const summary = P.summary?.trim() ? `<p class="pb-pv__summary">${esc(P.summary.trim())}</p>` : "";

  const roles = sortRoles(P.roles)
    .map((r) => `<div class="pb-pv__role"><p class="pb-pv__top"><strong>${esc(r.title)}</strong><span>${monthLabel(r.start)} to ${r.end ? monthLabel(r.end) : "now"}</span></p><p class="pb-pv__org">${esc(r.company)} · ${esc(r.industry)}</p>${r.resp ? `<p class="pb-pv__desc">${esc(r.resp)}</p>` : ""}</div>`)
    .join("");

  let education = "";
  if (grad) {
    const g = P.grad || {};
    if (g.school || g.course) {
      const title = [g.course, g.cls ? g.cls.toLowerCase() : ""].filter(Boolean).join(", ");
      education = `<div class="pb-pv__edu"><div><strong>${esc(title || "Degree")}</strong><span>${esc(g.school || "")}</span></div>${g.year ? `<span class="pb-pv__year">${g.year}</span>` : ""}</div>`;
    }
  } else {
    education = (P.quals || [])
      .map((q) => `<div class="pb-pv__edu"><div><strong>${esc([q.name, q.cls ? q.cls.toLowerCase() : ""].filter(Boolean).join(", "))}</strong><span>${esc(q.school)}</span></div><span class="pb-pv__year">${q.year || ""}</span></div>`)
      .join("");
  }

  const creds = credentialsFor(pro.sector || "Accounting and finance")
    .filter((c) => P.creds?.[c.id]?.number)
    .map((c) => {
      const s = P.creds[c.id];
      const when = !s.date ? "" : c.kind === "member" ? `, ${c.dateLabel === "Member since" ? "member since" : c.dateLabel.toLowerCase()} ${s.date}` : `, expires ${monthLabel({ y: +s.date.slice(0, 4), m: +s.date.slice(5) })}`;
      return `<div class="pb-pv__cred"><div><strong>${esc(c.id)}${esc(when)}</strong>${c.full ? `<span>${esc(c.full)}</span>` : ""}</div><span class="pb-pv__checking">${credDone(s) ? "Being checked" : "Not finished"}</span></div>`;
    })
    .join("");

  const refs = (P.refs || []).filter((r) => r?.name && r?.email).length;
  const refsBody = refs ? `<p class="pb-pv__text">${refs === 1 ? "1 referee added." : `${refs} referees added.`} We’ll contact them when you submit.</p>` : "";

  root.innerHTML = `<div class="pb-pv__card">
    ${head}
    ${section("summary", "Summary", summary, 5, "Summary")}
    ${section("experience", "Experience", roles, 2, "Work history")}
    ${section("education", "Education", education, 2, "Work history")}
    ${section("credentials", "Credentials", creds, 3, "Credentials")}
    ${section("references", "References", refsBody, 4, "References")}
    <p class="pb-pv__private"><img src="/assets/pro/i-lock.svg" width="16" height="16" alt="" />Phone, email and salary are shown only after you accept an employer’s request.</p>
  </div>`;
}
