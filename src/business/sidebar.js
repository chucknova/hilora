/**
 * Shared contractor sidebar (partials/biz-sidebar.html). Each page says what it
 * needs on <body>:
 *   data-nav="requests"      which link is the current page
 *   data-requests="3"        coral count on Requests (J13-06 onwards)
 *   data-free-used="2"       free-bookings card: "2 of 3 …" with 2 coral bars
 * Copy comes from the Figma frames: J13-16 (0 used), J13-06/J13-19 (2 used),
 * J13-11 (3 used), J13-12b (subscribed) and J13-13a/13/13b (active, payment
 * failed, lapsed). The plan kept for the session
 * (plan.js) overrides the page default once there is one.
 */
import { loadPlan, planStatus } from "./plan.js";
import { openRequests } from "./requests-state.js";

/* the client's rule since 22 Dec: the first 3 are free, then 1 every calendar month */
const FREE_TEXT = "Your first 3 are free, then 1 free every month";
const USED_UP = "Your next free booking is on 1 December";

export function initSidebar() {
  const { nav, requests } = document.body.dataset;
  if (nav) document.querySelector(`.bz-side [data-nav="${nav}"]`)?.setAttribute("aria-current", "page");

  const count = document.querySelector("[data-requests-count]");
  if (count && requests) {
    /* the page's figure, less any request answered on the Requests page */
    const left = openRequests().length;
    count.textContent = left;
    count.hidden = left === 0;
  }

  renderPlan();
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
      lapsed: ["Plan lapsed", "Renew to accept bookings"],
    }[planStatus(plan)];
    title.textContent = t;
    text.textContent = x;
    return;
  }
  title.textContent = `${used} of 3 free bookings used`;
  text.textContent = used < 3 ? FREE_TEXT : USED_UP;
  bar.querySelectorAll("i").forEach((b, i) => b.classList.toggle("is-used", i < used));
}
