/**
 * "How employers will see you": the résumé preview beside every F2 step.
 * Sections fill in as steps are done; the one being worked on is outlined
 * ("Editing now"). On step 6 every section gets an Edit link.
 *
 * Updates are patched in place, section by section, so only what changed
 * moves: the edited section warms briefly, new rows and first-time content
 * fade up, the "Editing now" pill settles in. On desktop the navy panel
 * scrolls itself so the section being edited is always in view.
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

  patch(root, `<div class="pb-pv__card">
    ${head}
    ${section("summary", "Summary", summary, 5, "Summary")}
    ${section("experience", "Experience", roles, 2, "Work history")}
    ${section("education", "Education", education, 2, "Work history")}
    ${section("credentials", "Credentials", creds, 3, "Credentials")}
    ${section("references", "References", refsBody, 4, "References")}
    <p class="pb-pv__private"><img src="/assets/pro/i-lock.svg" width="16" height="16" alt="" />Phone, email and salary are shown only after you accept an employer’s request.</p>
  </div>`, step);
}

/* ---------- patching and keeping the edited part in view ---------- */
const ITEMS = ".pb-pv__role, .pb-pv__edu, .pb-pv__cred";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const timers = new WeakMap();

/** what a part says, ignoring its "Editing now" pill or Edit link */
function content(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll(".pb-pill--now, .pb-edit").forEach((x) => x.remove());
  return c.innerHTML;
}

function warm(el) {
  el.classList.add("is-updated");
  clearTimeout(timers.get(el));
  timers.set(el, setTimeout(() => el.classList.remove("is-updated"), 700));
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
    warm(o);
    if (wasEmpty && !o.classList.contains("is-empty")) {
      [...o.children].slice(1).forEach((c) => c.classList.add("is-in"));
    } else {
      const items = o.querySelectorAll(ITEMS);
      [...items].slice(before).forEach((c) => c.classList.add("is-in"));
    }
    const av = o.querySelector(".pb-avatar");
    if (pic && av && av.outerHTML !== pic) av.classList.add("is-in");
  });
  if (root.dataset.step !== String(step)) {
    root.dataset.step = step;
    keepInView(root, "smooth");
  } else if (changed) keepInView(root, "smooth", changed);
}

/**
 * Desktop only, where the navy panel is its own scroll area: bring the part
 * being edited (or the part that just changed) into view, moving as little
 * as possible. Step 1 and step 6 go back to the top of the résumé.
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
