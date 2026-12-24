/**
 * BOOKING PAGE for the other jobs on My jobs (?job=<id>).
 *
 * The booking page's twelve states (job-states.js) are written for the live
 * rewire. The other jobs on My jobs (jobs-data.js) have no frames of their
 * own, so this view is filled in with the same parts (parts.js): their title,
 * contractor, money, status line and tracker. It never touches the rewire's
 * saved state ("hilora:job-state"). ?state= can show a later step, ?cancel and
 * ?report open those dialogs straight away (links on My jobs). What you do here
 * is kept for the session ("hilora:other-jobs") so My jobs agrees.
 *
 * "Fix leaking kitchen sink" becomes a booking once one of its quotes is paid
 * for: the checkout saves who in "hilora:booked-sink".
 */
import { gsap } from "gsap";
import { ONGOING, PAST } from "./jobs-data.js";
import { byId, plural } from "./contractors.js";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";
import { nextSteps } from "./job-states.js";
import { checkActions, paintContractor, paintExtra, paintFacts, quote, reviewCard, setupCancel, setupReview, shortName } from "./parts.js";
import { photoRow } from "./viewer.js";
import { initReport } from "./report.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY = "hilora:other-jobs";
const ICON = { booked: "booked", working: "build", check: "fact", done: "task" };
const D = "done", N = "now", T = "todo", A = "alert", O = "off";
const TRACK = {
  waiting: [N, T, T, T], booked: [N, T, T, T], check: [D, D, N, T], problem: [D, D, A, T],
  "done-review": [D, D, D, D], "done-reviewed": [D, D, D, D], "done-auto": [D, D, D, D], resolved: [D, D, D, D],
  cancelled: [O, O, O, O], "not-confirmed": [O, O, O, O],
};
/* the business stays hidden until the contractor accepts */
const HIDDEN = ["waiting", "cancelled", "not-confirmed"];

export function savedOther() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
}
const amountOf = (job) => Number(job.money.split(" ")[0].replace(/\D/g, ""));
/** What cancelling gives back: the service fee too, until they accept. */
export const refundOf = (job) => naira(amountOf(job) + (job.state === "waiting" ? SERVICE_FEE : 0));

/** The Ongoing jobs, with the sink as a booking once it has been paid for. */
export function ongoingJobs() {
  let who = null;
  try { who = sessionStorage.getItem("hilora:booked-sink"); } catch {}
  if (!QUOTES[who]?.price) return [...ONGOING];
  const p = byId(who);
  const page = "/contractors/booking.html?job=sink";
  return ONGOING.map((j) => j.id !== "sink" ? j : {
    ...j, who, state: "waiting", stage: 1, pill: null, date: QUOTES[who].startTime, area: "Yaba", faces: [p.photo],
    meta: `${shortName(p.name)}, ${plural(p.trade, 1)} · Paid today · Yaba`, money: `${naira(QUOTES[who].price)} held`,
    text: `Waiting for ${p.first} to accept. If they don’t, you get a full refund.`,
    actions: [{ text: "Cancel booking", href: `${page}&cancel`, kind: "danger" }, { text: "View booking", href: page, kind: "outline" }],
  });
}

export function initOtherJob(id, params) {
  const job = [...ongoingJobs(), ...PAST].find((j) => j.id === id && j.state);
  const $ = (s, r = document) => r.querySelector(s);
  if (!job) return notFound();

  const person = byId(job.who);
  const { first, business } = person;
  const amount = naira(amountOf(job));
  let sentPhotos = []; // kept until you leave the page
  let sentReport = savedOther()[`${id}-report`];
  let state = savedOther()[id] || params.get("state") || job.state;
  if (!TRACK[state]) state = job.state;

  document.title = `${job.title} · Booking · Hilora`;
  $(".m-band__title").textContent = job.title;
  $(".m-band__crumb [aria-current]").textContent = job.title;

  /* the payment row only reads here: the breakdown dialog is the rewire's */
  const pay = document.createElement("div");
  pay.className = "jb-link jb-pay is-static";
  pay.innerHTML = `<span><strong>Payment</strong><span class="jb-link__sub">Visa ending 4417</span></span>`;
  $(".jb-pay").replaceWith(pay);

  const toast = $(".jb-toast");
  function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(say.t);
    say.t = setTimeout(() => (toast.hidden = true), 3600);
  }
  const report = initReport({
    context: "booking",
    data: { short: first, business, quote: amount, photo: person.photo },
    onJob: (words, photos) => { sentReport = words; sentPhotos = photos; save("problem", words); render("problem", true); say("Problem reported. Hilora is reviewing it."); },
    onContractor: () => say("Report sent. We’ll email you within 2 working days."),
  });

  function save(s, words) {
    const all = savedOther();
    all[id] = s;
    if (words) all[`${id}-report`] = words;
    try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  }

  function copy(s) {
    const done = `Your job is done and ${first} has been paid`;
    switch (s) {
      case "waiting": return [`Waiting for ${first} to accept`, "This usually takes a few hours. If they don’t accept, you’ll get a full refund."];
      case "booked": return [`${first} has accepted your booking`, `They’ll start on ${job.date.replace(/, (from )?/, (_, from) => (from ? " from " : " at "))}.`];
      case "check": return [`${first} says the job is done`, "Check the work and reply by Sun 22 Nov, 2:15pm."];
      case "problem": return ["We’re reviewing your report", "We decide within 5 working days."];
      case "done-review": return [done, "You confirmed the job."];
      case "done-reviewed": return [done, job.text];
      case "done-auto": return [done, "You didn’t reply within 48 hours, so we paid them automatically."];
      case "resolved": return ["We refunded part of your payment", `₦25,000 is going back to your Visa ending 4417. ${first} was paid ₦160,000.`];
      case "cancelled": return ["You cancelled this booking", job.state === "waiting" ? `${first} hadn’t accepted it yet, so you got a full refund.` : job.state === "cancelled" ? "You cancelled before the work started." : `${first} had already accepted, so the ₦1,500 service fee isn’t refunded.`];
      default: return [`${first} didn’t accept your booking`, "You got a full refund to your Visa ending 4417."];
    }
  }
  function money(s) {
    if (s === "cancelled") return `${job.state === "cancelled" ? amount : refundOf(job)} refunded to you`;
    if (s === "not-confirmed" || s === "resolved") return `${job.money} to you`;
    if (s === "problem") return `${amount} on hold`;
    if (s.startsWith("done")) return `${amount} paid to ${first}`;
    return `${amount} held by Hilora`;
  }
  const card = (title, body, meta = "") => `<section class="jb-card jb-panel"><header class="jb-panel__head"><h3>${title}</h3>${meta}</header>${body}</section>`;
  const text = (s) => `<p class="jb-text">${s}</p>`;
  const link = (label, href, kind = "soft") => `<a href="${href}" class="jb-btn jb-btn--${kind}">${label}</a>`;
  const again = `/contractors/results.html?trade=${person.trade}`;
  const refund = () => card("Refund", `${text("Refunds go back the way you paid and usually arrive within 5 to 10 working days, depending on your bank.")}<p class="jb-done-line"><i class="jb-ico jb-ico--check" aria-hidden="true"></i>Refund sent${job.state === state ? job.meta.replace("Cancelled", "") : " today"}</p>`);
  const more = (kind) => card("Need more work done?", `${text(`Book ${first} again, or request quotes for something new.`)}<div class="jb-actions">${link("Book again", `/contractors/results.html?add=${person.id}`, kind)}</div>`);
  function cards(s) {
    switch (s) {
      case "waiting": return card("What happens next", text(`Once ${first} accepts, you’ll see the business name and phone number.`));
      case "booked": return card("What happens next", nextSteps(first));
      case "check": return "";
      case "problem": return (sentReport ? card("Your report", `${text(`${first} can add their side and photos. We look at both before deciding.`)}${quote(sentReport)}${photoRow(sentPhotos, { title: "Your photos" })}`, `<p class="jb-meta">Sent today</p>`) : "") + card("What happens next", text("We may release the payment, refund you in full or refund part of it. We’ll explain the decision either way."));
      case "done-reviewed": return card("Your review", `<span class="stars stars--gold" style="--rating: 5" role="img" aria-label="5 out of 5"></span>`) + more("primary");
      case "resolved": return reviewCard(first, { soft: true });
      case "cancelled": case "not-confirmed": return card("Still need this done?", `${text("Send a new request and compare quotes.")}<div class="jb-actions">${link("Find another contractor", again, "primary")}</div>`) + refund();
      default: return reviewCard(first) + (s === "done-auto" ? "" : more("soft"));
    }
  }

  function render(s, animate = false) {
    state = s;
    const [title, sub] = copy(s);
    $(".jb-status__title").textContent = title;
    $(".jb-status__sub").textContent = sub;
    [...document.querySelectorAll(".jb-track li")].forEach((li, i) => {
      const mode = TRACK[s][i];
      li.dataset.mode = mode;
      li.querySelector(".jb-ico").className = `jb-ico jb-ico--${mode === "done" ? "check" : mode === "alert" ? "report" : ICON[li.dataset.step]}`;
      li.setAttribute("aria-current", mode === "now" || mode === "alert" ? "step" : "false");
    });
    paintFacts([job.date, `${job.area}, Lagos`, money(s)]);
    paintContractor({ person, reveal: !HIDDEN.includes(s), message: !["cancelled", "not-confirmed"].includes(s), note: s === "not-confirmed" ? "Didn’t accept in time" : s === "cancelled" ? (job.state === "waiting" ? "Cancelled before they accepted" : "Cancelled before the work started") : "" });
    paintExtra(s === "check" ? { left: "47 hours left", html: checkActions(first) } : {});
    const help = $(".jb-help");
    const cancellable = s === "waiting" || s === "booked";
    help.querySelector("strong").textContent = cancellable ? "Cancel booking" : "Need help with something?";
    help.querySelector(".jb-link__sub").textContent = cancellable ? (s === "waiting" ? `Free until ${first} accepts` : "Check the cancellation rules before you cancel") : s === "check" ? "Report a problem with the job or the contractor" : "Contact Hilora";

    $(".jb__body").innerHTML = cards(s);
    setupReview(({ stars, text: words }) => {
      $(".jb-review").closest(".jb-panel").innerHTML = `<header class="jb-panel__head"><h3>Your review</h3><p class="jb-meta">Today</p></header>
        <span class="stars stars--gold" style="--rating: ${stars}" role="img" aria-label="${stars} out of 5"></span>${words ? quote(words) : ""}`;
      say("Thanks, your review is posted.");
      $(".jb-status__title").focus();
    });
    if (animate && !reduce) gsap.from($(".jb__body").children, { opacity: 0, y: 16, duration: 0.45, stagger: 0.08, ease: "power3.out", clearProps: "all" });
    if (animate) requestAnimationFrame(() => $(".jb-status__title").focus());
  }

  $(".jb__main").addEventListener("click", (e) => {
    if (e.target.closest("[data-report]")) return report.openJob();
    if (!e.target.closest("[data-confirm]")) return;
    save("done-review");
    render("done-review", true);
    say(`Thanks. ${first} has been paid.`);
  });

  /* the row under Payment: cancel while it's still allowed, otherwise help */
  const canCancel = () => state === "waiting" || state === "booked";
  const openCancel = setupCancel(() => {
    save("cancelled");
    render("cancelled", true);
    say("Booking cancelled. Your refund is on its way.");
  });
  const startCancel = () => openCancel(first, amountOf(job), state !== "waiting");
  $(".jb-help").addEventListener("click", () => (canCancel() ? startCancel() : report.openHelp()));

  render(state);
  if (params.has("cancel") && canCancel()) startCancel();
  if (params.has("report") && state === "check") report.openJob();
}

function notFound() {
  document.title = "Booking not found · Hilora";
  document.querySelector(".m-band__title").textContent = "Booking not found";
  document.querySelector(".m-band__crumb [aria-current]").textContent = "Not found";
  document.querySelector(".jb").innerHTML = `<section class="jb-card jb-panel"><header class="jb-panel__head"><h2>We couldn’t find this booking</h2></header>
    <p class="jb-text">It may have been removed, or the link is incomplete.</p>
    <div class="jb-actions"><a href="/contractors/jobs.html" class="jb-btn jb-btn--primary">Go to My jobs</a></div></section>`;
}
