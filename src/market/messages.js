/**
 * MESSAGES (J12-07, J12-07b), in the chat design of the contractor's Requests page
 * (Figma 6760:62714, styles in chat.css).
 *
 * A list with three tabs (Booked, Quotes, Closed) and Hilora support under them;
 * the open conversation beside it, or on its own on phones. There is one
 * conversation per job. `?thread=<contractor>&job=<id>` opens one; bookings and
 * quotes link here, `?tab=quotes` opens a tab. The nine below are written by hand;
 * the other jobs' are worked out from the job (jobThread, quoteThread).
 *
 *   - settle() reads the step each job has reached and gives its conversation a tab,
 *     a status, a facts bar and cards. One main message per card, and only the
 *     newest is navy. The buttons on a card open the booking, where things happen.
 *   - Contractors show by their own name; the business name replaces it once they
 *     accept a booking. Finished and cancelled jobs can't be written to.
 *   - Sending: your message appears straight away; some contractors "type" and
 *     reply a moment later (prototype).
 *   - Contact details are blocked: a message containing a phone number, email
 *     address or link isn't sent. An error explains why, the box turns red, and
 *     it clears as soon as the details are taken out (J12-07b).
 *   - "Report" opens the report-the-contractor dialog (report.js).
 *   - Attach: photos (up to 20 at once) are sent as tiles that open.
 *
 * Motion: new bubbles rise in; the typing dots pulse (CSS). Reduced motion: none.
 */
import { gsap } from "gsap";
import { QUOTES, naira } from "./data.js";
import { byId } from "./contractors.js";
import { photoRow } from "./viewer.js";
import { MAX_PHOTOS } from "./uploads.js";
import { REWIRE, WORK } from "./photos.js";
import { initReport } from "./report.js";
import { otherJobs } from "./job-other.js";
import { quoteOf, quotesIn, requestFor } from "./requests.js";
import { shortName } from "./parts.js";
import { previewPicker } from "./preview.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// sample "today" is Fri 20 Nov (the rewire is on day 2 of 3)
const THREADS = (() => {
  const c = QUOTES.chinedu;
  const e = QUOTES.emmanuel;
  const t = QUOTES.tunde;
  const kemi = byId("kemi");
  const musa = byId("musab");
  const ifeoma = byId("ifeoma");
  const abubakar = byId("abubakar");
  const zainab = byId("zainab");
  return [
    {
      id: "chinedu", job: "rewire", booked: true, name: c.business, person: c.name.split(" ")[0], photo: c.photo, unread: 2, time: "4:40pm",
      meta: "Full rewire of a 3-bedroom flat · Work in progress", view: { text: "View booking", href: "/contractors/booking.html" },
      log: [
        { day: "Tue 17 Nov · Booking accepted" },
        { from: "them", text: "Hi Funke, thanks for booking. We’ll start on Thursday at 8am. Let us know if anything changes.", time: "Tue 11:02am" },
        { from: "me", text: "Great, thank you. See you on Thursday.", time: "Tue 11:15am" },
        { day: "Today" },
        { from: "them", text: "First fix done in all three bedrooms and the kitchen. New board is mounted. Sockets and lights tomorrow.", time: "4:40pm", photos: REWIRE.site },
      ],
      reply: "Noted, thanks Funke. I’ll send an update tomorrow.",
    },
    {
      id: "kemi", job: "ac", booked: true, name: kemi.business, person: kemi.first, photo: kemi.photo, unread: 1, time: "2:15pm",
      meta: "AC servicing, 2 split units · Check the work", view: { text: "View booking", href: "/contractors/booking.html?job=ac" },
      log: [
        { day: "Sat 14 Nov · Booking accepted" },
        { from: "them", text: "Good afternoon Funke. We’ll come on Friday at 11am for the two split units. Please make sure there’s power for testing.", time: "Sat 1:20pm" },
        { from: "me", text: "Okay. The gen will be on if NEPA takes light.", time: "Sat 1:42pm" },
        { day: "Today" },
        { from: "them", text: "Hi Funke, we’re on our way. About 20 minutes.", time: "10:40am" },
        { from: "them", text: "All done. Both units washed, and we topped up the gas on the parlour unit. Please check they’re cooling and confirm on Hilora.", time: "2:15pm", photos: [WORK.ac[4], WORK.ac[0]].map((p, i) => ({ ...p, alt: i ? "Outdoor unit after washing" : "Parlour unit, cleaned and cooling" })) },
      ],
      reply: "Thank you. If the parlour unit isn’t cold within an hour, tell me and we’ll come back.",
    },
    {
      id: "musab", job: "generator", booked: false, name: musa.name, photo: musa.photo, time: "10:12am",
      meta: "Generator servicing, 7.5kVA · Waiting for Musa to accept", view: { text: "View booking", href: "/contractors/booking.html?job=generator" },
      log: [
        { day: "Today · Paid, waiting for Musa to accept" },
        { from: "me", text: "Hi, it’s a 7.5kVA petrol generator. It hasn’t been serviced in about 6 months and it smokes a little at start-up.", time: "10:12am" },
      ],
      reply: "Thanks for the details. Smoke at start-up is usually the air filter or old oil. I’ll accept the booking within the hour.",
    },
    {
      id: "ifeoma", job: "tiles", booked: true, name: ifeoma.business, person: ifeoma.first, photo: ifeoma.photo, time: "Wed",
      meta: "Retile bathroom floor · Under review", view: { text: "View booking", href: "/contractors/booking.html?job=tiles" },
      log: [
        { day: "Mon 16 Nov · Booking accepted" },
        { from: "them", text: "We’ll start on Tuesday morning. Please clear the bathroom the night before.", time: "Mon 9:30am" },
        { day: "Wed 18 Nov" },
        { from: "them", text: "The floor is finished. Please don’t walk on it for 24 hours so the grout can set.", time: "Wed 4:05pm" },
        { from: "me", text: "Some tiles near the shower sound hollow and two are already cracked. I’ve reported it on Hilora with photos.", time: "Wed 6:48pm" },
        { from: "them", text: "Sorry about that. I’ve added my side to the report and I can come back to relay them once Hilora decides.", time: "Wed 7:30pm" },
      ],
    },
    {
      id: "support", booked: true, support: true, name: "Hilora support", photo: "", time: "Wed",
      meta: "We usually reply within an hour, 8am to 8pm", view: null,
      log: [
        { day: "Tue 17 Nov" },
        { from: "them", text: "Chinedu accepted your booking. Your ₦185,000 is held safely until you confirm the job is done.", time: "Tue 11:00am" },
        { day: "Wed 18 Nov" },
        { from: "them", text: "We’ve received your report about TileWorks Lagos (Retile bathroom floor). Your ₦120,000 stays held while we look at both sides. We decide within 5 working days.", time: "Wed 7:02pm" },
      ],
    },
    {
      id: "emmanuel", job: "rewire", booked: false, name: e.name, photo: e.photo, time: "Tue",
      meta: `Full rewire of a 3-bedroom flat · Quote ${naira(e.price)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?quotes=3" },
      reply: "I can start today, and it takes 3 days. Book on Hilora and I’ll accept right away.",
      log: [
        { day: "Tue 17 November" },
        { from: "them", text: "Hi Funke, I’ve sent a quote for the rewire. Happy to answer any questions before you book.", time: "Tue 10:05am" },
        { from: "me", text: "Thanks. Does the price include the new distribution board?", time: "Tue 10:20am" },
        { from: "them", text: "Yes, the 12-way board and all the cable are included. You only supply the fittings.", time: "Tue 10:31am" },
      ],
    },
    {
      id: "tunde", job: "rewire", booked: false, name: t.name, photo: t.photo, time: "Tue",
      meta: `Full rewire of a 3-bedroom flat · Quote ${naira(t.price)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?quotes=3" },
      log: [
        { day: "Mon 16 November" },
        { from: "them", text: "My quote includes testing and a certificate for your landlord.", time: "Mon 3:12pm" },
        { from: "me", text: "Thank you. I’ve gone with another quote this time.", time: "Tue 9:40am" },
        { from: "them", text: "No problem, maybe next time.", time: "Tue 9:52am" },
      ],
    },
    {
      id: "abubakar", job: "sink", booked: false, name: abubakar.name, photo: abubakar.photo, time: "Mon",
      meta: `Fix leaking kitchen sink · Quote ${naira(18000)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?job=sink" },
      log: [
        { day: "Mon 16 November" },
        { from: "them", text: "Hi Funke, from your photo it looks like the joint under the sink, not the tap. I can fix it in about an hour.", time: "Mon 2:10pm" },
        { from: "me", text: "Does the quote cover a new trap if the old one is cracked?", time: "Mon 2:31pm" },
        { from: "them", text: "Yes, a new trap and seals are included. If the pipe in the wall is the problem, I’ll tell you before doing anything extra.", time: "Mon 2:40pm" },
      ],
      reply: "I can come tomorrow at 10am if you book today.",
    },
    {
      id: "zainab", job: "sink", booked: false, name: zainab.name, photo: zainab.photo, time: "Mon",
      meta: `Fix leaking kitchen sink · Quote ${naira(22000)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?job=sink" },
      log: [
        { day: "Mon 16 November" },
        { from: "them", text: "I’ve sent my quote. It includes replacing the waste pipe, which looks old in your photo. I can come on Monday morning.", time: "Mon 5:55pm" },
      ],
    },
  ];
})();

const STEP = {
  waiting: "Waiting for them to accept", booked: "Booked", working: "Work in progress", check: "Check the work", problem: "Under review",
  "done-review": "Done", "done-reviewed": "Done", "done-auto": "Done", resolved: "Partly refunded", cancelled: "Cancelled", "not-confirmed": "Cancelled",
};

/* follow what was booked, paid or cancelled in this visit */
(function sync() {
  const get = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
  const thread = (id) => THREADS.find((t) => t.id === id && (!t.job || t.job === "rewire"));
  const waiting = (t, title, href, first) => {
    if (!t) return;
    Object.assign(t, { booked: false, name: byId(t.id).name, person: first, unread: 0, meta: `${title} · Waiting for ${first} to accept`, view: { text: "View booking", href } });
    t.log.push({ day: `Paid, waiting for ${first} to accept` });
  };
  const who = get("hilora:booking") || "chinedu";
  const state = get("hilora:job-state");
  const rewire = "Full rewire of a 3-bedroom flat";
  const c = thread("chinedu");
  if (who !== "chinedu" || state === "waiting") {
    /* Chinedu hasn't accepted: nothing from the job itself yet */
    Object.assign(c, { booked: false, name: QUOTES.chinedu.name, unread: 0, time: "Tue", reply: null, meta: `${rewire} · Quote ${naira(QUOTES.chinedu.price)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?quotes=3" } });
    c.log = [{ day: "Tue 17 November" }, { from: "them", text: "Hi Funke, my quote is in. We can start Thursday at 8am, and the price includes the new 12-way board.", time: "Tue 9:20am" }];
  }
  if (state === "waiting") waiting(thread(who), rewire, "/contractors/booking.html", byId(who).first);
  else if (who !== "chinedu" && state && !["cancelled", "not-confirmed"].includes(state)) {
    const t = thread(who);
    if (t) Object.assign(t, { booked: true, name: QUOTES[who].business, person: byId(who).first, meta: `${rewire} · Booked`, view: { text: "View booking", href: "/contractors/booking.html" } });
  }
  /* the other jobs: follow the step each has reached, and add the ones with no
     conversation yet (not once a booking was cancelled or never accepted) */
  const { ongoing, past } = otherJobs();
  const plain = (s) => s.replace(/&lt;/g, "<").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  [...ongoing, ...past].forEach((j) => {
    const href = `/contractors/booking.html?job=${j.id}`;
    if (j.request) {
      requestFor(j.id).quotes.slice(0, quotesIn(j.id)).forEach(([p]) => {
        if (!THREADS.find((t) => t.id === p && t.job === j.id)) THREADS.push(quoteThread(j.id, p, plain(j.title)));
      });
      return;
    }
    const t = THREADS.find((x) => x.id === j.who && x.job === j.id);
    if (t && j.base) {
      const first = byId(j.who).first;
      if (j.state === "waiting") waiting(t, plain(j.title), href, first);
      else Object.assign(t, { booked: !["cancelled", "not-confirmed"].includes(j.state), person: first, name: byId(j.who).business, meta: `${plain(j.title)} · ${STEP[j.state]}`, view: { text: "View booking", href } });
      if (!t.booked) t.name = byId(j.who).name;
    } else if (!t) THREADS.push(jobThread(j, plain(j.title), href));
  });
  settle({ rewire: { who, state: state || "working" }, jobs: [...ongoing, ...past], plain });
})();

/* what each conversation says about its job: title, tab, status, facts and cards */
function settle({ rewire, jobs, plain }) {
  const soft = (tone, text) => [text, tone];
  THREADS.forEach((t) => {
    t.title = t.support ? "Help with a job or payment" : t.meta.split(" · ")[0];
    t.log.forEach((m) => { if (m.day) m.day = m.day.replace(/^Paid, waiting.*/, "Today").replace(/ · Paid, waiting.*/, "").replace("November", "Nov"); });
    t.log = t.log.filter((m, i, l) => !m.day || l[i - 1]?.day !== m.day);
    if (t.support) return Object.assign(t, { tab: "support", open: true });
    const p = byId(t.id);
    const first = p.first;
    const j = t.job === "rewire" ? null : jobs.find((x) => x.id === t.job);
    const mine = j ? !j.request && j.who === t.id : rewire.who === t.id;
    const state = !mine ? "quote" : j ? j.state : rewire.state;
    t.person = first;

    /* a quote you haven't taken */
    if (state === "quote") {
      const q = j ? quoteOf(t.job, t.id) : QUOTES[t.id];
      const lost = (j && !j.request) || t.id === "tunde" && rewire.who !== "tunde";
      const over = j?.tab === "past" || (j?.request && requestFor(j.id).status !== "open");
      const card = { card: "quote", light: lost || over, price: q.price, start: q.start, takes: q.takes, href: t.view.href, from: "them" };
      const at = t.log.findIndex((m) => m.day) + 1;
      t.log.splice(at, 0, card);
      if (at && t.log[at - 1].day.includes("Quote sent")) t.log[at - 1].day = "Today";
      return Object.assign(t, lost || over
        ? { tab: "closed", side: lost ? "Not chosen" : "Closed", pill: soft("plain", lost ? "Not chosen" : "Closed"), open: false, foot: lost ? `You booked someone else for this job.` : "This request is closed." }
        : { tab: "quotes", side: t.time, pill: soft("plain", "Not booked yet"), open: true });
    }

    /* a booking */
    const amount = j ? naira(j.amount ?? Number(j.money.split(" ")[0].replace(/\D/g, ""))) : naira(QUOTES[t.id].price);
    const date = j ? j.date : "Thu 19 to Sat 21 Nov, 8am";
    const [when, hour = ""] = date.split(", ").map((x) => x.replace("from ", ""));
    const day = when.match(/(\w{3}) (\d+) (\w{3})$/) || when.match(/(\w{3}) (\d+)()/);
    const href = t.view.href;
    const view = (text = "View booking") => [{ text, href }];
    const said = (title, text, more = {}) => ({ card: "said", from: "hilora", title, text, acts: view(), ...more });
    const paidOn = j ? j.paid.split(",")[0] : "Tue 17 Nov";
    const closed = /^done|resolved|cancelled|not-confirmed/.test(state);
    const held = `${amount} held`;
    const at = {
      waiting: { pill: soft("red", `Waiting for ${first}`), card: { card: "date", from: "hilora", title: `Waiting for ${first} to accept`, cal: day, line: `If they don’t, you get a full refund.`, when, hour, acts: view() } },
      booked: { pill: soft("green", `Booked for ${day ? `${day[1]} ${day[2]} ${day[3]}` : when}`), card: { card: "date", from: "hilora", title: `${first} is coming`, cal: day, line: `${amount} is held until the job is done.`, when, hour, acts: view() } },
      working: { pill: soft("green", j ? "Work in progress" : "Day 2 of 3") },
      "working-empty": { pill: soft("green", j ? "Work in progress" : "Day 1 of 3") },
      check: { pill: soft("red", "Check the work"), soon: true, card: said(`${first} says the job is done`, `Check the work by Sun 22 Nov. After that, we pay ${first}.`, { steps: 2, acts: [{ text: "Report problem", href: `${href}${href.includes("?") ? "&" : "?"}report`, line: true }, { text: "Check the work", href }] }) },
      problem: { pill: soft("plain", "Under review"), card: said("We’re reviewing your report", `${amount} is on hold. We decide within 5 working days.`, { acts: view("View report") }) },
      "done-review": { side: "Done", pill: soft("green", "Done"), card: said(`How did ${first} do?`, `The job is done and ${first} was paid ${amount}.`, { steps: 4, acts: view("Leave a review") }) },
      "done-reviewed": { side: "Done", pill: soft("green", "Done"), card: said("Job done", `${first} was paid ${amount}.`, { steps: 4 }) },
      "done-auto": { side: "Done", pill: soft("green", "Done"), card: said("Job done", `${first} was paid ${amount} automatically after 48 hours.`, { steps: 4, acts: view("Leave a review") }) },
      resolved: { side: "Refunded", pill: soft("plain", "Partly refunded"), card: said(`${j ? j.money.split(" ")[0] : "₦25,000"} is going back to you`, "Refunds usually take 5 to 10 working days.", { acts: view("View decision") }) },
      cancelled: { side: "Cancelled", pill: soft("plain", "Cancelled"), card: said("You cancelled this booking", `${j ? j.money : `${amount} refunded`} to your Visa ending 4417.`, { acts: view("View refund") }) },
      "not-confirmed": { side: "Cancelled", pill: soft("plain", "Cancelled"), card: said(`${first} didn’t accept in time`, "You got a full refund to your Visa ending 4417.") },
    }[state];
    t.view = { text: "View booking", href };
    /* the booking line goes first, under the first day label */
    const start = t.log.findIndex((m) => m.day);
    if (at.card || state.startsWith("working")) t.log.splice(start + 1, 0, { card: "line", from: "me", title: "Your booking", sub: `Paid ${paidOn.replace("Today", "today")}`, amount, href });
    if (at.card) t.log.push(at.card);
    Object.assign(t, {
      tab: closed ? "closed" : "booked", side: at.side || (at.soon ? "Check by Sun" : t.time), soon: at.soon, pill: at.pill, open: !closed,
      foot: /cancelled|not-confirmed/.test(state) ? "This booking was cancelled, so the chat is closed." : "This job is done, so the chat is closed.",
      facts: closed ? null : { money: state === "problem" ? `${amount} on hold` : held, date: `${when}${hour ? `, ${hour}` : ""}`, call: state === "waiting" ? null : first },
    });
  });
}

/* a conversation for a booking that has none written for it */
function jobThread(j, title, href) {
  const p = byId(j.who);
  const booked = !["waiting", "cancelled", "not-confirmed"].includes(j.state);
  const when = (j.paid || "Today").split(",")[0];
  const time = when === "Today" ? "2:05pm" : when.split(" ")[0];
  const log = [
    { day: booked ? `${when} · Booking accepted` : when },
    { from: "me", text: j.ask.replace(/</g, "&lt;"), time: when === "Today" ? time : `${time} 10:05am` },
  ];
  if (booked) log.push({ from: "them", text: `Thanks for booking, Funke. ${j.state === "booked" ? `See you ${j.date.replace(", ", " at ")}.` : "I have everything I need."}`, time: `${time} 10:40am` });
  if (/^done|resolved/.test(j.state)) log.push({ day: j.date }, { from: "them", text: "The job is finished. Thank you for having me.", time: "4:30pm" });
  return { id: p.id, job: j.id, booked, name: booked ? p.business : p.name, person: p.first, photo: p.photo, time: /^done|resolved/.test(j.state) ? j.date.replace(/^\w+ (.* to \w+ )?/, "") : time, meta: `${title} · ${STEP[j.state]}`, view: { text: "View booking", href }, log, reply: `Thanks, Funke. I’ll get back to you shortly.` };
}
/* and for a quote */
function quoteThread(job, id, title) {
  const p = byId(id);
  const q = quoteOf(job, id);
  return {
    id, job, booked: false, name: p.name, person: p.first, photo: p.photo, time: "Today", meta: `${title} · Quote ${naira(q.price)}, not booked yet`,
    view: { text: "View quote", href: `/contractors/quotes.html?job=${job}` },
    log: [{ day: `Today · Quote sent: ${naira(q.price)}` }, { from: "them", text: `Hi Funke, I’ve sent my quote. ${q.note}`, time: "1:15pm" }],
    reply: "Thanks for asking. Yes, that’s included in the price.",
  };
}

// what counts as contact details
const CONTACT = [
  { kind: "a phone number", re: /(?:\+?234|0)[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{4}|\b\d[\d\s-]{8,}\d\b/ },
  { kind: "an email address", re: /[^\s@]+@[^\s@]+\.[a-z]{2,}/i },
  { kind: "a link", re: /\bhttps?:\/\/\S+|\bwww\.\S+|\b[a-z0-9-]+\.(?:com|ng|net|org|io|co)\b/i },
];
const findContact = (text) => CONTACT.find((c) => c.re.test(text));

const last = (t) => [...t.log].reverse().find((m) => m.text && !m.card);
/* before a booking: "Emmanuel I., Ebute Metta" */
const label = (t) => (t.support || t.booked ? t.name : `${shortName(t.name)}, ${byId(t.id).area}`);
const keyOf = (t) => `${t.id}:${t.job || ""}`;
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const face = (t, size = "") => (t.support || !t.photo
  ? `<span class="rq-face${size}${t.support ? " rq-face--navy" : ""}" aria-hidden="true">${t.support ? "H" : esc(t.name.replace(/^Dr /, "").split(" ").map((w) => w[0]).join("").slice(0, 2))}</span>`
  : `<img class="rq-face${size}" src="${t.photo}" alt="" />`);
const TAB_NAMES = { booked: "Booked", quotes: "Quotes", closed: "Closed" };
const EMPTY = {
  booked: ["No bookings yet", "When you book a contractor, your chat with them shows up here."],
  quotes: ["No quotes to talk about", "Ask for a quote and you can message each contractor here before you book."],
  closed: ["Nothing closed yet", "Finished and cancelled jobs show up here."],
};
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>`;
const CHEV = svg("M9.5 6l6 6-6 6");
const icon = (n) => `<img src="/assets/business/${n}.svg" width="18" height="18" alt="" />`;
const LOCK = icon("f2/i-lock");
const phone = () => window.matchMedia("(max-width: 900px)").matches;

export function initMessages() {
  const $ = (s, root = document) => root.querySelector(s);
  const page = $("[data-ms]");
  const list = $("[data-list]");
  const talk = $("[data-talk]");
  const tabs = [...document.querySelectorAll("[data-tab]")];
  const params = new URLSearchParams(location.search);
  const asked = THREADS.filter((t) => t.id === params.get("thread"));
  const start = asked.find((t) => t.job === params.get("job")) || asked[0];
  let tab = start && start.tab in TAB_NAMES ? start.tab : params.get("tab") in TAB_NAMES ? params.get("tab") : "booked";
  let current = null;
  let searching = false;
  const inTab = (k) => THREADS.filter((t) => t.tab === k);

  /* the chat fills what the header leaves */
  const fitPage = () => page.style.setProperty("--ms-top", `${Math.round(page.getBoundingClientRect().top + scrollY)}px`);
  fitPage();
  addEventListener("resize", fitPage);

  /* ---------- the list ---------- */
  function paintList() {
    const q = $("[data-search-input]").value.trim().toLowerCase();
    const shown = searching
      ? (q ? THREADS.filter((t) => !t.support && `${label(t)} ${t.person} ${t.title} ${t.log.map((m) => (m.card ? "" : m.text || "")).join(" ")}`.toLowerCase().includes(q)) : [])
      : inTab(tab);
    list.innerHTML = shown.map((t) => `<li><button type="button" class="rq-row${t.unread ? " is-unread" : ""}" data-id="${keyOf(t)}"${t === current ? ' aria-current="true"' : ""}>
        ${face(t)}
        <span class="rq-row__copy">
          <span class="rq-row__top"><strong>${esc(label(t))}</strong><span class="rq-row__side${t.soon && !searching ? " is-soon" : ""}">${searching ? TAB_NAMES[t.tab] : t.side}</span></span>
          <span class="rq-row__job"><span>${esc(t.title)}</span>${t.unread ? `<i class="rq-dot"></i><span class="sr-only">${t.unread} new</span>` : ""}</span>
        </span></button></li>`).join("");
    const s = THREADS.find((t) => t.support);
    $("[data-support]").innerHTML = `<button type="button" class="rq-row" data-id="${keyOf(s)}"${s === current ? ' aria-current="true"' : ""}>${face(s)}<span class="rq-row__copy"><strong>Hilora support</strong><span class="rq-row__job">${s.title}</span></span></button>`;
    tabs.forEach((b) => {
      const k = b.dataset.tab;
      b.setAttribute("aria-selected", k === tab);
      b.tabIndex = k === tab ? 0 : -1;
      const n = inTab(k).filter((t) => t.unread || t.soon).length;
      const badge = $("[data-count]", b);
      badge.textContent = n;
      badge.hidden = !n;
    });
    $("[data-panel]").setAttribute("aria-labelledby", `tab-${tab}`);
    const found = $("[data-found]");
    found.hidden = !searching;
    found.textContent = !q ? "Search every tab by name, job or message." : shown.length ? `${shown.length} ${shown.length === 1 ? "conversation" : "conversations"}` : `No conversations match “${q}”.`;
  }

  /* ---------- the conversation ---------- */
  const acts = (a = []) => {
    const one = (x) => `<a class="rq-cbtn${x.line ? " rq-cbtn--line" : ""}" href="${x.href}">${x.text}</a>`;
    return a.length > 1 ? `<div class="rq-card__acts">${a.map(one).join("")}</div>` : a.map(one).join("");
  };
  function card(m, t) {
    const line = (title, sub, amount) => `<a class="rq-card rq-card--line" href="${m.href}"><span><strong>${title}</strong><span>${sub}</span></span><b>${amount}</b>${CHEV}</a>`;
    if (m.card === "line") return line(m.title, m.sub, m.amount);
    if (m.card === "quote") {
      const sub = /^First|^It/.test(m.takes) ? `${m.start}, ${m.takes.toLowerCase()}` : `${m.start}, takes ${m.takes.toLowerCase()}`;
      if (m.light) return line(`${t.person}’s quote`, sub, naira(m.price));
      return `<a class="rq-card rq-card--quote" href="${m.href}"><span class="rq-card__main"><span>${t.person}’s quote</span><strong class="rq-big">${naira(m.price)}</strong></span><span class="rq-card__stub">${sub}${CHEV}</span></a>`;
    }
    if (m.card === "date") {
      const long = { Sun: "Sunday", Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday" };
      const cal = m.cal ? `<span class="rq-cal" aria-hidden="true"><i>${m.cal[1]}</i><b>${m.cal[2]}</b><small>${m.cal[3]}</small></span>` : "";
      return `<div class="rq-card rq-card--pad rq-card--said"><h3>${m.title}</h3><div class="rq-when">${cal}<p><strong>${m.cal && !m.when.includes(" to ") ? `${long[m.cal[1]]}${m.hour ? `, ${m.hour}` : ""}` : m.when}</strong></p></div><p>${m.line}</p>${acts(m.acts)}</div>`;
    }
    const steps = m.steps ? `<span class="rq-steps${m.steps === 4 ? " is-over" : ""}" aria-hidden="true"><i></i><i></i><i class="${m.steps === 4 ? "" : "is-now"}"></i><i></i></span>` : "";
    return `<div class="rq-card rq-card--pad rq-card--said"><h3>${m.title}</h3><p>${m.text}</p>${steps}${acts(m.acts)}</div>`;
  }
  function item(m, t) {
    if (m.day) return `<li class="rq-day">${m.day}</li>`;
    const mine = m.from === "me";
    const row = m.photos ? photoRow(m.photos, { title: mine ? "Photos you sent" : `Photos from ${t.person}`, small: true }) : "";
    const body = m.card ? card(m, t) : `<div class="rq-bubble">${m.text ? `<p>${m.text}</p>` : ""}${row}</div>`;
    const who = mine ? "You" : m.from === "hilora" || t.support ? "Hilora" : t.person;
    const side = mine ? "" : m.from === "hilora" ? '<span class="rq-face rq-face--sm rq-face--navy" aria-hidden="true">H</span>' : face(t, " rq-face--sm");
    return `<li class="rq-msg${mine ? " rq-msg--mine" : ""}">${side}<div class="rq-msg__body"><span class="sr-only">${who}:</span>${body}${m.time ? `<p class="rq-time">${m.time}</p>` : ""}</div></li>`;
  }

  function open(t, { focus = false, view = true } = {}) {
    current = t;
    page.classList.toggle("is-open", !!t && view);
    page.classList.toggle("is-empty", !t);
    if (!t) {
      paintList();
      talk.innerHTML = `<div class="rq-none"><span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" /></svg></span><h2>${EMPTY[tab][0]}</h2><p>${EMPTY[tab][1]}</p></div>`;
      return;
    }
    if (view || !phone()) t.unread = 0;
    paintList();
    const f = t.facts;
    talk.innerHTML = `<header class="rq-head">
        <button type="button" class="rq-round rq-back" aria-label="Back to messages" data-back>${svg("M14.5 6l-6 6 6 6")}</button>
        ${face(t, " rq-face--lg")}
        <div class="rq-head__who"><div><h2 tabindex="-1" data-name>${esc(label(t))}</h2>${t.pill ? `<span class="rq-pill rq-pill--${t.pill[1]}">${t.pill[0]}</span>` : ""}</div><p>${esc(t.title)}</p></div>
        ${t.support ? "" : `<div class="rq-head__acts"><button type="button" class="rq-link" data-report>Report</button><a class="rq-btn" href="${t.view.href}">${t.view.text}</a></div>`}
      </header>
      ${f ? `<ul class="rq-facts" role="list" aria-label="Booking details"><li>${icon("f2/i-pay")}${f.money}</li><li>${icon("f2/i-calendar")}${f.date}</li>${f.call ? `<li><a href="tel:+2348030000000">${icon("f3/i-call")}Call ${f.call}</a></li>` : ""}</ul>` : ""}
      <div class="rq-scroll" tabindex="0" role="region" aria-label="Messages with ${esc(label(t))}" data-scroll><ol class="rq-msgs is-low" role="list" aria-live="polite" data-log>
        ${t.open && !t.support ? `<li class="rq-day rq-safe">${LOCK}Keep payments on Hilora. We can’t protect jobs paid outside it.</li>` : ""}
        ${t.log.map((m) => item(m, t)).join("")}</ol></div>
      ${t.open ? `<form class="rq-foot rq-write" novalidate>
        <div class="ms-blocked" role="alert" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M12 7.5v5.5M12 16.2v.3" /></svg>
          <div><p class="ms-blocked__title" id="ms-blocked-title"></p><p class="ms-blocked__text">Phone numbers, emails and links can’t be shared in messages. This keeps your payment protected. Edit your message and send again.</p></div></div>
        <label class="rq-attach"><img src="/assets/business/f2/i-attach.svg" width="20" height="20" alt="" /><span class="sr-only">Add photos</span><input type="file" accept="image/*" multiple class="sr-only" /></label>
        <div class="ms-input"><textarea rows="1" aria-label="Write a message to ${esc(t.support ? "Hilora support" : t.person)}" placeholder="Write a message" aria-describedby="ms-blocked-title"></textarea><div class="ms-input__mark" aria-hidden="true"></div></div>
        <button type="submit" class="rq-send" aria-label="Send"><img src="/assets/business/f2/i-send-round.svg" width="20" height="20" alt="" /></button></form>`
      : `<div class="rq-foot"><p class="rq-note">${LOCK}${t.foot}</p></div>`}`;
    const log = $("[data-scroll]", talk);
    log.scrollTop = log.scrollHeight;
    if (view) history.replaceState(null, "", `?thread=${t.id}${t.job ? `&job=${t.job}` : ""}`);
    if (!t.support) report.bind({ short: t.person });
    if (focus) $("[data-name]", talk).focus({ preventScroll: true });
  }

  function append(m) {
    current.log.push(m);
    const log = $("[data-log]", talk);
    log.insertAdjacentHTML("beforeend", item(m, current));
    if (!reduce) gsap.from(log.lastElementChild, { y: 12, opacity: 0, duration: 0.35, ease: "power3.out", clearProps: "all" });
    toEnd();
    if (!current.soon) current.side = "Just now";
    paintList();
  }
  const toEnd = () => { const s = $("[data-scroll]", talk); s.scrollTo({ top: s.scrollHeight, behavior: reduce ? "auto" : "smooth" }); };

  // "5:09pm" — strip every kind of space the browser puts before am/pm
  const now = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();

  /* ---------- writing ---------- */
  const box = () => $("textarea", talk);
  /* the details that stop a message are marked in place: a copy of the text sits
     over the box, since a textarea can't style part of its own */
  function paintMark() {
    const mark = $(".ms-input__mark", talk);
    const v = box().value;
    const at = findContact(v) && v.match(findContact(v).re);
    mark.innerHTML = at ? `${esc(v.slice(0, at.index))}<mark>${esc(at[0])}</mark>${esc(v.slice(at.index + at[0].length))}` : "";
    mark.scrollTop = box().scrollTop;
  }
  function setBlocked(kind) {
    const note = $(".ms-blocked", talk);
    const was = note.hidden;
    note.hidden = !kind;
    $("form", talk).classList.toggle("is-blocked", !!kind);
    $(".rq-send", talk).disabled = !!kind;
    if (kind) {
      $(".ms-blocked__title", talk).textContent = `Message not sent: it includes ${kind}`;
      box().setAttribute("aria-invalid", "true");
      if (was && !reduce) gsap.from(note, { y: 8, opacity: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
    } else box().removeAttribute("aria-invalid");
    paintMark();
  }
  const fit = () => {
    box().style.height = "auto";
    box().style.height = `${Math.min(box().scrollHeight, 140)}px`;
  };
  talk.addEventListener("scroll", (e) => { if (e.target.matches?.("textarea")) $(".ms-input__mark", talk).scrollTop = e.target.scrollTop; }, true);
  talk.addEventListener("input", (e) => {
    if (!e.target.matches("textarea")) return;
    fit();
    if (!$(".ms-blocked", talk).hidden) setBlocked(findContact(box().value)?.kind); // clears once the details are gone
  });
  talk.addEventListener("keydown", (e) => {
    if (!e.target.matches("textarea") || e.key !== "Enter" || e.shiftKey) return;
    e.preventDefault();
    if (!$(".rq-send", talk).disabled) $("form", talk).requestSubmit();
  });
  talk.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = box().value.trim();
    if (!text) {
      box().placeholder = "Write a message first";
      return box().focus();
    }
    const hit = findContact(text);
    if (hit) {
      setBlocked(hit.kind);
      return box().focus();
    }
    append({ from: "me", text: esc(text), time: now() });
    box().value = "";
    fit();
    if (current.reply) answer(current);
  });
  function answer(t) {
    const reply = t.reply;
    t.reply = null; // one canned reply per visit
    const typing = document.createElement("li");
    typing.className = "rq-msg";
    typing.innerHTML = `${face(t, " rq-face--sm")}<div class="rq-bubble rq-typing" role="img" aria-label="${esc(t.person)} is typing"><span></span><span></span><span></span></div>`;
    setTimeout(() => { if (current === t) { $("[data-log]", talk).append(typing); toEnd(); } }, 600);
    setTimeout(() => {
      typing.remove();
      if (current === t) append({ from: "them", text: reply, time: now() });
      else {
        t.log.push({ from: "them", text: reply, time: now() });
        t.unread = 1;
        paintList();
      }
    }, 2400);
  }
  // attach photos, up to 20 at once
  talk.addEventListener("change", (e) => {
    if (e.target.type !== "file") return;
    const photos = [...e.target.files].filter((f) => f.type.startsWith("image/")).slice(0, MAX_PHOTOS).map((f) => ({ src: URL.createObjectURL(f), alt: f.name.replace(/[<>&"]/g, "") }));
    if (photos.length) append({ from: "me", photos, time: now() });
    e.target.value = "";
  });

  /* ---------- moving about ---------- */
  talk.addEventListener("click", (e) => {
    if (e.target.closest("[data-report]")) report.openContractor();
    if (e.target.closest("[data-back]")) {
      page.classList.remove("is-open");
      document.querySelector(`.rq-list [data-id="${keyOf(current)}"]`)?.focus();
    }
  });
  $(".rq-list").addEventListener("click", (e) => {
    const id = e.target.closest("[data-id]")?.dataset.id;
    if (!id) return;
    open(THREADS.find((t) => keyOf(t) === id), { focus: phone() });
    if (!phone()) document.querySelector(`.rq-list [data-id="${id}"]`)?.focus();
  });
  function setTab(k, focus) {
    tab = k;
    open(inTab(k)[0] || null, { view: false });
    if (focus) tabs.find((b) => b.dataset.tab === k).focus();
    if (!reduce) gsap.fromTo(list.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.025, ease: "power2.out", clearProps: "all" });
  }
  tabs.forEach((b) => b.addEventListener("click", () => setTab(b.dataset.tab)));
  $("[data-tabs]").addEventListener("keydown", (e) => {
    const i = tabs.findIndex((b) => b.dataset.tab === tab);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setTab(tabs[(to + tabs.length) % tabs.length].dataset.tab, true);
  });
  function search(on) {
    searching = on;
    $("[data-search]").hidden = !on;
    $("[data-head]").hidden = $("[data-tabs]").hidden = on;
    $("[data-panel]").setAttribute("role", on ? "region" : "tabpanel");
    const input = $("[data-search-input]");
    if (!on) {
      input.value = "";
      if (current?.tab in TAB_NAMES) tab = current.tab; // stay on the one you found
    }
    paintList();
    (on ? input : $("[data-search-open]")).focus();
  }
  $("[data-search-open]").addEventListener("click", () => search(true));
  $("[data-search-close]").addEventListener("click", () => search(false));
  $("[data-search-input]").addEventListener("input", paintList);
  $("[data-search]").addEventListener("submit", (e) => e.preventDefault());
  $("[data-search]").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); search(false); } });

  const report = initReport({ context: "profile", data: { short: "the contractor" } });
  open(start || inTab(tab)[0] || null, { view: !!start });

  /* prototype-only: the two designed screens and the other kinds of chat */
  const views = { booked: "?thread=chinedu&job=rewire", waiting: "?thread=musab&job=generator", accepted: "?thread=chinedu&job=fans", check: "?thread=kemi&job=ac", problem: "?thread=ifeoma&job=tiles", quote: "?thread=emmanuel&job=rewire", blocked: "?thread=emmanuel&job=rewire&blocked", done: "?thread=abubakar&job=pipe", cancelled: "?thread=ibrahim&job=gate", lost: "?thread=tunde&job=rewire", support: "?thread=support" };
  const at = params.has("blocked") ? "blocked" : Object.keys(views).find((k) => views[k] === `?${params}`) || "booked";
  previewPicker([
    ["Booked", [["booked", "Work in progress"], ["waiting", "Waiting for them to accept"], ["accepted", "Accepted, not started"], ["check", "Check the work"], ["problem", "Problem reported"]]],
    ["Quotes", [["quote", "Quote sent, not booked yet"], ["blocked", "Contact details blocked"]]],
    ["Closed and more", [["done", "Job done"], ["cancelled", "Booking cancelled"], ["lost", "You booked someone else"], ["support", "Hilora support"]]],
  ], at, (v) => (location.href = `/contractors/messages.html${views[v]}`));
  $(".rq-list").append($(".jb-picker"));
  if (params.has("blocked")) {
    box().value = "Can you call me on 0803 441 2290 to discuss?";
    fit();
    setBlocked("a phone number");
  }
}
