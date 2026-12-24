/**
 * SUBSCRIPTION CHECKOUT — Figma J13-12 (card).
 *
 * Reached from the J13-11 paywall: /business/checkout.html?for=kemi&method=card
 * Only the Card method is designed; Bank transfer and USSD reuse its parts with
 * their own "what happens next" copy. Paystack's window is not part of the
 * design, so "Continue to pay" shows a short wait, records the subscription,
 * confirms the booking and returns to Your bookings for the J13-12b receipt.
 *
 * Also (filled in, same layout):
 *   ?from=subscription  subscribe from the Subscription page, no booking
 *   ?renew=1            pay after a failed renewal or a lapse (J13-13/13b);
 *                       with &for=<id> it comes from the lapsed paywall
 */
import { gsap } from "gsap";
import { loadBookings, saveBooking } from "./bookings-data.js";
import { subscribe, renew, planDates, planStatus, resetPlan, savePlan, setPlanState, FREE } from "./plan.js";
import { previewPicker } from "../market/preview.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const NEXT = {
  card: {
    icon: "/assets/business/f4/i-card-lg.svg",
    title: "Pay with your card in Paystack’s secure window",
    text: "Your plan renews automatically each month. With bank transfer or USSD, you renew yourself each month.",
  },
  transfer: {
    icon: "/assets/business/f4/i-bank.svg",
    title: "Pay by bank transfer in Paystack’s secure window",
    text: "Paystack shows you an account number to send ₦10,000 to. You renew yourself each month, and we’ll remind you 3 days before.",
  },
  ussd: {
    icon: "/assets/business/f4/i-dial.svg",
    title: "Pay with a USSD code in Paystack’s secure window",
    text: "Pick your bank and dial the code Paystack shows you. You renew yourself each month, and we’ll remind you 3 days before.",
  },
};

export function initCheckout() {
  const params = new URLSearchParams(location.search);
  const renewing = params.has("renew");
  const fromSub = renewing || params.get("from") === "subscription";
  const forId = params.get("for") || (fromSub ? null : "kemi");
  const booking = forId ? loadBookings().find((b) => b.id === forId) : null;
  const form = document.querySelector("[data-co-form]");
  const after = document.querySelector("[data-co-after]");
  const status = planStatus();

  if (booking) document.querySelectorAll("[data-co-first]").forEach((el) => (el.textContent = booking.first));
  else after.hidden = true;

  /* nothing to pay for (e.g. Back after paying) */
  const home = booking ? "/business/bookings.html" : "/business/subscription.html";
  if (renewing ? !["failed", "lapsed"].includes(status) : status !== "free") {
    location.replace(booking ? `${home}?${renewing ? "renewed" : "subscribed"}=${booking.id}` : home);
    return;
  }
  if (!booking) document.querySelector(".bz-co-head a").href = home;
  if (!booking) document.querySelector(".bz-co-head a").setAttribute("aria-label", "Hilora, back to your subscription");

  const rows = document.querySelectorAll(".bz-co__rows dd");
  rows[1].textContent = `Today, ${planDates().today}`;
  rows[2].textContent = planDates().renewsFull;
  if (renewing) {
    rows[1].textContent = "Today";
    rows[2].textContent = status === "lapsed" ? "30 Jan 2027" : "20 Jan 2027";
    if (!booking) {
      after.hidden = false;
      after.querySelector("span").textContent = status === "lapsed" ? "After you pay, you can accept as many bookings as you like again." : "After you pay, your plan stays active with unlimited bookings.";
    }
  }

  const start = NEXT[params.get("method")] ? params.get("method") : "card";
  form.querySelector(`[value="${start}"]`).checked = true;

  const box = document.querySelector(".bz-co__next");
  function show(method, animate) {
    const n = NEXT[method];
    const fill = () => {
      document.querySelector("[data-co-icon]").style.setProperty("--icon", `url(${n.icon})`);
      document.querySelector("[data-co-title]").textContent = n.title;
      document.querySelector("[data-co-text]").textContent = n.text;
    };
    fill();
    if (animate && !reduce()) gsap.fromTo(box.children, { autoAlpha: 0.2, y: 4 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.04, ease: "power2.out", clearProps: "all" });
  }
  show(start, false);
  form.addEventListener("change", (e) => {
    if (e.target.name === "method") show(e.target.value, true);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const method = form.method.value;
    const btn = form.querySelector(".bz-co__go");
    btn.classList.add("is-busy");
    btn.setAttribute("aria-label", "Waiting for Paystack");
    form.querySelectorAll("input").forEach((i) => (i.disabled = true));
    setTimeout(() => {
      if (renewing) renew(method);
      else subscribe(method);
      if (booking && booking.state === "needs") saveBooking(booking.id, { state: "confirmed" });
      const back = renewing ? "renewed" : "subscribed";
      location.href = booking ? `/business/bookings.html?${back}=${booking.id}` : `/business/subscription.html?${back}`;
    }, reduce() ? 300 : 1400);
  });

  /* prototype-only: the ways to get here */
  const VIEWS = {
    booking: ["J13-12 · To accept a booking", () => { savePlan({ freeUsed: FREE }); return "?for=kemi&method=card"; }],
    plan: ["From Upgrade, no booking", () => "?from=subscription"],
    failed: ["After a failed payment", () => { setPlanState("failed"); return "?renew=1"; }],
    lapsed: ["After the plan lapsed", () => { setPlanState("lapsed"); return "?renew=1"; }],
  };
  previewPicker([["Checkout", Object.entries(VIEWS).map(([k, [name]]) => [k, name])]], renewing ? status : booking ? "booking" : "plan", (k) => {
    resetPlan();
    sessionStorage.removeItem("hilora:bookings");
    location.href = location.pathname + VIEWS[k][1]();
  }, "bz-picker");
}
