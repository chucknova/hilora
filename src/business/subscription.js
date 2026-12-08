/**
 * SUBSCRIPTION — Figma J13-13a (active), J13-13 (renewal payment failed),
 * J13-13b (lapsed). One page; the plan in plan.js picks the state.
 *
 * Filled in (no frame): the free-bookings state before a plan exists, bank
 * transfer / USSD wording, and the toast after paying. "Pay ₦10,000 now",
 * "Renew for ₦10,000" and "Subscribe" go to checkout.html, which comes back
 * with ?renewed or ?subscribed.
 * Parked (no destination designed yet): Update payment method, Update receipts
 * email, View billing history, Manage, Cancel plan.
 * Links: ?state=active|failed|lapsed|free. A "Preview state" picker (dev
 * server or ?preview) switches between the frames.
 */
import { gsap } from "gsap";
import { loadPlan, planStatus, setPlanState, settlePlan, resetPlan, FREE } from "./plan.js";
import { renderPlan } from "./sidebar.js";
import { initToast } from "./toast.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EMAIL = "adekunle@brightspark.ng";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Everything a state shows, from the stored plan. */
function view(plan) {
  const status = planStatus(plan);
  const { sub, freeUsed } = plan;

  if (status === "free") {
    const left = FREE - Math.min(freeUsed, FREE);
    const paused = left === 0;
    return {
      status,
      pill: ["No plan yet", "info"],
      note: [`${Math.min(freeUsed, FREE)} of 3 free bookings used this month`, "info"],
      actions: { pay: "Subscribe for ₦10,000", href: "/business/checkout.html?from=subscription", manage: false },
      details: [
        { label: "Free bookings", hint: "Your first 3 completed bookings each month are free", value: `${Math.min(freeUsed, FREE)} of 3 used` },
        { label: "After that", hint: "Subscribe to keep accepting bookings this month", value: "₦10,000 a month", strong: true },
        paused
          ? { label: "New bookings", hint: "Subscribe to accept them again", value: "Paused", tone: "danger" }
          : { label: "New bookings", hint: left === 1 ? "1 more free booking, then subscribe" : `${left} more free bookings, then subscribe`, value: "Open", tone: "success" },
      ],
      manage: null,
    };
  }

  const card = sub.method === "card";
  const payWith = card ? "Visa •••• 0921" : sub.method === "ussd" ? "USSD" : "Bank transfer";
  const history = {
    label: "Billing history",
    hint: sub.failedPayments ? `${plural(sub.payments, "payment")}, ${sub.failedPayments} failed` : plural(sub.payments, "payment"),
    value: `Last: ${sub.last}`,
    action: ["View", "View billing history"],
  };
  const manage = (methodHint) => [
    { label: "Plan type", value: "Monthly" },
    { label: "Billing cycle", value: "Monthly, on the 20th" },
    { label: "Payment method", hint: methodHint, value: payWith, action: ["Update", "Update payment method"] },
    { label: "Receipts sent to", value: EMAIL, action: ["Update", "Update receipts email"] },
    history,
  ];

  if (status === "failed") {
    return {
      status,
      pill: ["Payment failed", "warn"],
      note: [`Pay by ${sub.grace} to keep accepting new bookings`, "warn"],
      actions: { pay: "Pay ₦10,000 now", href: "/business/checkout.html?renew=1", manage: true },
      details: [
        { label: "Renewal date", hint: "Your plan renews every month", value: sub.renewsFull },
        { label: "Recurring charge", hint: "Monthly plan for the next cycle", value: "₦10,000", strong: true },
        { label: "Grace period", hint: "New bookings pause after this date", value: sub.graceFull, tone: "warn" },
      ],
      manage: manage("Declined on 20 Dec"),
    };
  }

  if (status === "lapsed") {
    return {
      status,
      pill: ["Lapsed", "danger"],
      note: ["New bookings are paused. Renew to accept them again.", "danger"],
      actions: { pay: "Renew for ₦10,000", href: "/business/checkout.html?renew=1", manage: true },
      details: [
        { label: "Lapsed on", hint: "The final payment retry didn’t go through", value: sub.lapsedFull },
        { label: "Recurring charge", hint: "Charged when you renew, then every month", value: "₦10,000", strong: true },
        { label: "New bookings", hint: "Jobs in progress are still finished and paid", value: "Paused", tone: "danger" },
      ],
      manage: manage(`Declined on ${sub.lapsedOn}`),
    };
  }

  /* active (and "new", straight after paying) */
  return {
    status: "active",
    pill: ["Active", "success"],
    note: [card ? `Renews automatically on ${sub.renews}` : `Renews on ${sub.renews}. We’ll remind you 3 days before.`, "success"],
    actions: null,
    details: [
      { label: "Renewal date", hint: card ? "Your plan renews every month" : "You renew it yourself each month", value: sub.renewsFull },
      { label: "Recurring charge", hint: card ? "Charged to your Visa ending 0921" : `Paid by ${payWith.toLowerCase()} when you renew`, value: "₦10,000", strong: true },
      { label: "New bookings", hint: "Quote and accept as many as you like", value: "Open", tone: "success" },
    ],
    manage: manage(card ? "Charged automatically each month" : "You pay each month"),
  };
}

function rowHtml(r) {
  const val = `<dd class="bz-sub__val${r.strong ? " is-strong" : ""}${r.tone ? ` is-${r.tone}` : ""}">${r.value}</dd>`;
  const act = r.action ? `<dd class="bz-sub__act"><button type="button" class="bz-sub__link" aria-label="${r.action[1]}">${r.action[0]}</button></dd>` : "";
  const hint = r.hint ? `<span class="bz-sub__hint">${r.hint}</span>` : "";
  return `<div class="bz-sub__row${r.action ? " has-action" : ""}"><dt><span class="bz-sub__label">${r.label}</span>${hint}</dt>${val}${act}</div>`;
}

export function initSubscription() {
  const params = new URLSearchParams(location.search);
  const state = params.get("state");
  if (["active", "failed", "lapsed", "free"].includes(state)) {
    setPlanState(state);
    /* applied once: Back from checkout shouldn't reset it */
    params.delete("state");
    history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));
  }
  settlePlan();
  renderPlan();

  const $ = (k) => document.querySelector(`[data-s="${k}"]`);
  const toast = initToast();

  function render() {
    const v = view(loadPlan());
    document.body.dataset.plan = v.status;

    /* before a plan, the heading is the free allowance, not the plan you haven't bought */
    $("name").textContent = v.status === "free" ? "Free bookings" : "Monthly";
    $("price").innerHTML = v.status === "free" ? "<strong>3</strong> free bookings a month" : "<strong>₦10,000</strong> per month";
    const pill = $("pill");
    pill.textContent = v.pill[0];
    pill.dataset.tone = v.pill[1];
    $("note").dataset.tone = v.note[1];
    $("note-text").textContent = v.note[0];

    const actions = $("actions");
    actions.hidden = !v.actions;
    if (v.actions) {
      $("pay").textContent = v.actions.pay;
      $("pay").href = v.actions.href;
      $("manage-btn").hidden = !v.actions.manage;
    }

    $("details").innerHTML = v.details.map(rowHtml).join("");
    $("manage").hidden = !v.manage;
    $("cancel").hidden = !v.manage;
    if (v.manage) $("manage-rows").innerHTML = v.manage.map(rowHtml).join("");
  }
  render();

  /* back from checkout */
  if (params.has("renewed") || params.has("subscribed")) {
    const { sub } = loadPlan();
    const renewed = params.has("renewed");
    params.delete("renewed");
    params.delete("subscribed");
    history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));
    if (sub) {
      toast({
        title: renewed ? "Payment received" : "You’re subscribed",
        text: renewed ? `Your plan is active again and new bookings are open. Next renewal ${sub.renews}.` : `Monthly plan, ${sub.method === "card" ? "renews" : "next payment due"} ${sub.renews}. New bookings are open.`,
      });
      if (!reduce()) {
        gsap.fromTo(".bz-sub__summary", { boxShadow: "0 0 0 3px rgba(17, 90, 59, 0.4)" }, { boxShadow: "0 0 0 0 rgba(17, 90, 59, 0)", duration: 1.4, delay: 0.2, ease: "power2.out", clearProps: "boxShadow" });
        gsap.fromTo(".bz-sub__pill", { scale: 0.85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, delay: 0.15, ease: "back.out(2.2)", clearProps: "all" });
      }
    }
  }

  if (import.meta.env?.DEV || params.has("preview")) addPicker();
}

const FRAMES = [
  ["J13-13a · Active", "active"],
  ["J13-13 · Payment failed", "failed"],
  ["J13-13b · Lapsed", "lapsed"],
  ["Free bookings (filled in)", "free"],
];
function addPicker() {
  const status = planStatus();
  const current = Math.max(0, FRAMES.findIndex(([, s]) => s === (status === "new" ? "active" : status)));
  const box = document.createElement("label");
  box.className = "bz-picker";
  box.innerHTML = `Preview state<select>${FRAMES.map(([name], i) => `<option value="${i}"${i === current ? " selected" : ""}>${name}</option>`).join("")}</select>`;
  box.querySelector("select").addEventListener("change", (e) => {
    resetPlan();
    location.href = `${location.pathname}?state=${FRAMES[Number(e.target.value)][1]}&preview`;
  });
  document.body.append(box);
}
