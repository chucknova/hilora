/**
 * SUBSCRIPTION — Figma J13-13a (active), J13-13 (renewal payment failed),
 * J13-13b (lapsed). One page; the plan in plan.js picks the state.
 *
 * Filled in (no frame): the free-bookings state before a plan exists, a cancelled
 * plan that runs to the end of its month, bank transfer / USSD wording, the pop-ups
 * behind Update, View and Cancel plan, and the toast after paying. "Pay ₦10,000 now",
 * "Renew for ₦10,000" and "Subscribe" go to checkout.html, which comes back with
 * ?renewed or ?subscribed. "Manage" jumps to the Manage plan rows.
 * Links: ?state=active|failed|lapsed|ending|free. A "Preview state" picker (dev
 * server or ?preview) switches between them.
 */
import { gsap } from "gsap";
import { endPlan, keepPlan, loadPlan, planDates, planStatus, resetPlan, setPlanState, settlePlan, updatePlan } from "./plan.js";
import { renderPlan } from "./sidebar.js";
import { initToast } from "./toast.js";
import { fadeClose, riseOpen } from "./dialogs.js";
import { confirmFirst } from "../confirm.js";
import { downloadReceipt, payments } from "./receipt.js";
import { previewPicker } from "../market/preview.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EMAIL = "adekunle@brightspark.ng";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Everything a state shows, from the stored plan. */
function view(plan) {
  const status = planStatus(plan);
  const { sub, freeUsed } = plan;

  if (status === "free") {
    const { of } = plan;
    const left = Math.max(0, of - freeUsed);
    const { next, useBy } = planDates(plan);
    return {
      status,
      pill: ["No plan yet", "info"],
      price: `<strong>${left}</strong> of ${of} free booking${of === 1 ? "" : "s"} left`,
      note: [left === 0 ? `Your next free booking is on ${next}` : of === 1 ? `Use it by ${useBy}. It doesn’t carry over.` : "Then you get 1 free booking every month", "info"],
      actions: { pay: "Subscribe for ₦10,000", href: "/business/checkout.html?from=subscription", manage: false },
      details: [
        of === 1
          ? { label: "Free bookings", hint: "You get 1 every month", value: `${freeUsed} of 1 used` }
          : { label: "Free bookings", hint: "Your first 3 are free", value: `${freeUsed} of 3 used` },
        { label: "Next free booking", hint: "It doesn’t carry over to the next month", value: of === 1 && left ? "Ready now" : left ? "After your first 3" : next, tone: of === 1 && left ? "success" : "" },
        { label: "Unlimited bookings", hint: "Subscribe any time, and cancel any time", value: "₦10,000 a month", strong: true },
      ],
      manage: null,
    };
  }

  const card = sub.method === "card";
  const last4 = sub.card || "0921";
  const payWith = card ? `Visa •••• ${last4}` : sub.method === "ussd" ? "USSD" : "Bank transfer";
  const history = {
    label: "Billing history",
    hint: sub.failedPayments ? `${plural(sub.payments, "payment")}, ${sub.failedPayments} failed` : plural(sub.payments, "payment"),
    value: `Last: ${sub.last}`,
    action: ["View", "View billing history"],
  };
  const manage = (methodHint) => [
    { label: "Plan type", value: "Monthly" },
    { label: "Billing cycle", value: `Monthly, on the ${ordinal(sub.renews)}` },
    { label: "Payment method", hint: methodHint, value: payWith, action: ["Update", "Update payment method"] },
    { label: "Receipts sent to", value: sub.email || EMAIL, action: ["Update", "Update receipts email"] },
    history,
  ];

  if (status === "failed") {
    return {
      status,
      pill: ["Payment failed", "warn"],
      note: [`Pay by ${sub.grace} to keep unlimited bookings`, "warn"],
      actions: { pay: "Pay ₦10,000 now", href: "/business/checkout.html?renew=1", manage: true },
      details: [
        { label: "Renewal date", hint: "Your plan renews every month", value: sub.renewsFull },
        { label: "Recurring charge", hint: "Monthly plan for the next cycle", value: "₦10,000", strong: true },
        { label: "Grace period", hint: "After this date you get 1 free booking a month", value: sub.graceFull, tone: "warn" },
      ],
      manage: manage(sub.changed ? "Pay now to use it" : "Declined on 20 Dec"),
    };
  }

  if (status === "lapsed") {
    return {
      status,
      pill: ["Lapsed", "danger"],
      note: ["You’re back to 1 free booking a month. Renew for unlimited bookings.", "danger"],
      actions: { pay: "Renew for ₦10,000", href: "/business/checkout.html?renew=1", manage: true },
      details: [
        { label: "Lapsed on", hint: "The final payment retry didn’t go through", value: sub.lapsedFull },
        { label: "Recurring charge", hint: "Charged when you renew, then every month", value: "₦10,000", strong: true },
        { label: "Free bookings", hint: "You can still finish jobs in progress", value: "1 from 1 January", strong: true },
      ],
      manage: manage(sub.changed ? "Used when you renew" : `Declined on ${sub.lapsedOn}`),
    };
  }

  if (status === "ending") {
    return {
      status,
      pill: ["Cancelled", "warn"],
      note: [`Unlimited bookings until ${sub.renews}. Then you get 1 free booking a month.`, "warn"],
      actions: { keep: true },
      details: [
        { label: "Plan ends", hint: "You’ve paid up to this date", value: sub.renewsFull },
        { label: "Recurring charge", hint: "You won’t be charged again", value: "None", strong: true },
        { label: "New bookings", hint: "Quote and accept as many as you like until then", value: "Open", tone: "success" },
      ],
      manage: manage("Not charged again"),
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
      { label: "Recurring charge", hint: card ? `Charged to your Visa ending ${last4}` : `Paid by ${payWith.toLowerCase()} when you renew`, value: "₦10,000", strong: true },
      { label: "New bookings", hint: "Quote and accept as many as you like", value: "Open", tone: "success" },
    ],
    manage: manage(card ? "Charged automatically each month" : "You pay each month"),
  };
}

/* "20 Dec" → "20th" */
function ordinal(d) {
  const n = parseInt(d, 10);
  return n + (n % 100 > 10 && n % 100 < 14 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
}

function rowHtml(r) {
  const val = `<dd class="bz-sub__val${r.strong ? " is-strong" : ""}${r.tone ? ` is-${r.tone}` : ""}">${r.value}</dd>`;
  const act = r.action ? `<dd class="bz-sub__act"><button type="button" class="bz-sub__link" aria-haspopup="dialog" data-do="${r.action[1]}" aria-label="${r.action[1]}">${r.action[0]}</button></dd>` : "";
  const hint = r.hint ? `<span class="bz-sub__hint">${r.hint}</span>` : "";
  return `<div class="bz-sub__row${r.action ? " has-action" : ""}"><dt><span class="bz-sub__label">${r.label}</span>${hint}</dt>${val}${act}</div>`;
}

export function initSubscription() {
  const params = new URLSearchParams(location.search);
  const state = params.get("state");
  if (["active", "failed", "lapsed", "ending", "free"].includes(state)) {
    setPlanState(state === "ending" ? "active" : state);
    if (state === "ending") endPlan();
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
    $("price").innerHTML = v.status === "free" ? v.price : "<strong>₦10,000</strong> per month";
    const pill = $("pill");
    pill.textContent = v.pill[0];
    pill.dataset.tone = v.pill[1];
    $("note").dataset.tone = v.note[1];
    $("note-text").textContent = v.note[0];

    const actions = $("actions");
    actions.hidden = !v.actions;
    if (v.actions) {
      $("keep").hidden = !v.actions.keep;
      $("pay").hidden = !v.actions.pay;
      $("pay").textContent = v.actions.pay || "";
      if (v.actions.pay) $("pay").href = v.actions.href;
      $("manage-btn").hidden = !v.actions.manage;
    }

    $("details").innerHTML = v.details.map(rowHtml).join("");
    $("manage").hidden = !v.manage;
    $("cancel").hidden = !v.manage || v.status === "ending";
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
        text: renewed ? `Your plan is active again, with unlimited bookings. Next renewal ${sub.renews}.` : `Monthly plan, ${sub.method === "card" ? "renews" : "next payment due"} ${sub.renews}. You can accept as many bookings as you like.`,
      });
      if (!reduce()) {
        gsap.fromTo(".bz-sub__summary", { boxShadow: "0 0 0 3px rgba(17, 90, 59, 0.4)" }, { boxShadow: "0 0 0 0 rgba(17, 90, 59, 0)", duration: 1.4, delay: 0.2, ease: "power2.out", clearProps: "boxShadow" });
        gsap.fromTo(".bz-sub__pill", { scale: 0.85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, delay: 0.15, ease: "back.out(2.2)", clearProps: "all" });
      }
    }
  }

  /* ---------- the pop-ups behind Update, View and Cancel plan ---------- */
  const dlg = (k) => document.getElementById(`${k}-dialog`);
  let opener = "";
  function openDialog(d, from) {
    opener = from;
    riseOpen(d);
    d.querySelector("h2").focus();
  }
  const refocus = () => document.querySelector(`[data-do="${opener}"]`)?.focus({ preventScroll: true });
  ["method", "email", "history"].map(dlg).forEach((d) => {
    d.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => fadeClose(d, refocus)));
    d.addEventListener("cancel", (e) => { e.preventDefault(); fadeClose(d, refocus); });
    d.addEventListener("click", (e) => { if (e.target === d) fadeClose(d, refocus); });
  });
  const methodForm = dlg("method").querySelector("form");
  const emailForm = dlg("email").querySelector("form");
  const emailBox = emailForm.email.closest(".bz-input");
  const badEmail = (on) => {
    document.getElementById("email-err").hidden = !on;
    emailBox.classList.toggle("is-invalid", on);
    emailForm.email.toggleAttribute("aria-invalid", on);
  };
  $("manage-rows").addEventListener("click", (e) => {
    const what = e.target.closest("[data-do]")?.dataset.do;
    if (!what) return;
    const { sub } = loadPlan();
    if (what === "Update payment method") {
      methodForm.reset();
      document.getElementById("method-err").hidden = true;
      document.querySelector("[data-method-now]").innerHTML = `You pay with <strong>${sub.method === "card" ? `Visa •••• ${sub.card || "0921"}` : sub.method === "ussd" ? "USSD" : "bank transfer"}</strong> now.`;
      openDialog(dlg("method"), what);
    } else if (what === "Update receipts email") {
      emailForm.reset();
      emailBox.classList.remove("is-filled");
      badEmail(false);
      document.querySelector("[data-email-now]").textContent = sub.email || EMAIL;
      openDialog(dlg("email"), what);
    } else {
      document.querySelector("[data-history]").innerHTML = payments(sub).map((p, i) => `<li><div><p class="bz-hist__date">${p.date}</p><p class="bz-hist__what">Monthly plan${p.ok ? `, receipt ${p.no}` : ""}</p></div><div class="bz-hist__amt"><p>${p.amount}</p>${p.ok ? `<button type="button" class="bz-sub__link" data-receipt="${i}" aria-label="Download receipt for ${p.date}">Download receipt</button>` : `<p class="bz-hist__bad">Payment failed</p>`}</div></li>`).join("");
      openDialog(dlg("history"), what);
    }
  });
  document.querySelector("[data-history]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-receipt]");
    const { sub } = loadPlan();
    if (b) downloadReceipt(payments(sub)[b.dataset.receipt], sub);
  });
  methodForm.addEventListener("change", () => (document.getElementById("method-err").hidden = true));
  methodForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const method = methodForm.method.value;
    if (!method) {
      document.getElementById("method-err").hidden = false;
      return methodForm.querySelector("input").focus();
    }
    const btn = methodForm.querySelector("[type=submit]");
    btn.classList.add("is-busy"); // Paystack's window would open here for a card
    setTimeout(() => {
      btn.classList.remove("is-busy");
      updatePlan({ method, changed: true, ...(method === "card" && { card: "4482" }) });
      render();
      fadeClose(dlg("method"), () => {
        refocus();
        toast({ title: "Payment method updated", text: method === "card" ? "Your plan is now charged to your Visa ending 4482." : "You’ll pay each month yourself. We’ll remind you 3 days before." });
      });
    }, reduce() ? 0 : 900);
  });
  emailForm.email.addEventListener("input", () => {
    emailBox.classList.toggle("is-filled", emailForm.email.value !== "");
    badEmail(false);
  });
  emailForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = emailForm.email.value.trim();
    if (!/^[^\s@<>"&]+@[^\s@<>"&]+\.[a-z]{2,}$/i.test(email)) {
      badEmail(true);
      return emailForm.email.focus();
    }
    updatePlan({ email });
    render();
    fadeClose(dlg("email"), () => {
      refocus();
      toast({ title: "Receipts email updated", text: `Receipts now go to ${email}.` });
    });
  });

  $("manage-btn").addEventListener("click", () => {
    $("manage").scrollIntoView({ behavior: reduce() ? "auto" : "smooth", block: "start" });
    $("manage-title").focus({ preventScroll: true });
  });
  $("cancel-btn").addEventListener("click", async () => {
    const { sub } = loadPlan();
    const unpaid = ["failed", "lapsed"].includes(sub.status);
    const ok = await confirmFirst({
      title: "Cancel your plan?",
      points: unpaid
        ? ["You won’t be charged again", "You get 1 free booking a month from 1 January", "You can still finish and be paid for jobs in progress"]
        : [`You keep unlimited bookings until ${sub.renews}`, "After that you get 1 free booking a month", "Your profile, badges and reviews stay live"],
      yes: "Cancel plan", no: "Keep my plan", danger: true,
    });
    if (!ok) return;
    endPlan();
    render();
    renderPlan();
    $("name").tabIndex = -1;
    $("name").focus();
    toast({ title: "Plan cancelled", text: unpaid ? "You won’t be charged again." : `You won’t be charged again. It ends on ${sub.renews}.` });
  });
  $("keep").addEventListener("click", () => {
    keepPlan();
    render();
    renderPlan();
    $("name").tabIndex = -1;
    $("name").focus();
    toast({ title: "Your plan is back on", text: `It renews on ${loadPlan().sub.renews}, as before.` });
  });

  const status = planStatus();
  previewPicker([["Subscription", FRAMES]], status === "new" ? "active" : status, (k) => {
    resetPlan();
    location.href = `${location.pathname}?state=${k}`;
  }, "bz-picker");
}

const FRAMES = [
  ["active", "J13-13a · Active"], ["failed", "J13-13 · Payment failed"], ["lapsed", "J13-13b · Lapsed"],
  ["ending", "Cancelled, still running"], ["free", "Free bookings, no plan"],
];
