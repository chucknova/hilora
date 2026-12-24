/**
 * P6-04 YOUR RÉSUMÉ (professional/resume.html): the profile exactly as
 * verified employers see it, once live. The card is F2's résumé preview
 * (pb-pv) with the checks done: the Verified badge, both references passed,
 * credentials verified, and the skills from F2 step 6. Where F2 wasn’t filled
 * in this browser it shows Amaka's sample (home-data.js).
 * "Edit profile" opens F8 (profile.html).
 */
import { loadPro } from "./account.js";
import { esc, sortRoles, headlineRole } from "./profile.js";
import { credentialsFor, certsOf } from "./credentials.js";
import { avatarHtml, roleHtml, educationHtml, credHtml, certHtml, skillsHtml, metaLine, metaHtml } from "./build-preview.js";
import { person, liveSidebar, preLivePage, sampleSummary, sampleSkills, SAMPLE_CREDS, mainCred } from "./home-data.js";

export function initResume() {
  const pro = loadPro();
  /* only a live profile has a résumé employers can see */
  if (pro.review?.state !== "live") {
    preLivePage("resume");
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
  const refs = Math.max(2, (P.refs || []).filter((r) => r?.name).length);
  const section = (label, body) => `<section class="pb-pv__sec" aria-label="${label}"><div class="pb-pv__sec-head"><h3>${label}</h3></div>${body}</section>`;

  const roles = sortRoles(P.roles).map(roleHtml).join("");
  const education = educationHtml(P, !!pro.graduate);
  const saved = Object.keys(P.creds || {}).length ? P.creds : mainCred(pro) === "ICAN" ? SAMPLE_CREDS : {};
  const creds = credentialsFor(pro.sector || "Accounting and finance")
    .filter((c) => saved[c.id]?.number)
    .map((c) => credHtml(c, saved[c.id], `<span class="pr-cred-ok"><img src="/assets/pro/rs/check.svg" width="18" height="18" alt="" />Verified</span>`))
    .concat(certsOf(P, pro.sector).map((c) => certHtml(c, `<span class="pr-cred-ok"><img src="/assets/pro/rs/check.svg" width="18" height="18" alt="" />Verified</span>`)))
    .join("");
  const skills = pro.skills?.length ? pro.skills : sampleSkills(pro);

  document.querySelector("[data-resume]").innerHTML = `<div class="pb-pv__card">
    <header class="pb-pv__header">
      ${avatarHtml(P, pro, 88)}
      <div class="pb-pv__who">
        <h2 class="pb-pv__name">${esc(me.name)}</h2>
        <p class="pb-pv__line">${esc(role ? `${role.title} at ${role.company}` : pro.title || "")}</p>
        ${metaHtml(metaLine(P, !!pro.graduate))}
        <p class="pr-badges"><span class="pr-verified"><img src="/assets/pro/home/r-verified.svg" width="20" height="20" alt="" />Verified</span><span class="pr-refs-ok">References ${refs} of ${refs} passed</span></p>
      </div>
    </header>
    ${section("Summary", `<p class="pb-pv__summary">${esc(P.summary?.trim() || pro.summary?.trim() || sampleSummary(pro))}</p>`)}
    ${roles ? section("Experience", roles) : ""}
    ${education ? section("Education", education) : ""}
    ${creds ? section("Credentials", creds) : ""}
    ${section("Skills", skillsHtml(skills))}
    ${section("References", `<p class="pb-pv__text">${refs} of ${refs} complete and passed. Employers never see what referees wrote.</p>`)}
    <p class="pb-pv__private"><img src="/assets/pro/i-lock.svg" width="16" height="16" alt="" />Phone, email and salary are shown only after you accept an employer’s request.</p>
  </div>`;
}
