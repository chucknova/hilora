/**
 * F5 PAY THE REGISTRATION FEE (professional/checkout.html), frames P5-02 to P5-04.
 *
 * Reached from the approved dashboard (P5-01). Card and USSD go through
 * Paystack's window, which isn't designed: "Continue to pay" shows a short
 * wait, then the payment clears, the profile goes live and the dashboard
 * opens with P5-05. Bank transfer (P5-02a) shows the account to pay into;
 * "I've sent the money" marks it as sent (P5-04) and the dashboard waits in
 * "pending" until Hilora sees it clear.
 *
 * Paystack decides when a card is declined (P5-03), so that frame, like the
 * others, is in the "Preview state" picker (dev server or ?preview), which
 * sets ?view=card|transfer|ussd|declined|pending. "Try again" then goes
 * through.
 */
import { loadPro, savePro } from "./account.js";
import { busy } from "../shared/auth-kit.js";
import { startReview } from "./dashboard.js";
import { PAY_REF, SENT_AT, PAID_AT, feeBasis } from "./dash-data.js";

const $ = (s, root = document) => root.querySelector(s);
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const DASH = "/professional/dashboard.html";

const NEXT = {
  card: { icon: "card-lg", title: "Pay with your card in Paystack’s secure window", text: "No renewals. This is the only fee you’ll pay Hilora." },
  ussd: { icon: "m-dial", title: "Pay with a USSD code in Paystack’s secure window", text: "Pick your bank and dial the code Paystack shows you. No renewals." },
};
const SECURED = {
  card: "Opens Paystack’s secure window. Hilora never sees your card or bank details.",
  ussd: "Opens Paystack’s secure window. Hilora never sees your card or bank details.",
  transfer: "Paystack confirms your transfer. Hilora never sees your card or bank details.",
};
const VIEWS = [
  ["card", "P5-02 Checkout · card"],
  ["transfer", "P5-02a Checkout · bank transfer"],
  ["ussd", "Checkout · USSD (filled in)"],
  ["declined", "P5-03 Card declined"],
  ["pending", "P5-04 Confirming your payment"],
];

export function initCheckout() {
  const params = new URLSearchParams(location.search);
  let pro = loadPro();

  /* the preview picker: start the checkout in a given frame */
  const view = params.get("view");
  let declined = false;
  if (VIEWS.some(([v]) => v === view)) {
    const state = view === "pending" ? "pending" : "approved";
    const review = ["approved", "pending"].includes(pro.review?.state) ? { ...pro.review, state } : startReview(state, pro);
    pro = savePro({ review, pay: view === "pending" ? { state: "pending", method: "transfer", ref: PAY_REF, sentAt: SENT_AT } : null });
    declined = view === "declined";
    params.delete("view");
    if (!["card", "transfer", "ussd"].includes(params.get("method"))) params.set("method", view === "transfer" || view === "ussd" ? view : "card");
    history.replaceState(null, "", `${location.pathname}?${params}`);
  }

  /* nothing to pay: not approved yet, or already live */
  const state = pro.review?.state;
  if (!["approved", "pending"].includes(state)) {
    location.replace(DASH);
    return;
  }

  const announce = (text) => {
    const box = $("[data-announce]");
    box.textContent = "";
    setTimeout(() => (box.textContent = text), 60);
  };
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());
  $("[data-fee-basis]").textContent = feeBasis(pro.profile);

  const choose = $("[data-choose]");
  const pending = $("[data-pending]");
  function showPending(focus) {
    const pay = loadPro().pay || {};
    $("[data-pay-ref]").textContent = pay.ref || PAY_REF;
    $("[data-pay-sent]").textContent = pay.sentAt || SENT_AT;
    choose.hidden = true;
    pending.hidden = false;
    if (focus) {
      $("#pc-pending-title").focus();
      if (!reduce()) pending.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 350, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  }
  if (state === "pending") {
    showPending(false);
    if (import.meta.env?.DEV || params.has("preview")) addPicker("pending");
    return;
  }

  /* ---------- P5-02 / P5-02a / P5-03: choosing how to pay ---------- */
  const form = $("[data-pay-form]");
  const go = $("[data-go]");
  const start = ["card", "transfer", "ussd"].includes(params.get("method")) ? params.get("method") : "card";
  form.querySelector(`[value="${start}"]`).checked = true;

  function show(method, animate) {
    const transfer = method === "transfer";
    $("[data-declined]").hidden = !(declined && method === "card");
    $("[data-next]").hidden = transfer;
    $("[data-transfer]").hidden = !transfer;
    if (!transfer) {
      const n = NEXT[method];
      $("[data-next-icon]").style.setProperty("--icon", `url(/assets/pro/pay/${n.icon}.svg)`);
      $("[data-next-title]").textContent = n.title;
      $("[data-next-text]").textContent = n.text;
    }
    go.textContent = transfer ? "I’ve sent the money" : declined && method === "card" ? "Try again" : "Continue to pay ₦50,000";
    $("[data-secured]").textContent = SECURED[method];
    if (animate && !reduce()) {
      const box = transfer ? $("[data-transfer]") : $("[data-next]");
      box.animate([{ opacity: 0.2, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  }
  show(start, false);
  form.addEventListener("change", (e) => {
    if (e.target.name !== "method") return;
    show(e.target.value, true);
    const url = new URL(location.href);
    url.searchParams.set("method", e.target.value);
    history.replaceState(null, "", url);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const method = form.method.value;
    busy(go, true);
    go.setAttribute("aria-label", method === "transfer" ? "Marking your transfer as sent" : "Waiting for Paystack");
    form.querySelectorAll("input").forEach((i) => (i.disabled = true));
    const review = loadPro().review;
    if (method === "transfer") {
      setTimeout(() => {
        savePro({ review: { ...review, state: "pending" }, pay: { state: "pending", method, ref: PAY_REF, sentAt: SENT_AT } });
        showPending(true);
        announce("Marked as sent. We’re confirming your transfer.");
      }, reduce() ? 300 : 700);
      return;
    }
    setTimeout(() => {
      savePro({ review: { ...review, state: "live", latest: null }, pay: { state: "paid", method, ref: PAY_REF, paidAt: PAID_AT, celebrate: true } });
      location.href = DASH;
    }, reduce() ? 300 : 1400);
  });

  if (import.meta.env?.DEV || params.has("preview")) addPicker(declined ? "declined" : start);
}

function addPicker(now) {
  const box = document.createElement("label");
  box.className = "bz-picker";
  box.innerHTML = `Preview state<select>${VIEWS.map(([v, name]) => `<option value="${v}"${v === now ? " selected" : ""}>${name}</option>`).join("")}</select>`;
  box.querySelector("select").addEventListener("change", (e) => {
    const url = new URL(location.href);
    url.searchParams.delete("method");
    url.searchParams.set("view", e.target.value);
    location.href = url;
  });
  document.body.append(box);
}
