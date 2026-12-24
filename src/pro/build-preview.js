/**
 * "How employers will see you": the résumé preview beside every F2 step, in
 * the Figma "Résumé template" (icon tiles, stacked role details, bullets,
 * skills). P6-04's résumé (resume.js) draws the same parts from here.
 * Sections fill in as steps are done; the one being worked on carries an
 * "Editing now" pill. Step 8 (review) shows the finished card.
 *
 * Updates are patched in place, section by section, so only what changed
 * moves: new rows and first-time content fade up once, the "Editing now"
 * pill settles in. Typing doesn't flash anything (the user found it blinky). On desktop the navy panel
 * scrolls itself so the section being edited is always in view.
 */
import { esc, monthLabel, sortRoles, headlineRole, yearsOfExperience } from "./profile.js";
import { credentialsFor, certsOf, certWords } from "./credentials.js";
import { credDone } from "./build-creds.js";
import { firstName } from "./account.js";

const SECTION_STEP = { header: 1, summary: 5, experience: 2, education: 2, credentials: 3, skills: 6, references: 4 };

export function initials(P, pro) {
  const a = (P.first || firstName(pro.email) || "").trim()[0] || "";
  const b = (P.last || "").trim()[0] || "";
  return (a + b).toUpperCase() || "?";
}

export function avatarHtml(P, pro, size) {
  return P.photo
    ? `<img class="pb-avatar" src="${esc(P.photo)}" width="${size}" height="${size}" style="--s:${size}px" alt="" />`
    : `<span class="pb-avatar pb-avatar--letters" style="--s:${size}px" aria-hidden="true">${esc(initials(P, pro))}</span>`;
}

/* ---------- the résumé's parts, shared with P6-04 ---------- */
const tile = (kind) => `<span class="rs-tile rs-tile--${kind}" aria-hidden="true"><img src="/assets/pro/rs/${kind}.svg" width="24" height="24" alt="" /></span>`;

/* "Did X; did Y." or two sentences become one bullet each */
export function bullets(text) {
  return String(text || "")
    .split(/\n+|(?<=[.!?])\s+|;\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => t.charAt(0).toUpperCase() + t.slice(1))
    .map((t) => (/[.!?]$/.test(t) ? t : `${t}.`));
}

export function roleHtml(r) {
  const list = bullets(r.resp);
  return `<div class="pb-pv__role rs-item">${tile("work")}<div class="rs-item__copy">
    <p class="rs-item__title">${esc(r.title)}</p>
    <p class="rs-item__org">${esc([r.company, r.industry].filter(Boolean).join(" · "))}</p>
    <p class="rs-item__text">${monthLabel(r.start)} to ${r.end ? monthLabel(r.end) : "now"}</p>
    ${list.length ? `<ul class="rs-item__list">${list.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
  </div></div>`;
}

export function eduHtml(title, school, year) {
  return `<div class="pb-pv__edu rs-item">${tile("school")}<div class="rs-item__copy">
    <p class="rs-item__title">${esc(title)}</p>
    ${school ? `<p class="rs-item__text">${esc(school)}</p>` : ""}
    ${year ? `<p class="rs-item__text">${esc(year)}</p>` : ""}
  </div></div>`;
}

/* the education rows: a graduate's degree, or the qualifications from step 2 */
export function educationHtml(P, grad) {
  if (grad) {
    const g = P.grad || {};
    if (!g.school && !g.course) return "";
    return eduHtml([g.course, g.cls ? g.cls.toLowerCase() : ""].filter(Boolean).join(", ") || "Degree", g.school || "", g.year || "");
  }
  return (P.quals || []).map((q) => eduHtml([q.name, q.cls ? q.cls.toLowerCase() : ""].filter(Boolean).join(", "), q.school, q.year || "")).join("");
}

export function credHtml(c, s, status) {
  const when = !s.date ? "" : c.kind === "member" ? `, ${c.dateLabel === "Member since" ? "member since" : c.dateLabel.toLowerCase()} ${s.date}` : `, expires ${monthLabel({ y: +s.date.slice(0, 4), m: +s.date.slice(5) })}`;
  return `<div class="pb-pv__cred rs-item">${tile("doc")}<div class="rs-item__copy">
    <p class="rs-item__title">${esc(c.id)}${esc(when)}</p>
    ${c.full ? `<p class="rs-item__text">${esc(c.full)}</p>` : ""}
  </div>${status}</div>`;
}

/* an optional certificate: "PMP, issued 2021", then who issued it */
export function certHtml(c, status) {
  const { name, full } = certWords(c);
  return `<div class="pb-pv__cred rs-item">${tile("doc")}<div class="rs-item__copy">
    <p class="rs-item__title">${esc(name)}${c.year ? `, issued ${esc(c.year)}` : ""}</p>
    ${full ? `<p class="rs-item__text">${esc(full)}</p>` : ""}
  </div>${status}</div>`;
}

export const skillsHtml = (list) => `<ul class="rs-tags" role="list">${list.map((t) => `<li class="rs-tag">${esc(t)}</li>`).join("")}</ul>`;

/* "Lagos, Nigeria · 5 years’ experience" */
export function metaLine(P, grad) {
  const role = headlineRole(P.roles);
  const years = yearsOfExperience(P.roles);
  const place = [P.city, P.country].filter(Boolean).join(", ");
  return [place, role ? (years >= 1 ? `${years} ${years === 1 ? "year’s" : "years’"} experience` : "Less than a year’s experience") : grad && P.grad?.year ? `Graduated ${P.grad.year}` : ""].filter(Boolean);
}
export const metaHtml = (meta) => (meta.length ? `<p class="pb-pv__meta">${meta.map(esc).join('<span aria-hidden="true">·</span>')}</p>` : "");

export function renderPreview(root, { P, pro, step }) {
  const grad = !!pro.graduate;
  const active = (name) => {
    if (name === "education") return step === 2 && grad;
    if (name === "experience") return step === 2 && !grad;
    return SECTION_STEP[name] === step;
  };
  const pill = `<span class="pb-pill pb-pill--now">Editing now</span>`;
  const placeholder = (n, name) => `<span class="pb-pv__bar" aria-hidden="true"></span><span class="pb-pv__bar pb-pv__bar--short" aria-hidden="true"></span><p class="pb-pv__later">Added in step ${n}, ${name}</p>`;

  function section(name, label, body, emptyStep, emptyName) {
    const on = active(name);
    const empty = !body;
    return `<section class="pb-pv__sec${on ? " is-now" : ""}${empty ? " is-empty" : ""}" aria-label="${label}">
      <div class="pb-pv__sec-head"><h3>${label}</h3>${on ? pill : ""}</div>
      ${empty ? placeholder(emptyStep, emptyName) : body}
    </section>`;
  }

  /* header */
  const name = `${P.first || ""} ${P.last || ""}`.trim();
  const role = headlineRole(P.roles);
  const line = role ? `${role.title} at ${role.company}` : pro.title || "Your job title";
  const head = `<header class="pb-pv__header${active("header") ? " is-now" : ""}">
    ${avatarHtml(P, pro, 88)}
    <div class="pb-pv__who"><p class="pb-pv__name${name ? "" : " is-blank"}">${esc(name || "Your name")}</p><p class="pb-pv__line">${esc(line)}</p>${metaHtml(metaLine(P, grad))}</div>
  </header>`;

  /* summary: shown in full, as written */
  const summary = P.summary?.trim() ? `<p class="pb-pv__summary">${esc(P.summary.trim())}</p>` : "";
  const roles = sortRoles(P.roles).map(roleHtml).join("");
  const education = educationHtml(P, grad);

  const creds = credentialsFor(pro.sector || "Accounting and finance")
    .filter((c) => P.creds?.[c.id]?.number)
    .map((c) => credHtml(c, P.creds[c.id], `<span class="pb-pv__checking">${credDone(P.creds[c.id]) ? "Being checked" : "Not finished"}</span>`))
    .concat(certsOf(P, pro.sector).map((c) => certHtml(c, `<span class="pb-pv__checking">${c.year && P.files?.[`cert-${c.id}`] ? "Being checked" : "Not finished"}</span>`)))
    .join("");

  const skills = pro.skills?.length ? skillsHtml(pro.skills) : "";

  const refs = (P.refs || []).filter((r) => r?.name && r?.email).length;
  const refsBody = refs ? `<p class="pb-pv__text">${refs === 1 ? "1 referee added." : `${refs} referees added.`} We’ll contact them when you submit.</p>` : "";

  patch(root, `<div class="pb-pv__card">
    ${head}
    ${section("summary", "Summary", summary, 5, "Summary")}
    ${section("experience", "Experience", roles, 2, "Work history")}
    ${section("education", "Education", education, 2, "Work history")}
    ${section("credentials", "Credentials", creds, 3, "Credentials")}
    ${section("skills", "Skills", skills, 6, "Skills")}
    ${section("references", "References", refsBody, 4, "References")}
    <p class="pb-pv__private"><img src="/assets/pro/i-lock.svg" width="16" height="16" alt="" />Phone, email and salary are shown only after you accept an employer’s request.</p>
  </div>`, step);
}

/* ---------- patching and keeping the edited part in view ---------- */
const ITEMS = ".pb-pv__role, .pb-pv__edu, .pb-pv__cred, .rs-tag";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** what a part says, ignoring its "Editing now" pill or Edit link */
function content(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll(".pb-pill--now").forEach((x) => x.remove());
  return c.innerHTML;
}

function patch(root, html, step) {
  const card = root.firstElementChild;
  if (!card) {
    root.innerHTML = html;
    root.firstElementChild.classList.add("is-in");
    root.dataset.step = step;
    keepInView(root, "auto");
    return;
  }
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  const next = [...t.content.firstElementChild.children];
  const parts = [...card.children];
  let changed = null;
  next.forEach((n, i) => {
    const o = parts[i];
    if (!o || o.outerHTML === n.outerHTML) return;
    const wasNow = o.classList.contains("is-now");
    const wasEmpty = o.classList.contains("is-empty");
    const before = o.querySelectorAll(ITEMS).length;
    const said = content(o);
    const pic = o.querySelector(".pb-avatar")?.outerHTML;
    o.className = n.className;
    o.innerHTML = n.innerHTML;
    if (!wasNow && o.classList.contains("is-now")) o.querySelector(".pb-pill--now")?.classList.add("is-in");
    if (said === content(o)) return;
    changed = o;
    if (wasEmpty && !o.classList.contains("is-empty")) {
      [...o.children].slice(1).forEach((c) => c.classList.add("is-in"));
    } else {
      const items = o.querySelectorAll(ITEMS);
      [...items].slice(before).forEach((c) => c.classList.add("is-in"));
    }
    const av = o.querySelector(".pb-avatar");
    /* a new photo settles in; initials changing as you type don't move */
    if (pic && av?.tagName === "IMG" && av.outerHTML !== pic) av.classList.add("is-in");
  });
  if (root.dataset.step !== String(step)) {
    root.dataset.step = step;
    keepInView(root, "smooth");
  } else if (changed) keepInView(root, "smooth", changed);
}

/**
 * Desktop only, where the navy panel is its own scroll area: bring the part
 * being edited (or the part that just changed) into view, moving as little
 * as possible. Step 1 and the review go back to the top of the résumé.
 */
function keepInView(root, how, target) {
  const box = root.closest(".pb__brand-inner");
  if (!box || box.scrollHeight <= box.clientHeight + 1 || getComputedStyle(box).overflowY === "visible") return;
  const el = target || root.querySelector(".pb-pv__sec.is-now, .pb-pv__header.is-now");
  const behavior = still() ? "auto" : how;
  if (!el || el.matches(".pb-pv__header")) return box.scrollTo({ top: 0, behavior });
  const pad = 24;
  const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
  const bottom = top + el.offsetHeight;
  const view = box.clientHeight;
  let to = box.scrollTop;
  if (el.offsetHeight + pad * 2 > view) to = top - pad; /* taller than the panel: show its start */
  else if (top - pad < box.scrollTop) to = top - pad;
  else if (bottom + pad > box.scrollTop + view) to = bottom + pad - view;
  if (Math.abs(to - box.scrollTop) > 2) box.scrollTo({ top: Math.max(0, to), behavior });
}
