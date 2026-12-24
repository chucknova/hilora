/**
 * F9 BOOST THE PROFILE (professional/boost.html), Figma "Professional · F9",
 * section 4628:15188.
 *
 *   P9-01  boost for ₦5,000: 7 days at the top of searches, labelled Boosted
 *   P9-02  on: the day it's on, how many asked since, and who
 *   P9-03  ended: what came in while it ran, "Boost again"
 *   P9-04  not available while the profile is paused (F8 P8-05)
 * Paying goes through Paystack's window, which isn't designed (as in F5):
 * "Boost for ₦5,000" waits a moment, then the boost starts. It runs out by
 * itself after 7 days, so P9-03 is in the preview picker. Filled in: the
 * "Not available" profile (hidden from search, so nothing to boost) and no
 * requests yet right after paying.
 * Data (home.boost, BOOST_FRAMES, boostRequests): home-data.js.
 */
import { loadPro, savePro } from "./account.js";
import { esc, headlineRole } from "./profile.js";
import { busy } from "../shared/auth-kit.js";
import { livePage } from "./talk.js";
import { current } from "./edit-data.js";
import { certsOf, certWords } from "./credentials.js";
import { BOOST_NOW, BOOST_PRICE, BOOST_DAYS, TODAY, boostDays, boostRequests, dayName, person } from "./home-data.js";

const $ = (s, root = document) => root.querySelector(s);
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const BOLT = `<img src="/assets/pro/boost/bolt.svg" width="20" height="20" alt="" />`;
const BOLT_OFF = `<img src="/assets/pro/boost/bolt-off.svg" width="20" height="20" alt="" />`;

export function initBoost() {
  const page = livePage("boost");
  if (!page) return;
  const { home, announce } = page;

  const pro = loadPro();
  const job = (pro.title || "Accountant").trim();
  const lower = job.toLowerCase();
  const me = person(pro);
  const P = current(pro);
  const city = P.city || "Lagos";
  $("[data-boost-sub]").textContent = `Appear first in ${lower} searches for ${BOOST_DAYS} days`;
  $("[data-search-title]").textContent = `${job}s in ${city}`;

  /* Amaka's card in the employer search, as employers see it */
  function meCard(boosted) {
    const role = headlineRole(P.roles)?.title || job;
    const refs = (P.refs || []).length || 2;
    const facts = [`References ${refs} of ${refs} passed`, ...Object.keys(P.creds || {}), ...certsOf(P, pro.sector).map((c) => certWords(c).name)].join(" · ");
    const initials = `${me.first[0]}${(P.last || "")[0] || ""}`.toUpperCase();
    return `<div class="pz-card pz-card--me${boosted ? " is-boosted" : ""}">
      <span class="pz-card__av" aria-hidden="true">${esc(initials)}</span>
      <div class="pz-card__copy">
        ${boosted ? `<span class="pz-label"><img src="/assets/pro/boost/bolt-sm.svg" width="14" height="14" alt="" />Boosted</span>` : ""}
        <p class="pz-card__top"><strong class="pz-card__name">${esc(me.name)}</strong><span class="pz-verified"><img src="/assets/pro/boost/verified.svg" width="16" height="16" alt="" />Verified</span></p>
        <p class="pz-card__role">${esc(role)} · ${esc(city)}</p>
        <p class="pz-card__facts">${esc(facts)}</p>
      </div>
    </div>`;
  }
  /* other professionals, blurred into placeholders; fade further down */
  const other = (fade) => `<div class="pz-card pz-card--other" style="opacity:${fade}" aria-hidden="true"><img src="/assets/pro/boost/ellipse.svg" width="44" height="44" alt="" /><span class="pz-lines"><span></span><span></span><span></span></span></div>`;

  function drawSearch(state) {
    const list = $("[data-search-list]");
    $("[data-search-note]").textContent = state === "available" || state === "on" ? "What employers see" : "What employers see now";
    if (state === "available" || state === "on") list.innerHTML = meCard(true) + [0.9, 0.7, 0.5, 0.35].map(other).join("");
    else if (state === "ended") list.innerHTML = other(0.9) + meCard(false) + [0.7, 0.5, 0.35].map(other).join("");
    else list.innerHTML = [0.9, 0.75, 0.6, 0.45, 0.3].map(other).join("");
  }

  const segments = (lit, ended) =>
    `<div class="pz-days__bars" aria-hidden="true">${Array.from({ length: BOOST_DAYS }, (_, i) => `<span class="${ended ? "is-done" : i < lit ? "is-lit" : ""}"></span>`).join("")}</div>`;
  const stat = (n, text) => `<p class="pz-stat"><strong class="pz-stat__n">${n}</strong><span class="pz-stat__text">${n === 1 ? text.replace("requests", "request") : text}</span></p>`;

  function state() {
    const h = home();
    if (h.paused) return "paused";
    if (h.open === false) return "off";
    return h.boost?.state || "available";
  }

  function draw(focus) {
    const h = home();
    const now = state();
    const copy = $("[data-boost-copy]");
    const ends = TODAY.d + BOOST_DAYS - 1;
    const hero = $("[data-boost-hero]");
    hero.dataset.state = now;

    if (now === "available" || now === "paused" || now === "off") {
      const off = now !== "available";
      const text = {
        available: [`${BOOST_DAYS}-DAY BOOST`, `Be the first ${lower} employers see`, `For ${BOOST_DAYS} days your profile sits at the top of ${job} searches. Employers see a Boosted label, so it’s clear the spot is paid.`],
        paused: ["BOOST UNAVAILABLE", "You can’t boost right now", "Boost is only for verified, live profiles. Yours is paused while we look into something, so it’s hidden from search."],
        off: ["BOOST UNAVAILABLE", "You can’t boost right now", "You’ve set yourself to Not available, so you’re hidden from search. Switch back to Open to offers on your dashboard to boost."],
      }[now];
      copy.innerHTML = `<div class="pz-copy__top">
          <p class="pz-eyebrow${off ? " is-off" : ""}">${off ? BOLT_OFF : BOLT}${text[0]}</p>
          <h2 class="pz-title" id="pz-title" tabindex="-1">${esc(text[1])}</h2>
          <p class="pz-lead">${esc(text[2])}</p>
        </div>
        <div class="pz-actions">
          ${off
            ? `<a class="pz-btn" href="/professional/dashboard.html">${now === "paused" ? "See what’s happening" : "Go to your dashboard"}</a><p class="pz-aside">Boost opens again once you’re ${now === "paused" ? "live" : "open to offers"}</p>`
            : `<button type="button" class="pz-btn bz-btn" data-pay>Boost for <strong>${BOOST_PRICE}</strong></button><p class="pz-aside">Ends by itself on ${dayName(ends)} ${ends} December</p>`}
        </div>`;
      $("[data-boost-list]").hidden = true;
    } else {
      const { from, to, day } = boostDays(h.boost);
      const reqs = boostRequests(h);
      const ended = now === "ended";
      copy.innerHTML = `<div class="pz-copy__top pz-copy__top--tight">
          <p class="pz-eyebrow${ended ? " is-off" : ""}">${ended ? BOLT_OFF : BOLT}${BOOST_DAYS}-DAY BOOST ${ended ? "ENDED" : "ON"}</p>
          <h2 class="pz-title" id="pz-title" tabindex="-1">${ended ? "Your boost has ended" : `You’re at the top of ${esc(job)} searches`}</h2>
          <div class="pz-days">
            ${segments(day, ended)}
            <p class="pz-days__text">${ended ? `Ran from ${dayName(from)} ${from} to ${dayName(to)} ${to} December` : `Day ${day} of ${BOOST_DAYS} · ends ${dayName(to)} ${to} December`}</p>
          </div>
        </div>
        <div class="pz-bottom">
          ${stat(reqs.length, ended ? "contact requests during your boost" : "contact requests since you boosted")}
          ${ended ? `<div class="pz-actions"><button type="button" class="pz-btn bz-btn" data-pay>Boost again for ${BOOST_PRICE}</button><a class="pz-link" href="#" data-parked>View receipt</a></div>` : ""}
        </div>`;
      drawList(reqs, ended);
    }
    drawSearch(now);
    if (focus) {
      $("#pz-title").focus();
      if (!reduce()) {
        hero.animate([{ opacity: 0.6, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 400, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
        $("[data-search-list] .pz-card--me")?.animate([{ transform: "translateY(24px)", opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 120, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
      }
    }
  }

  function drawList(reqs, ended) {
    const box = $("[data-boost-list]");
    box.hidden = false;
    $("[data-list-title]").textContent = ended ? "Contact requests during your boost" : "Contact requests since you boosted";
    const when = (r) => {
      const d = Math.floor(r.sent) % 100;
      if (ended) return `${d} Dec`;
      return d === TODAY.d ? "Today" : d === TODAY.d - 1 ? "Yesterday" : `${d} Dec`;
    };
    const type = (r) => (r.terms?.[3] || "Full-time").replace("-", " ").replace(/^(\w)(.*)$/, (m, a, b) => a.toUpperCase() + b.toLowerCase());
    $("[data-list-rows]").innerHTML = reqs.length
      ? reqs
          .map(
            (r) => `<li class="pz-row">
          <span class="pt-av" aria-hidden="true">${esc(r.logo)}</span>
          <div class="pz-row__copy"><p class="pz-row__company">${esc(r.company)}</p><p class="pz-row__role">${esc(r.role)} · ${esc(type(r))}</p></div>
          <p class="pz-row__when">${when(r)}</p>
          <a class="pt-link" href="/professional/request.html?id=${r.id}">View<span class="sr-only"> the request from ${esc(r.company)}</span></a>
        </li>`,
          )
          .join("")
      : `<li class="pz-row pz-row--empty"><p>None yet. Employers searching for ${esc(lower)}s in ${esc(city)} see you first from now on, and new requests show up here.</p></li>`;
  }

  document.addEventListener("click", (e) => {
    const pay = e.target.closest("[data-pay]");
    if (!pay) return;
    busy(pay, true);
    pay.setAttribute("aria-label", "Waiting for Paystack");
    setTimeout(() => {
      savePro({ home: { ...home(), boost: { state: "on", start: BOOST_NOW } } });
      draw(true);
      const to = TODAY.d + BOOST_DAYS - 1;
      announce(`Paid ${BOOST_PRICE}. You’re at the top of ${job} searches until ${dayName(to)} ${to} December.`);
    }, reduce() ? 300 : 1400);
  });

  draw(false);
}
