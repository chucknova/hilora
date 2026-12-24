/**
 * MESSAGES (J12-07, J12-07b)
 *
 * Two columns: conversations on the left (searchable), the open conversation
 * on the right. `?thread=<contractor>&job=<id>` opens one; bookings and quotes
 * link here. There is one conversation per job, so messaging a contractor from a
 * booking always opens the talk about that booking. The nine below are written by
 * hand; the other jobs' are worked out from the job (jobThread).
 *
 *   - Contractors show by their own name; the business name replaces it once
 *     they accept a booking (same rule as the booking page). Their header links
 *     to the quote; booked ones to the booking.
 *   - A quote paid for in this visit turns its conversation into "Waiting for
 *     <name> to accept" (sync()).
 *   - Sending: your message appears straight away; on the booked thread the
 *     contractor "types" and replies a moment later (prototype).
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
        { from: "them", text: "We’ve received your report about TileWorks Lagos (Retile bathroom floor). Your ₦120,000 stays held while we look at both sides. We’ll reply within 2 working days.", time: "Wed 7:02pm" },
      ],
    },
    {
      id: "emmanuel", job: "rewire", booked: false, name: e.name, photo: e.photo, time: "Tue",
      meta: `Full rewire of a 3-bedroom flat · Quote ${naira(e.price)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?quotes=3" },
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
  const thread = (id) => THREADS.find((t) => t.id === id);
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
    } else if (!t && !["cancelled", "not-confirmed"].includes(j.state)) THREADS.push(jobThread(j, plain(j.title), href));
  });
})();

/* a conversation for a booking that has none written for it */
function jobThread(j, title, href) {
  const p = byId(j.who);
  const booked = j.state !== "waiting";
  const when = (j.paid || "Today").split(",")[0];
  const time = when === "Today" ? "2:05pm" : when.split(" ")[0];
  const log = [
    { day: booked ? `${when} · Booking accepted` : `Paid, waiting for ${p.first} to accept` },
    { from: "me", text: j.ask.replace(/</g, "&lt;"), time: when === "Today" ? time : `${time} 10:05am` },
  ];
  if (booked) log.push({ from: "them", text: `Thanks for booking, Funke. ${j.state === "booked" ? `See you ${j.date.replace(", ", " at ")}.` : "I have everything I need."}`, time: `${time} 10:40am` });
  if (/^done|resolved/.test(j.state)) log.push({ day: j.date }, { from: "them", text: "The job is finished. Thank you for having me, and message me here if anything comes up.", time: "4:30pm" });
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

const last = (t) => [...t.log].reverse().find((m) => m.text);
/* before a booking: "Emmanuel I., Ebute Metta" */
const label = (t) => (t.support || t.booked ? t.name : `${shortName(t.name)}, ${byId(t.id).area}`);
/* two conversations with the same person: say which job each is about */
const several = (t) => THREADS.filter((x) => x.id === t.id).length > 1;
const keyOf = (t) => `${t.id}:${t.job || ""}`;
const avatar = (t) => (t.support ? `<span class="ms-avatar ms-avatar--h" aria-hidden="true">H</span>` : `<img class="ms-avatar" src="${t.photo}" alt="" />`);

export function initMessages() {
  const list = document.querySelector(".ms-threads");
  const empty = document.querySelector(".ms-threads__empty");
  const log = document.querySelector(".ms-log");
  const form = document.querySelector(".ms-compose");
  const box = form.querySelector("textarea");
  const send = form.querySelector(".ms-send");
  const blocked = document.querySelector(".ms-blocked");
  blocked.querySelector(".ms-blocked__title").id = "ms-blocked-title";
  const params = new URLSearchParams(location.search);
  const asked = THREADS.filter((t) => t.id === params.get("thread"));
  let current = asked.find((t) => t.job === params.get("job")) || asked[0] || THREADS[0];

  function paintList(filter = "") {
    const q = filter.trim().toLowerCase();
    const shown = THREADS.filter((t) => !q || `${t.name} ${t.meta} ${t.log.map((m) => m.text || "").join(" ")}`.toLowerCase().includes(q));
    list.innerHTML = shown
      .map(
        (t) => `<li><button type="button" class="ms-thread${t === current ? " is-on" : ""}${t.unread ? " is-unread" : ""}" data-id="${keyOf(t)}" aria-current="${t === current}">
          ${avatar(t)}
          <span class="ms-thread__copy"><span class="ms-thread__top"><span class="ms-thread__name">${label(t)}</span><span class="ms-thread__time">${t.time}</span></span>
          ${several(t) ? `<span class="ms-thread__job">${t.meta.split(" · ")[0].replace(/</g, "&lt;")}</span>` : ""}
          <span class="ms-thread__last">${last(t)?.from === "me" ? "You: " : ""}${last(t)?.text || (last(t)?.photos ? "Sent photos" : "")}</span></span>
          ${t.unread ? `<span class="ms-thread__unread" aria-label="${t.unread} unread">${t.unread}</span>` : ""}
        </button></li>`
      )
      .join("");
    empty.hidden = shown.length > 0;
  }

  const bubble = (m, t) =>
    m.day
      ? `<li class="ms-day"><span>${m.day}</span></li>`
      : `<li class="ms-msg ms-msg--${m.from}">
          ${m.text && !m.photos ? `<p class="ms-bubble">${m.text}</p>` : ""}
          ${m.photos ? `<div class="ms-bubble ms-bubble--photos">${m.text ? `<p>${m.text}</p>` : ""}${photoRow(m.photos, { title: m.from === "me" ? "Photos you sent" : `Photos from ${t.person || t.name.split(" ")[0]}`, small: true })}</div>` : ""}
          <p class="ms-when">${m.from === "them" ? `${t.support ? "Hilora" : t.person || t.name.split(" ")[0]} · ` : ""}${m.time}</p>
        </li>`;

  function open(t) {
    current = t;
    t.unread = 0;
    const head = document.querySelector(".ms-head");
    const img = head.querySelector(".ms-head__photo");
    img.hidden = !!t.support;
    if (!t.support) img.src = t.photo;
    head.querySelector(".ms-head__name").textContent = label(t);
    head.querySelector(".ms-head__meta").textContent = t.meta;
    const view = head.querySelector(".ms-head__view");
    view.hidden = !t.view;
    if (t.view) Object.assign(view, { textContent: t.view.text, href: t.view.href });
    head.querySelector(".ms-head__report").hidden = !!t.support;
    log.innerHTML = t.log.map((m) => bubble(m, t)).join("");
    log.scrollTop = log.scrollHeight;
    clearBlocked();
    paintList(document.querySelector(".ms-search input").value);
    history.replaceState(null, "", `?thread=${t.id}${t.job ? `&job=${t.job}` : ""}`);
    report.bind({ short: t.person || t.name.split(" ")[0] });
  }

  function append(m) {
    current.log.push(m);
    log.insertAdjacentHTML("beforeend", bubble(m, current));
    const el = log.lastElementChild;
    if (!reduce) gsap.from(el, { y: 12, opacity: 0, duration: 0.35, ease: "power3.out", clearProps: "all" });
    log.scrollTo({ top: log.scrollHeight, behavior: reduce ? "auto" : "smooth" });
    paintList(document.querySelector(".ms-search input").value);
  }

  // "5:09pm" — strip every kind of space the browser puts before am/pm
  const now = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();

  /* the details that stop a message are marked in place: a copy of the text sits
     over the box, since a textarea can't style part of its own */
  const mark = form.querySelector(".ms-input__mark");
  const plain = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  function paintMark() {
    const hit = findContact(box.value);
    const at = hit ? box.value.match(hit.re) : null;
    mark.innerHTML = at ? `${plain(box.value.slice(0, at.index))}<mark>${plain(at[0])}</mark>${plain(box.value.slice(at.index + at[0].length))}` : "";
    mark.scrollTop = box.scrollTop;
  }
  box.addEventListener("scroll", () => (mark.scrollTop = box.scrollTop));

  function clearBlocked() {
    blocked.hidden = true;
    form.classList.remove("is-blocked");
    box.removeAttribute("aria-invalid");
    send.disabled = false;
    mark.innerHTML = "";
  }
  function showBlocked(kind) {
    blocked.querySelector(".ms-blocked__title").textContent = `Message not sent: it includes ${kind}`;
    blocked.hidden = false;
    form.classList.add("is-blocked");
    box.setAttribute("aria-invalid", "true");
    send.disabled = true;
    paintMark();
    log.scrollTop = log.scrollHeight;
    box.focus();
    if (!reduce) gsap.from(blocked, { y: 8, opacity: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }

  const fit = () => {
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight + 2, 140)}px`;
  };
  box.addEventListener("input", () => {
    fit();
    if (blocked.hidden) return;
    const hit = findContact(box.value);
    if (!hit) return clearBlocked(); // clears once the details are gone
    blocked.querySelector(".ms-blocked__title").textContent = `Message not sent: it includes ${hit.kind}`;
    paintMark();
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!send.disabled) form.requestSubmit();
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = box.value.trim();
    if (!text) return box.focus();
    const hit = findContact(text);
    if (hit) return showBlocked(hit.kind);
    append({ from: "me", text: text.replace(/</g, "&lt;"), time: now() });
    box.value = "";
    box.dispatchEvent(new Event("input"));
    if (current.reply) {
      const t = current;
      const reply = t.reply;
      t.reply = null; // one canned reply per visit
      const typing = document.createElement("li");
      typing.className = "ms-msg ms-msg--them ms-typing";
      typing.innerHTML = `<p class="ms-bubble" aria-label="${t.person || t.name.split(" ")[0]} is typing"><span></span><span></span><span></span></p>`;
      setTimeout(() => current === t && log.appendChild(typing), 600);
      setTimeout(() => {
        typing.remove();
        if (current === t) append({ from: "them", text: reply, time: now() });
        else t.log.push({ from: "them", text: reply, time: now() });
      }, 2400);
    }
  });

  // attach photos, up to 20 at once
  form.querySelector('input[type="file"]').addEventListener("change", (e) => {
    const photos = [...e.target.files].slice(0, MAX_PHOTOS).map((f) => ({ src: URL.createObjectURL(f), alt: f.name.replace(/[<>&"]/g, "") }));
    if (photos.length) append({ from: "me", photos, time: now() });
    e.target.value = "";
  });

  list.addEventListener("click", (e) => {
    const b = e.target.closest(".ms-thread");
    if (b) open(THREADS.find((t) => keyOf(t) === b.dataset.id));
  });
  document.querySelector(".ms-search input").addEventListener("input", (e) => paintList(e.target.value));

  const report = initReport({ context: "profile", data: { short: "the contractor" } });
  document.querySelector(".ms-head__report").addEventListener("click", () => report.openContractor());

  open(current);

  /* prototype-only: the two designed screens and a chat before booking */
  const views = { booked: "?thread=chinedu&job=rewire", quote: "?thread=emmanuel&job=rewire", blocked: "?thread=emmanuel&job=rewire&blocked" };
  previewPicker([["Messages", [["booked", "Booked, work in progress"], ["quote", "Quote sent, not booked yet"], ["blocked", "Contact details blocked"]]]],
    params.has("blocked") ? "blocked" : current.booked ? "booked" : "quote", (v) => (location.href = views[v]));
  if (params.has("blocked")) {
    box.value = "Can you call me on 0803 441 2290 to discuss?";
    fit();
    showBlocked("a phone number");
  }
}
