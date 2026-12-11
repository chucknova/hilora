/**
 * P6-04 YOUR RÉSUMÉ (professional/resume.html): the profile exactly as
 * verified employers see it, once live. The card is F2's résumé preview
 * (pb-pv) with the checks done: the Verified badge, both references passed,
 * credentials verified, and the skills from P3-08. Where F2 wasn't filled
 * in this browser it shows Amaka's sample (home-data.js).
 * "Edit profile" opens F8 (profile.html).
 */
import { loadPro } from "./account.js";
import { esc, monthLabel, sortRoles, headlineRole, yearsOfExperience } from "./profile.js";
import { credentialsFor } from "./credentials.js";
import { avatarHtml } from "./build-preview.js";
import { person, liveSidebar, SAMPLE_SUMMARY, SAMPLE_SKILLS, SAMPLE_CREDS } from "./home-data.js";

export function initResume() {
  const pro = loadPro();
  /* only a live profile has a résumé employers can see */
  if (pro.review?.state !== "live") {
    location.replace("/professional/dashboard.html");
    return;
  }
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());

  const me = person(pro);
  const P = me.P;
  document.querySelector("[data-me-initials]").textContent = `${me.first[0]}${(P.last || "")[0] || ""}`.toUpperCase();
  document.querySelector("[data-me-name]").textContent = P.last ? `${me.first} ${P.last[0]}.` : me.first;
  document.querySelector("[data-me-title]").textContent = pro.title || "Accountant";
  liveSidebar(pro, "resume");

  const role = headlineRole(P.roles);
  const years = yearsOfExperience(P.roles);
  const place = [P.city, P.country].filter(Boolean).join(", ");
  const meta = [place, role ? (years >= 1 ? `${years} ${years === 1 ? "year’s" : "years’"} experience` : "Less than a year’s experience") : ""].filter(Boolean);
  const refs = Math.max(2, (P.refs || []).filter((r) => r?.name).length);

  const section = (label, body) => `<section class="pb-pv__sec" aria-label="${label}"><div class="pb-pv__sec-head"><h3>${label}</h3></div>${body}</section>`;

  const roles = sortRoles(P.roles)
    .map((r) => `<div class="pb-pv__role"><p class="pb-pv__top"><strong>${esc(r.title)}</strong><span>${monthLabel(r.start)} to ${r.end ? monthLabel(r.end) : "now"}</span></p><p class="pb-pv__org">${esc(r.company)} · ${esc(r.industry)}</p>${r.resp ? `<p class="pb-pv__desc">${esc(r.resp)}</p>` : ""}</div>`)
    .join("");

  const education = pro.graduate && P.grad?.school
    ? `<div class="pb-pv__edu"><div><strong>${esc([P.grad.course, P.grad.cls?.toLowerCase()].filter(Boolean).join(", "))}</strong><span>${esc(P.grad.school)}</span></div>${P.grad.year ? `<span class="pb-pv__year">${P.grad.year}</span>` : ""}</div>`
    : (P.quals || []).map((q) => `<div class="pb-pv__edu"><div><strong>${esc([q.name, q.cls?.toLowerCase()].filter(Boolean).join(", "))}</strong><span>${esc(q.school)}</span></div><span class="pb-pv__year">${q.year || ""}</span></div>`).join("");

  const saved = Object.keys(P.creds || {}).length ? P.creds : SAMPLE_CREDS;
  const creds = credentialsFor(pro.sector || "Accounting and finance")
    .filter((c) => saved[c.id]?.number)
    .map((c) => {
      const s = saved[c.id];
      const when = !s.date ? "" : c.kind === "member" ? `, ${c.dateLabel === "Member since" ? "member since" : c.dateLabel.toLowerCase()} ${s.date}` : `, expires ${monthLabel({ y: +s.date.slice(0, 4), m: +s.date.slice(5) })}`;
      return `<div class="pb-pv__cred"><div><strong>${esc(c.id)}${esc(when)}</strong>${c.full ? `<span>${esc(c.full)}</span>` : ""}</div><span class="pr-cred-ok"><img src="/assets/pro/home/r-check.svg" width="18" height="18" alt="" />Verified</span></div>`;
    })
    .join("");

  const skills = pro.skills?.length ? pro.skills : SAMPLE_SKILLS;

  document.querySelector("[data-resume]").innerHTML = `<div class="pb-pv__card">
    <header class="pb-pv__header">
      ${avatarHtml(P, pro, 88)}
      <div class="pb-pv__who">
        <h2 class="pb-pv__name">${esc(me.name)}</h2>
        <p class="pb-pv__line">${esc(role ? `${role.title} at ${role.company}` : pro.title || "")}</p>
        ${meta.length ? `<p class="pb-pv__meta">${meta.map(esc).join('<span aria-hidden="true">·</span>')}</p>` : ""}
        <p class="pr-badges"><span class="pr-verified"><img src="/assets/pro/home/r-verified.svg" width="16" height="16" alt="" />Verified</span><span class="pr-refs-ok">References ${refs} of ${refs} passed</span></p>
      </div>
    </header>
    ${section("Summary", `<p class="pb-pv__summary">${esc(P.summary?.trim() || pro.summary?.trim() || SAMPLE_SUMMARY)}</p>`)}
    ${roles ? section("Experience", roles) : ""}
    ${education ? section("Education", education) : ""}
    ${creds ? section("Credentials", creds) : ""}
    ${section("Skills", `<ul class="pr-skills" role="list">${skills.map((s) => `<li class="pb-pill">${esc(s)}</li>`).join("")}</ul>`)}
    ${section("References", `<p class="pb-pv__text">${refs} of ${refs} complete and passed. Employers never see what referees wrote.</p>`)}
    <p class="pb-pv__private"><img src="/assets/pro/home/r-lock.svg" width="16" height="16" alt="" />Phone, email and salary are shown only after you accept an employer’s request.</p>
  </div>`;
}
