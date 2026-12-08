/**
 * BOOKING PAGE for the other jobs on My jobs (?job=<id>).
 *
 * The booking page's twelve states (job-states.js) are written for the live
 * rewire. The other jobs on My jobs (jobs-data.js) have no frames of their
 * own, so this view is filled in from the same parts: their title, contractor,
 * money, status line and tracker, read from jobs-data.js. It never touches the
 * rewire's saved state ("hilora:job-state"). ?state= can show a later step
 * (for example the AC job after you confirm it on My jobs). Cancelling here is
 * kept for the session ("hilora:other-jobs") so My jobs agrees.
 */
import { gsap } from "gsap";
import { ONGOING, PAST } from "./jobs-data.js";
import { initReport } from "./report.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY = "hilora:other-jobs";
const ICON = { booked: "booked", working: "working", check: "fact", done: "task" };
const D = "done", N = "now", T = "todo", A = "alert", O = "off";
const TRACK = {
  waiting: [N, T, T, T], booked: [D, T, T, T], check: [D, D, N, T], problem: [D, D, A, T],
  "done-review": [D, D, D, D], "done-reviewed": [D, D, D, D], "done-auto": [D, D, D, D], resolved: [D, D, D, D],
  cancelled: [O, O, O, O], "not-confirmed": [O, O, O, O],
};

export function savedOther() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function initOtherJob(id, params) {
  const job = [...ONGOING, ...PAST].find((j) => j.id === id && j.state);
  const $ = (s, r = document) => r.querySelector(s);
  if (!job) return notFound();

  const [first, ...rest] = job.meta.split(" · ");
  const biz = job.state === "cancelled" || job.state === "not-confirmed" ? "Your contractor" : first;
  const when = job.state === "cancelled" || job.state === "not-confirmed" ? first : rest[0] || "";
  const area = rest[1] || "";
  const short = biz.split(" ").slice(0, 2).join(" ");
  let state = savedOther()[id] || params.get("state") || job.state;
  if (!TRACK[state]) state = job.state;

  document.title = `${job.title} · Booking · Hilora`;
  $(".m-band__title").textContent = job.title;
  $(".m-band__crumb [aria-current]").textContent = job.title;
  $(".jb-status__photo").src = job.faces[0];
  $(".jb-status__name").textContent = biz;
  $(".jb-who").innerHTML = `
    <img src="${job.faces[0]}" width="48" height="48" alt="" />
    <div class="jb-who__copy"><p class="jb-who__name">${biz}</p><p class="jb-who__meta">${[when, area].filter(Boolean).join(" · ")}</p></div>`;

  /* the payment row only reads here: the breakdown dialog is the rewire's */
  const pay = $(".jb-pay");
  const payInfo = document.createElement("div");
  payInfo.className = "jb-card jb-link jb-pay is-static";
  payInfo.innerHTML = `<span><strong>Payment</strong><span class="jb-link__sub"></span></span>`;
  pay.replaceWith(payInfo);

  const toast = $(".jb-toast");
  function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(say.t);
    say.t = setTimeout(() => (toast.hidden = true), 3600);
  }
  const report = initReport({
    context: "booking",
    data: { short, business: biz, quote: job.money.split(" ")[0], photo: job.faces[0] },
    onJob: () => { save("problem"); render("problem", true); say("Problem reported. Hilora is reviewing it."); },
    onContractor: () => say("Report sent. We’ll email you within 2 working days."),
  });

  function save(s) {
    const all = savedOther();
    all[id] = s;
    try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  }

  function copy(s) {
    const amount = job.money.split(" ")[0];
    switch (s) {
      case "waiting": return [`Waiting for ${short} to confirm`, job.text];
      case "booked": return ["You’ve booked successfully", job.text];
      case "check": return ["Check the work", job.text];
      case "problem": return ["Problem reported", "Hilora is reviewing both sides. We’ll reply within 2 working days."];
      case "done-review": return ["Job done!", `You confirmed the job. ${short} has been paid. How did they do?`];
      case "done-reviewed": return ["Job done!", job.text];
      case "done-auto": return ["Job done!", job.text];
      case "resolved": return [job.pill?.text || "Resolved", job.text];
      case "cancelled": return job.state === "cancelled" ? ["You cancelled this booking", job.text] : ["You cancelled this booking", `Refund of ${amount} sent to your card, usually 3–5 working days.`];
      default: return ["The contractor didn’t confirm", job.text];
    }
  }
  function money(s) {
    const amount = job.money.split(" ")[0];
    if (s === "cancelled" && job.state !== "cancelled") return `${amount} refunded`;
    if (s === "done-review" && job.state === "check") return `${amount} paid`;
    return job.money;
  }

  function render(s, animate = false) {
    state = s;
    const [title, sub] = copy(s);
    $(".jb-status__title").textContent = title;
    $(".jb-status__sub").textContent = sub;
    const pill = $(".jb-status__pill");
    pill.hidden = true;
    [...document.querySelectorAll(".jb-track li")].forEach((li, i) => {
      const mode = TRACK[s][i];
      li.dataset.mode = mode;
      li.querySelector(".jb-ico").className = `jb-ico jb-ico--${mode === "done" ? "check" : ICON[li.dataset.step]}`;
      li.setAttribute("aria-current", mode === "now" || mode === "alert" ? "step" : "false");
    });
    payInfo.querySelector(".jb-link__sub").textContent = money(s);
    const help = $(".jb-help");
    const canCancel = s === "waiting" || s === "booked";
    help.querySelector("strong").textContent = canCancel ? "Cancel booking" : "Need help with something?";
    help.querySelector(".jb-link__sub").textContent = canCancel ? "Free until the contractor starts" : "Contact Hilora or report a problem";
    help.classList.toggle("jb-help--cancel", canCancel);

    const rows = [["Contractor", biz], ["When", when], ["Area", area], ["Payment", money(s)]].filter(([, v]) => v);
    const review = s === "done-review" || s === "done-auto";
    $(".jb__right").innerHTML = `
      <section class="jb-card jb-panel"><header class="jb-panel__head"><h3>About this booking</h3></header>
        <dl class="jb-facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
        <div class="jb-actions"><a href="/contractors/jobs.html${PAST.includes(job) || s.startsWith("done") || s === "cancelled" ? "?tab=past" : ""}" class="jb-btn jb-btn--soft">Back to My jobs</a></div>
      </section>
      ${review ? `<section class="jb-card jb-panel"><header class="jb-panel__head"><h3>How did ${short} do?</h3></header>
        <p class="jb-text">Your review helps other customers choose. Only people who booked can leave one.</p>
        <form class="jb-review jb-review--simple" novalidate>
          <fieldset class="jb-stars"><legend class="sr-only">Your rating</legend>
            ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}" class="sr-only" /><span aria-hidden="true">★</span><span class="sr-only">${n} star${n > 1 ? "s" : ""}</span></label>`).join("")}
          </fieldset>
          <p class="jb-stars__word" aria-live="polite">Tap a star to rate</p>
          <button type="submit" class="jb-btn jb-btn--primary" disabled>Post review</button>
        </form></section>` : ""}`;
    wireReview();
    if (animate && !reduce) gsap.from($(".jb__right").children, { opacity: 0, y: 16, duration: 0.45, stagger: 0.08, ease: "power3.out", clearProps: "all" });
    if (animate) requestAnimationFrame(() => $(".jb-status__title").focus());
  }

  function wireReview() {
    const form = $(".jb-review--simple");
    if (!form) return;
    const words = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
    form.addEventListener("change", (e) => {
      const n = Number(e.target.value);
      form.querySelectorAll(".jb-stars label").forEach((l, i) => l.classList.toggle("is-on", i < n));
      form.querySelector(".jb-stars__word").textContent = words[n];
      form.querySelector('[type="submit"]').disabled = false;
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const n = Number(form.stars.value);
      form.closest(".jb-panel").innerHTML = `<header class="jb-panel__head"><h3>Your review</h3></header>
        <span class="stars stars--gold" style="--rating: ${n}" role="img" aria-label="${n} out of 5"></span><p class="jb-text">Thanks, your review is posted.</p>`;
      say("Thanks, your review is posted.");
    });
  }

  /* help row: cancel while it's still allowed, otherwise the help dialog */
  const cancel = $(".jb-cancel");
  const cancelForm = cancel.querySelector("form");
  const cancelBtn = cancelForm.querySelector('[value="cancel"]');
  cancel.querySelectorAll('[data-bind="business"]').forEach((el) => (el.textContent = short));
  cancel.querySelectorAll('[data-bind="refund"]').forEach((el) => (el.textContent = job.money.split(" ")[0]));
  $(".jb-help").addEventListener("click", (e) => {
    e.preventDefault();
    if (!$(".jb-help").classList.contains("jb-help--cancel")) return report.openHelp();
    cancelForm.reset();
    cancelBtn.disabled = true;
    cancel.showModal();
  });
  cancelForm.addEventListener("change", () => (cancelBtn.disabled = !cancelForm.reason.value));
  cancel.addEventListener("close", () => {
    if (cancel.returnValue !== "cancel") return;
    save("cancelled");
    render("cancelled", true);
    say("Booking cancelled. Your refund is on its way.");
  });

  render(state);
}

function notFound() {
  document.title = "Booking not found · Hilora";
  document.querySelector(".m-band__title").textContent = "Booking not found";
  document.querySelector(".m-band__crumb [aria-current]").textContent = "Not found";
  document.querySelector(".jb").innerHTML = `<section class="jb-card jb-panel"><header class="jb-panel__head"><h2>We couldn’t find this booking</h2></header>
    <p class="jb-text">It may have been removed, or the link is incomplete.</p>
    <div class="jb-actions"><a href="/contractors/jobs.html" class="jb-btn jb-btn--primary">Go to My jobs</a></div></section>`;
}
