/**
 * MESSAGES (J12-07, J12-07b)
 *
 * Two columns: conversations on the left (searchable), the open conversation
 * on the right. `?thread=<id>` opens one (the booking page and quotes link here).
 *
 *   - Contractors you haven't booked show as "Licensed electrician, <area>":
 *     the business name only appears once a booking is confirmed (same rule as
 *     the booking page). Their header links to the quote; booked ones to the
 *     booking.
 *   - Sending: your message appears straight away; on the booked thread the
 *     contractor "types" and replies a moment later (prototype).
 *   - Contact details are blocked: a message containing a phone number, email
 *     address or link isn't sent. An error explains why, the box turns red, and
 *     it clears as soon as the details are taken out (J12-07b).
 *   - "Report" opens the report-the-contractor dialog (report.js).
 *   - Attach: a photo is sent as an image bubble.
 *
 * Motion: new bubbles rise in; the typing dots pulse (CSS). Reduced motion: none.
 */
import { gsap } from "gsap";
import { QUOTES, naira } from "./data.js";
import { initReport } from "./report.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const THREADS = (() => {
  const c = QUOTES.chinedu;
  const e = QUOTES.emmanuel;
  const t = QUOTES.tunde;
  return [
    {
      id: "chinedu", booked: true, name: c.business, person: c.name.split(" ")[0], photo: c.photo, unread: 2, time: "4:40pm",
      meta: "Full rewire of a 3-bedroom flat · Work in progress", view: { text: "View booking", href: "/contractors/booking.html" },
      log: [
        { day: "Tue 17 Nov · Booking confirmed" },
        { from: "them", text: "Hi Funke, thanks for booking. We’ll start on Thursday at 8am. Let me know if anything changes.", time: "Tue 11:02am" },
        { from: "me", text: "Great, thank you. See you on Thursday.", time: "Tue 11:15am" },
        { day: "Today" },
        { from: "them", text: "First fix done in all three bedrooms. Board is mounted. Sockets tomorrow.", time: "4:40pm", photos: 2 },
      ],
      reply: "Noted, thanks Funke. I’ll send an update tomorrow.",
    },
    {
      id: "emmanuel", booked: false, name: `Licensed electrician, ${e.area}`, photo: e.photo, time: "10:31am",
      meta: `Full rewire of a 3-bedroom flat · Quote ${naira(e.price)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?quotes=3" },
      log: [
        { day: "Tue 17 November" },
        { from: "them", text: "Hi Funke, I’ve sent a quote for the rewire. Happy to answer any questions before you book.", time: "Tue 10:05am" },
        { from: "me", text: "Thanks. Does the price include the new distribution board?", time: "Tue 10:20am" },
        { from: "them", text: "Yes, the 12-way board and all the cable are included. You only supply the fittings.", time: "Tue 10:31am" },
      ],
    },
    {
      id: "tunde", booked: false, name: `Licensed electrician, ${t.area}`, photo: t.photo, time: "Tue",
      meta: `Full rewire of a 3-bedroom flat · Quote ${naira(t.price)}, not booked yet`, view: { text: "View quote", href: "/contractors/quotes.html?quotes=3" },
      log: [
        { day: "Mon 16 November" },
        { from: "them", text: "My quote includes testing and a certificate for your landlord.", time: "Mon 3:12pm" },
        { from: "me", text: "Thank you. I’ve gone with another quote this time.", time: "Tue 9:40am" },
        { from: "them", text: "No problem, maybe next time.", time: "Tue 9:52am" },
      ],
    },
    {
      id: "support", booked: true, support: true, name: "Hilora support", photo: "", time: "Tue",
      meta: "We usually reply within an hour, 8am to 8pm", view: null,
      log: [
        { day: "Tue 17 Nov" },
        { from: "them", text: "Your booking is confirmed. Your ₦185,000 is held safely until you confirm the job is done.", time: "Tue 11:00am" },
      ],
    },
  ];
})();

// what counts as contact details
const CONTACT = [
  { kind: "a phone number", re: /(?:\+?234|0)[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{4}|\b\d[\d\s-]{8,}\d\b/ },
  { kind: "an email address", re: /[^\s@]+@[^\s@]+\.[a-z]{2,}/i },
  { kind: "a link", re: /\bhttps?:\/\/\S+|\bwww\.\S+|\b[a-z0-9-]+\.(?:com|ng|net|org|io|co)\b/i },
];
const findContact = (text) => CONTACT.find((c) => c.re.test(text));

const last = (t) => [...t.log].reverse().find((m) => m.text);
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
  let current = THREADS.find((t) => t.id === params.get("thread")) || THREADS[0];

  function paintList(filter = "") {
    const q = filter.trim().toLowerCase();
    const shown = THREADS.filter((t) => !q || `${t.name} ${t.log.map((m) => m.text || "").join(" ")}`.toLowerCase().includes(q));
    list.innerHTML = shown
      .map(
        (t) => `<li><button type="button" class="ms-thread${t === current ? " is-on" : ""}" data-id="${t.id}" aria-current="${t === current}">
          ${avatar(t)}
          <span class="ms-thread__copy"><span class="ms-thread__top"><span class="ms-thread__name">${t.name}</span><span class="ms-thread__time">${t.time}</span></span>
          <span class="ms-thread__last">${last(t)?.from === "me" ? "You: " : ""}${last(t)?.text || ""}</span></span>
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
          ${m.text ? `<p class="ms-bubble">${m.text}</p>` : ""}
          ${m.photos ? `<div class="ms-photos">${Array.from({ length: m.photos }, () => `<span class="ms-photo"><i class="jb-ico jb-ico--img" aria-hidden="true"></i></span>`).join("")}</div>` : ""}
          ${m.image ? `<img class="ms-image" src="${m.image}" alt="Photo you sent" />` : ""}
          <p class="ms-when">${m.from === "them" ? `${t.support ? "Hilora" : t.booked ? t.person : "Contractor"} · ` : ""}${m.time}</p>
        </li>`;

  function open(t) {
    current = t;
    t.unread = 0;
    const head = document.querySelector(".ms-head");
    const img = head.querySelector(".ms-head__photo");
    img.hidden = !!t.support;
    if (!t.support) img.src = t.photo;
    head.querySelector(".ms-head__name").textContent = t.name;
    head.querySelector(".ms-head__meta").textContent = t.meta;
    const view = head.querySelector(".ms-head__view");
    view.hidden = !t.view;
    if (t.view) Object.assign(view, { textContent: t.view.text, href: t.view.href });
    head.querySelector(".ms-head__report").hidden = !!t.support;
    log.innerHTML = t.log.map((m) => bubble(m, t)).join("");
    log.scrollTop = log.scrollHeight;
    clearBlocked();
    paintList(document.querySelector(".ms-search input").value);
    history.replaceState(null, "", `?thread=${t.id}`);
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

  function clearBlocked() {
    blocked.hidden = true;
    form.classList.remove("is-blocked");
    box.removeAttribute("aria-invalid");
  }
  function showBlocked(kind) {
    blocked.querySelector(".ms-blocked__title").textContent = `Message not sent: it includes ${kind}`;
    blocked.hidden = false;
    form.classList.add("is-blocked");
    box.setAttribute("aria-invalid", "true");
    if (!reduce) gsap.from(blocked, { y: 8, opacity: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }

  box.addEventListener("input", () => {
    send.disabled = !box.value.trim();
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, 140)}px`;
    if (!blocked.hidden && !findContact(box.value)) clearBlocked(); // clears once the details are gone
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = box.value.trim();
    if (!text) return;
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
      typing.innerHTML = `<p class="ms-bubble" aria-label="${t.person} is typing"><span></span><span></span><span></span></p>`;
      setTimeout(() => current === t && log.appendChild(typing), 600);
      setTimeout(() => {
        typing.remove();
        if (current === t) append({ from: "them", text: reply, time: now() });
        else t.log.push({ from: "them", text: reply, time: now() });
      }, 2400);
    }
  });

  // attach a photo
  form.querySelector('input[type="file"]').addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) append({ from: "me", image: URL.createObjectURL(file), time: now() });
    e.target.value = "";
  });

  list.addEventListener("click", (e) => {
    const b = e.target.closest(".ms-thread");
    if (b) open(THREADS.find((t) => t.id === b.dataset.id));
  });
  document.querySelector(".ms-search input").addEventListener("input", (e) => paintList(e.target.value));

  const report = initReport({ context: "profile", data: { short: "the contractor" } });
  document.querySelector(".ms-head__report").addEventListener("click", () => report.openContractor());

  open(current);
}
