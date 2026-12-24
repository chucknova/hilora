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
 * A quote request becomes a booking once one of its quotes is paid for: the
 * checkout saves who in "hilora:booked-<id>" (requests.js bookedWith).
 *
 * jobAt(job, state) is the My jobs card for any job at any step, so a step
 * picked here (or in the "Preview state" picker) shows the same on My jobs.
 */
import { gsap } from "gsap";
import { ONGOING, PAST } from "./jobs-data.js";
import { byId, plural } from "./contractors.js";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";
import { nextSteps } from "./job-states.js";
import { askPay, checkActions, paintContractor, paintExtra, paintFacts, quote, reviewCard, openDecision, setupCancel, setupPayment, setupReview, shortName } from "./parts.js";
import { photoRow } from "./viewer.js";
import { WORK } from "./photos.js";
import { sentRequests } from "./quote-request.js";
import { bookedWith, quoteOf, requestCard, requestFor } from "./requests.js";
import { BOOKING_STEPS, previewPicker } from "./preview.js";
import { initReport } from "./report.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY = "hilora:other-jobs";
const ICON = { booked: "booked", working: "build", check: "fact", done: "task" };
const D = "done", N = "now", T = "todo", A = "alert", O = "off";
const TRACK = {
  waiting: [N, T, T, T], booked: [N, T, T, T], working: [D, N, T, T], check: [D, D, N, T], problem: [D, D, A, T],
  "done-review": [D, D, D, D], "done-reviewed": [D, D, D, D], "done-auto": [D, D, D, D], resolved: [D, D, D, D],
  cancelled: [O, O, O, O], "not-confirmed": [O, O, O, O],
};
/* the business stays hidden until the contractor accepts */
const HIDDEN = ["waiting", "cancelled", "not-confirmed"];

export function savedOther() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export const amountOf = (job) => job.amount ?? Number(job.money.split(" ")[0].replace(/\D/g, ""));
/* the fee is kept if they had accepted by the time you cancelled */
const feeKept = (job) => savedOther()[`${job.id}-kept`] ?? job.state !== "waiting";
/** What cancelling gives back: the service fee too, until they accept. */
export const refundOf = (job) => naira(amountOf(job) + (feeKept(job) ? 0 : SERVICE_FEE));
/* a part refund after a report: the sample one, or about 15% */
const partOf = (job) => job.refund ?? Math.round((amountOf(job) * 0.15) / 500) * 500;
/* "AquaFix", "Bright Spark" */
const shortBiz = (name) => (/^[A-Z][a-z]+[A-Z]/.test(name) ? name.split(" ")[0] : name.split(" ").slice(0, 2).join(" "));
const pageOf = (id) => `/contractors/booking.html?job=${id}`;

/** A job's card on My jobs at a given step. */
export function jobAt(job, s) {
  const { first, business, name, trade } = byId(job.who);
  const biz = shortBiz(business);
  const held = `${naira(amountOf(job))} held`;
  const paid = `${naira(amountOf(job))} paid`;
  const act = (text, kind = "outline", extra = "") => ({ text, href: `${pageOf(job.id)}${extra}`, kind });
  const done = { tab: "past", pill: { text: "Done", tone: "done" }, meta: `${business} · Finished today`, money: paid };
  const off = { tab: "past", pill: { text: "Cancelled", tone: "muted" }, meta: "Cancelled today" };
  const at = {
    waiting: { tab: "ongoing", stage: 2, pill: null, meta: `${shortName(name)}, ${plural(trade, 1)} · Paid ${job.paid.split(",")[0].replace("Today", "today")} · ${job.area}`, money: held, text: `Waiting for ${first} to accept. If they don’t, you get a full refund.`, actions: [act("Cancel booking", "danger", "&cancel"), act("View booking")] },
    booked: { tab: "ongoing", stage: 2, pill: null, meta: `${business} · ${job.date} · ${job.area}`, money: held, text: `Booking accepted. You can call or message ${biz}.`, actions: [act("View booking")] },
    working: { tab: "ongoing", stage: 2, pill: null, meta: `${business} · ${job.date} · ${job.area}`, money: held, text: "Work has started. Latest update today at 1:20pm.", actions: [act("View booking")] },
    check: { tab: "ongoing", stage: 3, pill: { text: "Needs you", tone: "needs" }, meta: `${business} · ${job.date} · ${job.area}`, money: `${held} · releases in 47h`, text: `${biz} marked the job done. Check it and confirm, or report a problem.`, actions: [act("Check the work", "primary")] },
    problem: { tab: "ongoing", stage: 3, alert: true, pill: { text: "Under review", tone: "warn" }, meta: `${business} · Reported today · ${job.area}`, money: held, text: "Hilora is reviewing both sides. We decide within 5 working days.", actions: [act("View report")] },
    "done-review": { ...done, text: `You confirmed the job. How did ${biz} do?`, actions: [act("Leave a review", "primary")] },
    "done-reviewed": { ...done, text: `You rated this job ${savedOther()[`${job.id}-review`]?.stars || 5} stars.`.replace(" 1 stars", " 1 star"), actions: [act("View receipt", "link", "&receipt"), act("View booking")] },
    "done-auto": { ...done, meta: `${business} · Released today`, text: `Payment was released automatically 48 hours after ${biz} marked it done.`, actions: [act("View receipt", "link", "&receipt"), act("Leave a review")] },
    resolved: { tab: "past", pill: { text: "Partly refunded", tone: "warn" }, meta: `${business} · Decided today`, money: `${naira(partOf(job))} refunded`, text: `Hilora refunded ${naira(partOf(job))} to your Visa ending 4417 and released ${naira(amountOf(job) - partOf(job))} to ${biz}.`, actions: [act("View decision")] },
    cancelled: { ...off, money: `${refundOf(job)} refunded`, text: "You cancelled before work started. Refund sent to your card, usually 5 to 10 working days.", actions: [act("View refund")] },
    "not-confirmed": { ...off, money: `${naira(amountOf(job) + SERVICE_FEE)} refunded`, text: "The contractor didn’t accept in time, so we cancelled and refunded you in full.", actions: [act("View booking")] },
  }[s];
  return { ...job, alert: false, ...at, state: s, base: job.state };
}

/* a request whose quote has been paid for, as a booking */
function bookedRequest(id) {
  const who = bookedWith(id);
  if (!who) return null;
  const r = requestFor(id);
  const q = quoteOf(id, who);
  const { title, faces } = requestCard(id);
  return jobAt({
    id, who, title, amount: q.price, money: `${naira(q.price)} held`, state: "waiting", date: q.startTime, area: r.area, paid: "Today, 2:05pm",
    ref: `HB-2611-0${440 + (id.length * 7 + r.title.length) % 50}`, ask: r.text, photos: r.photos, faces: [byId(who).photo], asked: faces.length,
  }, "waiting");
}

/** Every job but the rewire as this session has it: { ongoing, past }. Each has
 *  its first state in `base` once something changed it. */
export function otherJobs() {
  const saved = savedOther();
  const lists = { ongoing: [], past: [] };
  const all = [
    ...sentRequests().filter((r) => r.people).map((r) => ({ id: r.id, request: true, tab: "ongoing" })),
    ...ONGOING.map((j) => ({ ...j, tab: "ongoing" })),
    ...PAST.map((j) => ({ ...j, tab: "past" })),
  ];
  const moved = [];
  all.forEach((j) => {
    let job = j.request ? bookedRequest(j.id) || requestCard(j.id, j.tab === "past" ? j : {}) : j;
    if (job.state && saved[j.id] && saved[j.id] !== job.state && TRACK[saved[j.id]]) job = jobAt(job, saved[j.id]);
    if (job.tab === "past" && j.tab !== "past") moved.push(job); // just finished: first in Past
    else lists[job.tab].push(job);
  });
  lists.past.unshift(...moved);
  return lists;
}

export function initOtherJob(id, params) {
  const lists = otherJobs();
  const found = [...lists.ongoing, ...lists.past].find((j) => j.id === id);
  /* not booked yet: its page is the request, with the quotes */
  if (found?.request) return location.replace(found.href);
  /* the job as it first was, with the step it has reached kept apart */
  const job = found && { ...found, state: found.base || found.state };
  const $ = (s, r = document) => r.querySelector(s);
  if (!job) return notFound();

  const person = byId(job.who);
  const { first, business } = person;
  const amount = naira(amountOf(job));
  let sentPhotos = []; // kept until you leave the page
  let sentReport = savedOther()[`${id}-report`];
  let state = params.get("state") || found.state;
  if (!TRACK[state]) state = found.state;
  const back = naira(partOf(job));
  const rest = naira(amountOf(job) - partOf(job));
  const asked = job.photos || (job.pics || []).map((i, n) => ({ src: WORK[person.trade][i].src, alt: `Your photo ${n + 1}` }));

  document.title = `${job.title.replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&amp;/g, "&")} · Booking · Hilora`;
  $(".m-band__title").innerHTML = job.title;
  $(".m-band__crumb [aria-current]").innerHTML = job.title;

  const openPayment = setupPayment(() => breakdown(state));

  const toast = $(".jb-toast");
  function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(say.t);
    say.t = setTimeout(() => (toast.hidden = true), 3600);
  }
  const report = initReport({
    context: "booking",
    data: { short: first, job: `${job.title} · Booking ${job.ref}`, business, quote: amount, photo: person.photo },
    onJob: (words, photos) => { sentReport = words; sentPhotos = photos; save("problem", words); render("problem", true); say("Problem reported. Hilora is reviewing it."); },
    onContractor: () => say("Report sent. We’ll email you within 2 working days."),
  });

  /* what goes with a step: your report, your review, whether the fee is kept */
  function save(s, words, more = {}) {
    const all = savedOther();
    all[id] = s;
    if (words) all[`${id}-report`] = words;
    Object.entries(more).forEach(([k, v]) => (all[`${id}-${k}`] = v));
    try { sessionStorage.setItem(KEY, JSON.stringify(all)); } catch {}
  }
  const review = () => savedOther()[`${id}-review`];

  function copy(s) {
    const done = `Your job is done and ${first} has been paid`;
    switch (s) {
      case "waiting": return [`Waiting for ${first} to accept`, "This usually takes a few hours. If they don’t accept, you’ll get a full refund."];
      case "booked": return [`${first} has accepted your booking`, `They’ll start on ${job.date.replace(/, (from )?/, (_, from) => (from ? " from " : " at "))}.`];
      case "working": return [`${first} is working on your job`, `Started ${job.date.split(",")[0]}. They’ll mark it as done when they finish.`];
      case "check": return [`${first} says the job is done`, "Check the work and reply by Sun 22 Nov, 2:15pm."];
      case "problem": return ["We’re reviewing your report", "We decide within 5 working days."];
      case "done-review": return [done, "You confirmed the job."];
      case "done-reviewed": return [done, "You confirmed the job."];
      case "done-auto": return [done, "You didn’t reply within 48 hours, so we paid them automatically."];
      case "resolved": return ["We refunded part of your payment", `${back} is going back to your Visa ending 4417. ${first} was paid ${rest}.`];
      case "cancelled": return ["You cancelled this booking", !feeKept(job) ? `${first} hadn’t accepted it yet, so you got a full refund.` : job.state === "cancelled" ? "You cancelled before the work started." : `${first} had already accepted, so the ₦1,500 service fee isn’t refunded.`];
      default: return [`${first} didn’t accept your booking`, "You got a full refund to your Visa ending 4417."];
    }
  }
  function money(s) {
    if (s === "cancelled") return `${refundOf(job)} refunded to you`;
    if (s === "not-confirmed") return `${naira(amountOf(job) + SERVICE_FEE)} refunded to you`;
    if (s === "resolved") return `${back} refunded to you`;
    if (s === "problem") return `${amount} on hold`;
    if (s.startsWith("done")) return `${amount} paid to ${first}`;
    return `${amount} held by Hilora`;
  }
  /* the Payment dialog for this job at step `s` (same shape as job-states.js) */
  function breakdown(s) {
    const total = naira(amountOf(job) + SERVICE_FEE);
    const fee = naira(SERVICE_FEE);
    const paid = { title: "Paid", sub: job.paid, mode: "done" };
    const base = { ref: job.ref, paid: job.paid, title: job.title.replace(/&\w+;/g, " "), business: HIDDEN.includes(s) ? person.name : business, rows: [["Quote", amount], ["Hilora service fee", fee]], total: ["Total paid", total] };
    if (s.startsWith("done"))
      return { ...base, label: `Paid to ${first}`, amount, badge: { text: "Released", tone: "ok" }, steps: [paid, { title: "Held by Hilora", sub: "While the work was done", mode: "done" }, { title: `Paid to ${first}`, sub: s === "done-auto" ? "48 hours after they marked it done" : "After you confirmed the job", mode: "done" }] };
    if (s === "problem")
      return { ...base, label: "Held for this job", amount, badge: { text: "On hold", tone: "hold" }, steps: [paid, { title: "On hold while we review your report", sub: "We decide within 5 working days.", mode: "hold" }, { title: "Released, refunded or split", sub: "Depends on our decision", mode: "todo" }] };
    if (s === "resolved")
      return { ...base, label: "Refunded to you", amount: back, badge: { text: "Partly refunded", tone: "muted" }, steps: [paid, { title: "Held while we reviewed your report", sub: "Both sides were asked", mode: "done" }, { title: "Resolved", sub: `${back} back to Visa ending 4417, usually within 5 to 10 working days`, mode: "done" }], rows: [["Total paid", total], [`Paid to ${first}`, rest], ["Hilora service fee", fee]], total: ["Refunded to you", back] };
    if (HIDDEN.includes(s) && s !== "waiting") {
      const kept = s === "cancelled" ? feeKept(job) : false;
      return { ...base, label: "Refunded to you", amount: kept ? amount : total, badge: { text: "Refunded", tone: "muted" }, steps: [paid, { title: s === "cancelled" ? "Booking cancelled" : `${first} didn’t accept in time`, sub: s === "cancelled" ? "Before the work started" : "So we cancelled the booking", mode: "done" }, { title: "Refund sent", sub: "Back the way you paid, usually within 5 to 10 working days", mode: "done" }], rows: [["Total paid", total], ...(kept ? [["Hilora service fee, not refunded", fee]] : [])], total: ["Refunded to you", kept ? amount : total] };
    }
    return { ...base, label: "Held for this job", amount, badge: { text: "Held by Hilora", tone: "ok" }, steps: [paid, { title: "Held by Hilora", sub: "Safe with us while the work is done", mode: "now" }, { title: `Paid to ${first}`, sub: "When you confirm the job is done, or automatically 48 hours after they mark it done", mode: "todo" }] };
  }
  const SITE = { electrician: [1, 4, 6], plumber: [1, 2], ac: [4, 0], painter: [1, 12], carpenter: [5, 7], generator: [2, 3], tiler: [2, 3], mechanic: [0, 1, 3] };
  const site = (SITE[person.trade] || []).map((i) => WORK[person.trade][i]);
  const messages = `/contractors/messages.html?thread=${person.id}&job=${id}`;
  const card = (title, body, meta = "") => `<section class="jb-card jb-panel"><header class="jb-panel__head"><h3>${title}</h3>${meta}</header>${body}</section>`;
  const text = (s) => `<p class="jb-text">${s}</p>`;
  const link = (label, href, kind = "soft") => `<a href="${href}" class="jb-btn jb-btn--${kind}">${label}</a>`;
  const again = `/contractors/results.html?trade=${person.trade}`;
  const refund = () => card("Refund", `${text("Refunds go back the way you paid and usually arrive within 5 to 10 working days, depending on your bank.")}<p class="jb-done-line"><i class="jb-ico jb-ico--check" aria-hidden="true"></i>Refund sent${!changed() ? job.meta.replace("Cancelled", "") : " today"}</p>`);
  const more = (kind) => card("Need more work done?", `${text(`Book ${first} again, or request quotes for something new.`)}<div class="jb-actions">${link("Book again", `/contractors/results.html?add=${person.id}`, kind)}</div>`);
  const yours = () => card("Your request", `${text(job.ask)}${photoRow(asked, { title: "Your photos" })}`);
  function cards(s) {
    switch (s) {
      case "working": return card("Latest update", `<p class="jb-text jb-text--ink">Everything is going to plan. I’ll message you if anything changes.</p>${photoRow(site, { title: "Latest update" })}<div class="jb-actions">${link("Reply", messages, "primary")}</div>`, `<p class="jb-meta">Today, 1:20pm</p>`) + card("What happens next", text(`When ${first} marks the job as done, you’ll check the work and confirm. Then we pay them.`));
      case "waiting": return card("What happens next", text(`Once ${first} accepts, you’ll see the business name and phone number.`));
      case "booked": return card("What happens next", nextSteps(first));
      case "check": return card("Final update", `<p class="jb-text jb-text--ink">All done. Please check everything and confirm if you’re happy.</p>${photoRow(site, { title: "Final update" })}`, `<p class="jb-meta">Today, 2:15pm</p>`);
      case "problem": return (sentReport || !changed() ? card("Your report", `${text(`${first} can add their side and photos. We look at both before deciding.`)}${quote(sentReport || "Some tiles near the shower sound hollow and two are already cracked.")}${photoRow(sentPhotos, { title: "Your photos" })}<div class="jb-actions">${link("Add more details", messages, "primary")}</div>`, `<p class="jb-meta">${sentReport ? "Sent today" : "Sent Wed 18 Nov"}</p>`) : "") + card("What happens next", text("We may release the payment, refund you in full or refund part of it. We’ll explain the decision either way."));
      case "done-reviewed": {
        const r = review() || { stars: 5, text: id === "sockets" ? "Quick and tidy. All three sockets work and the burnt wire was replaced too." : "" };
        return card("Your review", `<span class="stars stars--gold" style="--rating: ${r.stars}" role="img" aria-label="${r.stars} out of 5"></span>${r.text ? quote(r.text) : ""}`, review() ? `<p class="jb-meta">Today</p>` : "") + more("primary");
      }
      case "resolved": return card("Our decision", `<p class="jb-text jb-text--ink">Part of the work wasn’t finished and ${first} didn’t come back to complete it, so we refunded the cost of that part.</p><div class="jb-actions"><button type="button" class="jb-btn jb-btn--primary" data-decision>View full decision</button></div>`, `<p class="jb-meta">${changed() ? "Today" : "Tue 10 Nov"}</p>`) + reviewCard(first, { soft: true });
      case "cancelled": case "not-confirmed": return card("Still need this done?", `${text("Send a new request and compare quotes.")}<div class="jb-actions">${link("Find another contractor", again, "primary")}</div>`) + refund();
      case "done-auto": return reviewCard(first, { open: true });
      default: return reviewCard(first) + more("soft");
    }
  }

  const changed = () => state !== job.state; // moved on in this visit
  function render(s, animate = false) {
    state = s;
    picker.set(s);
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
    paintContractor({ person, job: id, reveal: !HIDDEN.includes(s), message: !["cancelled", "not-confirmed"].includes(s), note: s === "not-confirmed" ? "Didn’t accept in time" : s === "cancelled" ? (!feeKept(job) ? "Cancelled before they accepted" : "Cancelled before the work started") : "" });
    paintExtra(s === "check" ? { left: "47 hours left", html: checkActions(first) } : {});
    const help = $(".jb-help");
    const cancellable = s === "waiting" || s === "booked";
    help.querySelector("strong").textContent = cancellable ? "Cancel booking" : "Need help with something?";
    help.querySelector(".jb-link__sub").textContent = cancellable ? (s === "waiting" ? `Free until ${first} accepts` : "Check the cancellation rules before you cancel") : s === "check" ? "Report a problem with the job or the contractor" : "Contact Hilora";

    $(".jb__body").innerHTML = cards(s) + yours();
    setupReview((r) => {
      save("done-reviewed", "", { review: r });
      render("done-reviewed", true);
      say("Thanks, your review is posted.");
    });
    if (animate && !reduce) gsap.from($(".jb__body").children, { opacity: 0, y: 16, duration: 0.45, stagger: 0.08, ease: "power3.out", clearProps: "all" });
    if (animate) requestAnimationFrame(() => $(".jb-status__title").focus());
  }

  $(".jb__main").addEventListener("click", (e) => {
    if (e.target.closest("[data-report]")) return report.openJob();
    if (e.target.closest("[data-decision]"))
      return openDecision({ first, back, kept: rest, date: changed() ? "Fri 20 Nov" : "Tue 10 Nov", said: sentReport || "Two points in the back room were never finished.", found: `The photos show that part of the work wasn’t finished. ${first} didn’t come back to complete it, so we refunded the cost of that part.` });
    if (!e.target.closest("[data-confirm]")) return;
    askPay(first, amountOf(job)).then((ok) => {
      if (!ok) return;
      save("done-review");
      render("done-review", true);
      say(`Thanks. ${first} has been paid.`);
    });
  });

  /* the row under Payment: cancel while it's still allowed, otherwise help */
  const canCancel = () => state === "waiting" || state === "booked";
  const openCancel = setupCancel((accepted) => {
    save("cancelled", "", { kept: accepted });
    render("cancelled", true);
    say("Booking cancelled. Your refund is on its way.");
  });
  const startCancel = () => openCancel(first, amountOf(job), state !== "waiting");
  $(".jb-help").addEventListener("click", () => (canCancel() ? startCancel() : report.openHelp()));

  /* prototype-only: any step; My jobs follows */
  const picker = previewPicker([["Booking", BOOKING_STEPS]], state, (s) => {
    save(s);
    render(s, true);
  });

  render(state);
  if (params.has("cancel") && canCancel()) startCancel();
  if (params.has("receipt")) openPayment();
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
