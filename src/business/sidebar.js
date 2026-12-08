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

const FREE_TEXT = {
  0: "Your first 3 completed bookings each month are free",
  1: "2 more free completed bookings this month",
  2: "Next completed booking is this month’s last free one",
  3: "Subscribe to keep accepting bookings this month",
};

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
  title.textContent = `${used} of 3 free bookings this month`;
  text.textContent = FREE_TEXT[used] ?? FREE_TEXT[3];
  bar.querySelectorAll("i").forEach((b, i) => b.classList.toggle("is-used", i < used));
}
