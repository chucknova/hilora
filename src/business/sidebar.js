/**
 * Shared contractor sidebar (partials/biz-sidebar.html). Each page says what it
 * needs on <body>:
 *   data-nav="requests"      which link is the current page
 *   data-requests="3"        show the coral count on Requests (J13-06 onwards)
 *   data-free-used="2"       free-bookings card: "2 of 3 …" with 2 coral bars
 * Copy comes from the Figma frames: J13-16 (0 used), J13-06/J13-19 (2 used),
 * J13-11a (3 used), J13-11b/11c (the monthly one), J13-12b (subscribed) and J13-13a/13/13b (active, payment
 * failed, lapsed). The plan kept for the session
 * (plan.js) overrides the page default once there is one.
 */
import { loadPlan, planDates, planStatus } from "./plan.js";
import { waitingCount } from "./requests-state.js";
import { loadProfile, nameInitials, shortName, stage } from "./profile-data.js";

/* the client's rule since 22 Dec: the first 3 are free, then 1 every calendar month */
const FREE_TEXT = "Your first 3 are free, then 1 free every month";

export function initSidebar() {
  const { nav, page } = document.body.dataset;
  /* someone who isn't taking bookings yet: no requests, nothing used */
  if (page === "profile" && stage() === "new") {
    delete document.body.dataset.requests;
    document.body.dataset.freeUsed = "0";
  }
  if (nav) document.querySelector(`.bz-side [data-nav="${nav}"]`)?.setAttribute("aria-current", "page");

  renderCount();
  renderPlan();
  renderMe();
}

/** The account row: photo (or initials until one is added), name and business. */
export function renderMe() {
  const me = document.querySelector(".bz-side__me");
  if (!me) return;
  const p = loadProfile(["dashboard", "profile"].includes(document.body.dataset.page) ? stage() : "active");
  const face = Object.assign(document.createElement("span"), { className: "bz-initials" });
  face.setAttribute("aria-hidden", "true");
  if (p.photo) face.append(Object.assign(new Image(), { src: p.photo, alt: "" }));
  else face.textContent = nameInitials(p.name);
  me.firstElementChild.replaceWith(face);
  me.querySelector("strong").textContent = shortName(p.name);
  me.querySelector("strong + span").textContent = p.line || p.business;
}

/** Requests: new ones, plus bookings to accept. Pages for someone not live yet show none. */
export function renderCount() {
  const count = document.querySelector("[data-requests-count]");
  if (!count || !document.body.dataset.requests) return;
  const n = waitingCount();
  count.textContent = n;
  count.hidden = n === 0;
}

/** Called again after subscribing, so the card changes without a reload. */
export function renderPlan() {
  const card = document.querySelector(".bz-side__free");
  if (!card) return;
  const plan = loadPlan();
  const { freeUsed: used, sub } = plan;
  const title = card.querySelector("[data-free-title]");
  const text = card.querySelector("[data-free-text]");
  const bar = card.querySelector(".bz-side__free-bar");
  card.classList.toggle("is-subscribed", !!sub);
  bar.hidden = !!sub;
  card.querySelector("[data-free-up]").hidden = !!sub;
  if (sub) {
    const [t, x] = {
      new: ["Subscribed", `Renews ${sub.renews}`],
      active: ["Monthly plan · Active", `Renews on ${sub.renews}`],
      failed: ["Payment failed", `Update payment by ${sub.grace || "27 Dec"}`],
      ending: ["Monthly plan · Cancelled", `Unlimited until ${sub.renews}`],
      lapsed: ["Plan lapsed", "Next free booking: 1 January"],
    }[planStatus(plan)];
    title.textContent = t;
    text.textContent = x;
    return;
  }
  const { next, useBy } = planDates(plan);
  title.textContent = `${used} of ${plan.of} free booking${plan.of === 1 ? "" : "s"} used`;
  text.textContent = used >= plan.of ? `Next free booking: ${next}` : plan.of === 1 ? `Use it by ${useBy}` : used === 0 ? FREE_TEXT : `${plan.of - used} left, then 1 free booking every month`;
  /* one bar for the monthly booking, three for the first 3 */
  bar.innerHTML = Array.from({ length: plan.of }, (_, i) => `<i${i < used ? ' class="is-used"' : ""}></i>`).join("");
}
