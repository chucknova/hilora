/**
 * CONTRACTOR PROFILE (J12-02)
 *
 * Shows anyone from contractors.js by `?id=` (Chinedu when there's none, as
 * designed). The page's markup stays as the design; this fills it in: name,
 * role, rating, badges, area and cover, availability, reply time, about,
 * services and fees, skills, rating bars, reviews, certificates.
 *
 *   - The business name stays hidden (shown only after a booking).
 *   - "Read all reviews" shows up to six; the rest are "on Hilora" (prototype).
 *   - "Request a Quote" opens results for their trade with them in the tray.
 *   - "Report this contractor" opens the profile version of the report form.
 *
 * Motion: rating bars grow in once on screen; extra reviews rise in.
 */
import { gsap } from "gsap";
import { byId, profile, TRADES, BADGES } from "./contractors.js";
import { initReport } from "./report.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const naira = (n) => `₦${n.toLocaleString("en-NG")}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const esc = (s) => s.replace(/&/g, "&amp;");
const $ = (sel) => document.querySelector(sel);
const AVAIL = { today: "Today", week: "This week", later: "From next week" };

export function initProfile() {
  const params = new URLSearchParams(location.search);
  const c = byId(params.get("id")) || byId("chinedu");
  const p = profile(c);
  const many = cap(TRADES[c.trade].plural);
  /* back to the area the visitor searched (results passes it on), else the contractor's own */
  const area = encodeURIComponent(params.get("area") || c.area);
  const results = `/contractors/results.html?trade=${c.trade}&area=${area}`;

  document.title = `${c.name}, ${c.role} · Hilora`;
  document.querySelector('meta[name="description"]')?.setAttribute("content", `${c.role} in ${c.area}, Lagos. ${c.rating} stars from ${c.reviews} verified bookings.`);
  const crumb = document.querySelectorAll(".m-band__crumb a, .m-band__crumb [aria-current]");
  crumb[1].textContent = many;
  crumb[1].href = results;
  crumb[2].textContent = c.name;
  $(".m-band__title").textContent = `${many} in ${c.area}, Lagos`;
  $(".m-band__sub").textContent = `Verified ${TRADES[c.trade].plural} who cover ${c.area} and nearby.`;
  $(".prof__back").lastChild.textContent = `All ${TRADES[c.trade].plural}`;
  $(".prof__back").href = results;

  // identity
  const photo = $(".prof-head__photo img");
  photo.src = c.photo;
  if (c.id !== "chinedu") photo.style.objectPosition = "50% 20%";
  $(".prof-head__name").textContent = c.name;
  $(".prof-head__role").textContent = c.role;
  $(".prof-head__rating .stars").style.setProperty("--rating", c.rating);
  $(".prof-head__rating strong").textContent = c.rating.toFixed(1);
  $(".prof-head__rating > span:last-child").textContent = `(${c.reviews} reviews)`;

  // card
  $(".prof-card .badges").innerHTML = `<li class="badge badge--verified"><img src="/assets/market/i-verified.svg" alt="" />Verified</li>` +
    c.badges.map((k) => `<li class="badge badge--${BADGES[k].cls}"><img src="/assets/market/${BADGES[k].icon}" alt="" />${BADGES[k].text}</li>`).join("");
  const facts = document.querySelectorAll(".prof-facts dd");
  facts[0].textContent = `${c.area}, Lagos · ${c.covers}`;
  facts[1].textContent = AVAIL[c.available];
  facts[2].textContent = `Within ${c.replyHours === 1 ? "1 hour" : `${c.replyHours} hours`}`;
  $(".prof-card__actions .m-btn--primary").href = `${results}&add=${c.id}`;
  $(".prof-save").dataset.id = c.id;
  try {
    if (JSON.parse(sessionStorage.getItem("hilora:saved") || "[]").includes(c.id)) {
      $(".prof-save").setAttribute("aria-pressed", "true");
      $(".prof-save span").textContent = "Saved";
    }
  } catch {}

  // about
  $(".prof-about").textContent = p.about;
  const quick = document.querySelectorAll(".prof-quick dt");
  quick[0].textContent = `${c.years} years`;
  quick[1].textContent = c.languages;
  quick[2].textContent = c.jobs;

  // services, skills
  $(".svc-grid").innerHTML = p.fees.map((f) => `<li class="svc"><p class="svc__band">${esc(f.title)}</p><div class="svc__body"><p class="svc__desc">${esc(f.desc)}</p><p class="svc__from">From</p><p class="svc__price">${naira(f.price)}</p></div></li>`).join("");
  $(".prof-muted").textContent = `Materials, and travel outside ${c.first}’s area, may be extra. Call-out from ${naira(c.fee)}.`;
  $(".skills").innerHTML = p.skills.map((s) => `<li>${s}</li>`).join("");

  // ratings
  $(".rv-summary__num").textContent = c.rating.toFixed(1);
  $(".rv-summary .stars").style.setProperty("--rating", c.rating);
  $(".rv-summary__based").textContent = `Based on ${c.reviews} reviews`;
  document.querySelectorAll(".rv-bars li").forEach((li, i) => {
    li.querySelector("i").style.setProperty("--w", (p.bars[i] / c.reviews).toFixed(2));
    li.querySelector(".sr-only").textContent = `${p.bars[i]} review${p.bars[i] === 1 ? "" : "s"}`;
  });
  const rv = (r) => {
    const initials = r.who.replace(".", "").split(" ").map((w) => w[0]).join("");
    return `<li class="rv">
      <span class="rv__avatar" aria-hidden="true">${initials}</span>
      <div class="rv__body">
        <div class="rv__top"><p class="rv__who">${r.who}</p><span class="badge badge--verified">Verified booking</span></div>
        <span class="stars stars--sm" style="--rating: ${r.stars}" role="img" aria-label="${r.stars} out of 5"></span>
        <p class="rv__text">${r.text}</p>
        ${r.reply ? `<div class="rv__reply"><p class="rv__reply-who">${r.reply.who}</p><p>${r.reply.text}</p></div>` : ""}
        <p class="rv__date">Reviewed ${r.date}</p>
      </div>
    </li>`;
  };
  const list = $(".rv-list");
  list.innerHTML = p.reviews.slice(0, 2).map(rv).join("");
  const more = $(".prof-link");
  if (p.reviews.length <= 2) more.hidden = true;
  more.addEventListener("click", (e) => {
    e.preventDefault();
    const extra = p.reviews.slice(2);
    list.insertAdjacentHTML("beforeend", extra.map(rv).join(""));
    const added = [...list.children].slice(2);
    if (!reduce) gsap.from(added, { y: 12, opacity: 0, duration: 0.4, stagger: 0.06, ease: "power2.out", clearProps: "all" });
    const note = document.createElement("p");
    note.className = "prof-muted";
    note.textContent = `Showing the ${p.reviews.length} most recent of ${c.reviews} reviews.`;
    more.replaceWith(note);
  });

  // certificates, documents
  $(".certs").innerHTML = p.certs.map((x) => `<li class="cert"><img src="/assets/market/i-cert-badge.svg" width="32" height="32" alt="" /><p class="cert__name">${x}</p><p class="cert__kind">Checked by Hilora</p></li>`).join("");
  $(".prof-docs__text").textContent = `Hilora has checked these documents, but you can also ask ${c.first} to share the originals for your own due diligence. ${c.first} approves each request.`;

  // report (J1 → J3 toast)
  const report = initReport({ context: "profile", data: { short: c.first } });
  $(".prof-report")?.addEventListener("click", () => report.openContractor());

  // rating bars grow in once they're on screen
  const bars = document.querySelectorAll(".rv-bars__track i");
  if (reduce || !bars.length) return;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    gsap.from(bars, { scaleX: 0, duration: 0.9, stagger: 0.06, ease: "power3.out" });
  }, { threshold: 0.4 });
  io.observe($(".rv-bars"));
}
