/**
 * MY JOB BOOKINGS (J12-13)
 *
 * Two tabs, Ongoing and Past, each a list of job cards (jobs-data.js). Ongoing
 * cards carry the 4-part bar: Getting quotes · Booked · Check the work · Done
 * (navy = done, orange = where the job is now, amber = under review, grey = to
 * come). "Needs you" marks jobs waiting on the customer.
 *
 * One card is the live booking from the booking page: it reads that
 * page's state (sessionStorage "hilora:job-state") so both pages always agree.
 *
 * Actions that finish right here move the card with a short animation:
 *   - Confirm job is done (AC servicing): the bar fills to Done, the card folds
 *     out of Ongoing and lands at the top of Past as "Done".
 *   - Cancel request (Repaint): the card folds out and lands in Past as
 *     "Cancelled".
 * Everything else links to the page that handles it.
 *
 * Requests sent from the quote dialog (quote-request.js) come first in Ongoing,
 * still getting quotes; cancelling one keeps it in Past.
 *
 * Tabs: arrow keys move between them (ARIA tabs). Reduced motion: no movement.
 */
import { gsap } from "gsap";
import { PAST } from "./jobs-data.js";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";
import { ongoingJobs, refundOf, savedOther } from "./job-other.js";
import { byId } from "./contractors.js";
import { shortName } from "./parts.js";
import { sentRequests, saveRequests } from "./quote-request.js";
import { TRADES } from "./contractors.js";

/* what an Ongoing card turns into once that job is done or cancelled (this
   page or its own booking page; kept in "hilora:other-jobs") */
const AFTER = {
  "done-review": (j) => ({ pill: { text: "Done", tone: "done" }, money: `${j.money.split(" ")[0]} paid`, meta: `${j.meta.split(" · ")[0]} · Finished today`,
    text: `You confirmed the job. How did ${j.meta.split(" ")[0]} do?`, actions: [{ text: "Leave a review", href: `/contractors/booking.html?job=${j.id}`, kind: "primary" }] }),
  cancelled: (j) => ({ pill: { text: "Cancelled", tone: "muted" }, money: `${refundOf(j)} refunded`, meta: "Cancelled today",
    text: "You cancelled before work started. Refund sent to your card, usually 5 to 10 working days.", actions: [{ text: "View refund", href: `/contractors/booking.html?job=${j.id}`, kind: "outline" }] }),
  problem: () => ({ stage: 2, alert: true, pill: { text: "Under review", tone: "warn" }, text: "Hilora is reviewing both sides. We decide within 5 working days." }),
};

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const STEPS = ["Getting quotes", "Booked", "Check the work", "Done"];

// the live booking, described the way each booking state reads on this list
function liveJob() {
  let state = "working";
  let id = "chinedu";
  try {
    state = sessionStorage.getItem("hilora:job-state") || state;
    id = sessionStorage.getItem("hilora:booking") || id;
  } catch {}
  const c = QUOTES[id] || QUOTES.chinedu;
  const { first } = byId(id) || byId("chinedu");
  let back = c.price + SERVICE_FEE;
  try { if (sessionStorage.getItem("hilora:cancel-fee") === "kept") back = c.price; } catch {}
  const biz = c.business;
  const short = biz.split(" ").slice(0, 2).join(" ");
  const held = `${naira(c.price)} held`;
  const base = { id: "live", title: "Full rewire of a 3-bedroom flat", faces: [c.photo], live: true };
  const view = (text = "View booking", kind = "outline") => ({ text, href: "/contractors/booking.html", kind });
  const map = {
    waiting: { tab: "ongoing", stage: 1, meta: `${shortName(c.name)}, electrician · Paid Tue 17 Nov · Yaba`, money: held, text: `Waiting for ${first} to accept. If they don’t, you get a full refund.`, actions: [{ text: "Cancel booking", href: "/contractors/booking.html?cancel", kind: "danger" }, view()] },
    booked: { tab: "ongoing", stage: 1, meta: `${biz} · Starts Thu 19 Nov, 8am · Yaba`, money: held, text: `Booking accepted. ${short} arrives Thursday at 8am.`, actions: [view()] },
    working: { tab: "ongoing", stage: 1, meta: `${biz} · Thu 19 to Sat 21 Nov · Yaba`, money: held, text: "Work started on site. Day 2 of 3, latest update today at 4:40pm.", actions: [view()] },
    "working-empty": { tab: "ongoing", stage: 1, meta: `${biz} · Thu 19 to Sat 21 Nov · Yaba`, money: held, text: "Work started on site. Day 2 of 3, no updates yet.", actions: [view()] },
    check: { tab: "ongoing", stage: 2, pill: { text: "Needs you", tone: "needs" }, meta: `${biz} · Booked Thu 19 Nov · Yaba`, money: `${held} · releases in 47h`, text: `${short} marked the job done. Check it and confirm, or report a problem.`, actions: [view("Check the work", "primary")] },
    problem: { tab: "ongoing", stage: 2, alert: true, pill: { text: "Under review", tone: "warn" }, meta: `${biz} · Reported Mon 23 Nov · Yaba`, money: held, text: "Hilora is reviewing both sides. We decide within 5 working days.", actions: [view("View report")] },
    "done-review": { tab: "past", pill: { text: "Done", tone: "done" }, meta: `${biz} · Finished Sat 21 Nov`, money: `${naira(c.price)} paid`, text: `You confirmed the job. How did ${short} do?`, actions: [view("Leave a review", "primary")] },
    "done-reviewed": { tab: "past", pill: { text: "Done", tone: "done" }, meta: `${biz} · Finished Sat 21 Nov`, money: `${naira(c.price)} paid`, text: "You rated this job 5 stars.", actions: [{ text: "View receipt", href: "#", kind: "link" }, view("View booking")] },
    "done-auto": { tab: "past", pill: { text: "Done", tone: "done" }, meta: `${biz} · Released Mon 23 Nov`, money: `${naira(c.price)} paid`, text: `Payment was released automatically 48 hours after ${short} marked it done.`, actions: [view("Leave a review")] },
    resolved: { tab: "past", pill: { text: "Partly refunded", tone: "warn" }, meta: `${biz} · Decided Fri 27 Nov`, money: "₦25,000 refunded", text: `Hilora refunded ₦25,000 to your Visa and released ₦160,000 to ${short}.`, actions: [view("View decision")] },
    cancelled: { tab: "past", pill: { text: "Cancelled", tone: "muted" }, meta: "Cancelled Tue 17 Nov", money: `${naira(back)} refunded`, text: "You cancelled before work started. Refund sent to your card, usually 5 to 10 working days.", actions: [view("View refund")] },
    "not-confirmed": { tab: "past", pill: { text: "Cancelled", tone: "muted" }, meta: "Cancelled Wed 18 Nov", money: `${naira(c.price + SERVICE_FEE)} refunded`, text: "The contractor didn’t accept in time, so we cancelled and refunded you in full.", actions: [view("See other quotes")] },
  };
  return { ...base, ...(map[state] || map.working) };
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const again = (r) => `/contractors/results.html${r.trade ? `?trade=${r.trade}` : "?trade=electrician"}`;
const DROPPED = (r) => ({ pill: { text: "Cancelled", tone: "muted" }, money: "Nothing paid", meta: "Request cancelled today", text: "You cancelled this request before any quotes came in.", actions: [{ text: "Request again", href: again(r), kind: "outline" }] });
const requestCard = (r) => ({
  id: r.id, trade: r.trade, title: esc(r.title), money: "Not paid yet", stage: 0, faces: r.faces,
  meta: `${r.trade ? TRADES[r.trade].label : "Contractors"} · Requested today · ${esc(r.area)}`,
  text: `Sent to ${r.to}. Most reply within 24 hours. We’ll text you when a quote comes in.`,
  actions: [{ text: "Cancel request", act: "cancel-request", kind: "danger" }],
  ...(r.cancelled ? DROPPED(r) : {}),
});

const bar = (j) =>
  `<ol class="mj-bar" aria-label="Progress: ${STEPS[j.stage]}${j.alert ? ", under review" : ""}">${STEPS.map((s, i) => {
    const mode = i < j.stage ? "done" : i === j.stage ? (j.alert ? "alert" : "now") : "todo";
    return `<li data-mode="${mode}"${mode === "now" || mode === "alert" ? ' aria-current="step"' : ""}>${s}</li>`;
  }).join("")}</ol>`;

const btn = (a) =>
  a.href
    ? `<a href="${a.href}" class="mj-btn mj-btn--${a.kind}">${a.text}</a>`
    : `<button type="button" class="mj-btn mj-btn--${a.kind}" data-act="${a.act}">${a.text}</button>`;

const cardHTML = (j, tab) => `
  <li class="mj-card" data-id="${j.id}">
    <div class="mj-card__top">
      <div class="mj-card__copy">
        <div class="mj-card__title-row"><h2 class="mj-card__title">${j.title}</h2>${j.pill ? `<span class="mj-pill mj-pill--${j.pill.tone}">${j.pill.text}</span>` : ""}</div>
        <p class="mj-card__meta">${j.meta}</p>
      </div>
      <p class="mj-card__money">${j.money}</p>
    </div>
    ${tab === "ongoing" ? bar(j) : ""}
    <div class="mj-card__next">
      <div class="mj-card__who"><span class="mj-faces">${j.faces.map((f) => `<img src="${f}" alt="" width="44" height="44" />`).join("")}</span><p class="mj-card__text">${j.text}</p></div>
      <div class="mj-card__actions">${j.actions.map(btn).join("")}</div>
    </div>
  </li>`;

/** Ongoing and past jobs as this session has them (the header count uses it too). */
export function jobLists() {
  const live = liveJob();
  const lists = { ongoing: ongoingJobs(), past: [...PAST] };
  Object.entries(savedOther()).forEach(([id, st]) => {
    const i = lists.ongoing.findIndex((j) => j.id === id);
    if (i < 0 || !AFTER[st]) return;
    const job = { ...lists.ongoing[i], ...AFTER[st](lists.ongoing[i]) };
    if (st === "problem") lists.ongoing[i] = job;
    else { lists.ongoing.splice(i, 1); lists.past.unshift(job); }
  });
  /* ongoing: after the jobs still waiting for something, as designed */
  if (live.tab === "past") lists.past.unshift(live);
  else lists.ongoing.splice(lists.ongoing.findIndex((j) => j.id === "generator") + 1 || lists.ongoing.length, 0, live);
  const sent = sentRequests();
  lists.ongoing.unshift(...sent.filter((r) => !r.cancelled).map(requestCard));
  lists.past.unshift(...sent.filter((r) => r.cancelled).map(requestCard));
  return lists;
}

export function initJobs() {
  const lists = jobLists();
  const els = { ongoing: document.querySelector('[data-list="ongoing"]'), past: document.querySelector('[data-list="past"]') };
  const toast = document.querySelector(".jb-toast");

  function paintCounts() {
    document.querySelectorAll(".m-account__count").forEach((el) => (el.textContent = lists.ongoing.length));
    document.querySelector('[data-count="ongoing"]').textContent = lists.ongoing.length;
    document.querySelector('[data-count="past"]').textContent = lists.past.length;
  }
  const EMPTY = { ongoing: "No jobs on the go. Request quotes to get something started.", past: "Finished and cancelled jobs will show up here." };
  function paint(tab) {
    els[tab].innerHTML = lists[tab].length ? lists[tab].map((j) => cardHTML(j, tab)).join("") : `<li class="mj-empty">${EMPTY[tab]}</li>`;
  }
  paint("ongoing");
  paint("past");
  paintCounts();

  function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(say.t);
    say.t = setTimeout(() => (toast.hidden = true), 3600);
  }

  // move a job from Ongoing to the top of Past, with a fold-out / drop-in
  function retire(id, patch, message) {
    const i = lists.ongoing.findIndex((j) => j.id === id);
    if (i < 0) return;
    const job = { ...lists.ongoing[i], ...patch };
    lists.ongoing.splice(i, 1);
    lists.past.unshift(job);
    const li = els.ongoing.querySelector(`[data-id="${id}"]`);
    const finish = () => {
      li.remove();
      paintCounts();
      els.past.querySelector(".mj-empty")?.remove();
      els.past.insertAdjacentHTML("afterbegin", cardHTML(job, "past"));
      if (!lists.ongoing.length) paint("ongoing");
      say(message);
    };
    if (reduce) return finish();
    // the bar fills to Done first, then the card folds out of the list
    li.querySelectorAll(".mj-bar li").forEach((st) => (st.dataset.mode = "done"));
    gsap.timeline()
      .to(li, { autoAlpha: 0, x: 24, duration: 0.35, ease: "power2.in" }, 0.55)
      .to(li, { height: 0, paddingTop: 0, paddingBottom: 0, marginTop: -12, duration: 0.35, ease: "power2.inOut", onComplete: finish });
  }

  document.querySelector(".mj").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    if (b.dataset.act === "confirm-done") {
      const all = savedOther();
      all.ac = "done-review";
      try { sessionStorage.setItem("hilora:other-jobs", JSON.stringify(all)); } catch {}
      retire("ac", AFTER["done-review"](lists.ongoing.find((j) => j.id === "ac")), "Thanks. CoolBreeze has been paid.");
    }
    if (b.dataset.act === "cancel-request") {
      const id = b.closest(".mj-card").dataset.id;
      const r = sentRequests().find((x) => x.id === id);
      if (r) saveRequests(sentRequests().map((x) => (x.id === id ? { ...x, cancelled: true } : x)));
      const who = r ? (r.trade ? TRADES[r.trade].plural : "contractors") : "painters";
      const one = r?.faces.length === 1;
      retire(id, DROPPED(r || { trade: "painter" }), `Request cancelled. ${one ? "They’ve" : `The ${who} have`} been told.`);
    }
  });

  // tabs
  const tabs = [...document.querySelectorAll(".mj-tab")];
  function select(tab, focus = false) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (!reduce) gsap.from(panel.querySelectorAll(".mj-card"), { opacity: 0, y: 12, duration: 0.4, stagger: 0.05, ease: "power2.out", clearProps: "all" });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t));
    t.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  if (new URLSearchParams(location.search).get("tab") === "past") select(tabs[1]);
}
