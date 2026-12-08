/**
 * MESSAGES — Figma J13-19.
 *
 * Funke's thread is the one the design shows. Tobi's and Hilora support's
 * threads have no frame, so they are sample conversations in the same style
 * (the user asked for gaps to be filled on 2026-12-08). Messages you send, and
 * photos you attach, appear in the thread and update the list.
 */
import { gsap } from "gsap";
import { loadBookings } from "./bookings-data.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const CONVOS = {
  funke: { name: "Funke A., Yaba", first: "Funke", initial: "F" },
  tobi: {
    name: "Tobi, Surulere", first: "Tobi", initial: "T",
    sub: "Socket sparking in kitchen · Quote request",
    thread: [
      { sys: "Today" },
      { text: "Hi, I sent you a request about the socket in my kitchen. It sparks every time I plug in the kettle.", meta: "Tobi · 9:44am" },
      { mine: true, text: "Hi Tobi, thanks. Please keep that circuit off at the breaker until I look at it. I’ll send you a quote shortly.", meta: "You · 9:58am" },
      { text: "Okay, it’s off now.", meta: "Tobi · 10:02am" },
      { text: "How soon can you come today?", meta: "Tobi · 10:03am" },
    ],
  },
  support: {
    name: "Hilora support", first: "Hilora support", initial: "H", navy: true,
    sub: "Usually replies within an hour",
    thread: [
      { sys: "Tue 17 November" },
      { text: "Hi Adekunle, Funke A. has booked you for “Full rewire of a 3-bedroom flat” in Yaba, starting Thursday at 8am.", meta: "Hilora support · Tue 10:51am" },
      { text: "Funke has paid Hilora, and we’ll pay you when the job is done.", meta: "Hilora support · Tue 10:51am" },
      { text: "Your booking is confirmed.", meta: "Hilora support · Tue 10:52am" },
    ],
  },
};

export function initMessages() {
  const rows = [...document.querySelectorAll("[data-convo]")];
  const scroll = document.querySelector("[data-scroll]");
  const head = {
    avatar: document.querySelector("[data-thread-avatar]"),
    name: document.querySelector("[data-thread-name]"),
    sub: document.querySelector("[data-thread-sub]"),
    actions: document.querySelector("[data-thread-actions]"),
  };
  const threads = { funke: scroll.querySelector('[data-thread="funke"]') };
  const funkeSub = head.sub.innerHTML; // the design's booking line
  let current = "funke";

  /* the other conversations (sample threads) */
  Object.entries(CONVOS).forEach(([id, c]) => {
    if (threads[id]) return;
    const ol = document.createElement("ol");
    ol.className = "bz-msgs";
    ol.setAttribute("role", "list");
    ol.setAttribute("aria-label", `Conversation with ${c.name}`);
    ol.dataset.thread = id;
    ol.hidden = true;
    c.thread.forEach((m) => {
      if (m.sys) return ol.append(Object.assign(document.createElement("li"), { className: "bz-sys", textContent: m.sys }));
      ol.append(msg(m));
    });
    scroll.append(ol);
    threads[id] = ol;
  });
  /* updates sent from Funke's booking this session also show in her thread,
     as the booking page says they do (the first one is already in the design) */
  const sent = (loadBookings().find((b) => b.id === "funke")?.updates || []).slice(1);
  if (sent.length) {
    const ol = threads.funke;
    const days = ol.querySelectorAll(".bz-sys");
    if (days[days.length - 1]?.textContent !== "Today") ol.append(Object.assign(document.createElement("li"), { className: "bz-sys", textContent: "Today" }));
    sent.forEach((u) => {
      const time = u.when.replace(/^Today, /, "");
      const photos = u.photos ? ` · ${u.photos === 1 ? "1 photo" : `${u.photos} photos`}` : "";
      ol.append(msg({ text: u.text || "Job update", meta: `You · ${time} · Booking update${photos}`, mine: true }));
    });
    const row = rows.find((r) => r.dataset.convo === "funke");
    row.querySelector("[data-last]").textContent = sent.at(-1).text || "Job update";
    row.querySelector("[data-time]").textContent = sent.at(-1).when.replace(/^Today, /, "");
  }
  scroll.scrollTop = scroll.scrollHeight;

  function open(id) {
    rows.find((r) => r.dataset.convo === id).classList.remove("is-unread"); // read once opened, even if it was already open
    if (id === current) return;
    current = id;
    const c = CONVOS[id];
    rows.forEach((r) => (r.dataset.convo === id ? r.setAttribute("aria-current", "true") : r.removeAttribute("aria-current")));
    head.avatar.textContent = c.initial;
    head.avatar.classList.toggle("bz-avatar--navy", !!c.navy);
    head.name.textContent = c.name;
    if (id === "funke") head.sub.innerHTML = funkeSub;
    else head.sub.textContent = c.sub;
    head.actions.hidden = id !== "funke";
    Object.entries(threads).forEach(([k, ol]) => (ol.hidden = k !== id));
    scroll.scrollTop = scroll.scrollHeight;
    if (!reduce()) gsap.fromTo([scroll, head.name.parentNode], { autoAlpha: 0.2, y: 4 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }
  rows.forEach((r) => r.addEventListener("click", () => open(r.dataset.convo)));

  /* search the list by name or last message */
  const search = document.querySelector("[data-search]");
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    rows.forEach((r) => (r.closest("li").hidden = q !== "" && !r.textContent.toLowerCase().includes(q)));
    const none = rows.every((r) => r.closest("li").hidden);
    noMatch.hidden = !none;
    noMatch.textContent = none ? `No conversations match “${search.value.trim()}”.` : "";
  });
  const noMatch = document.querySelector("[data-search-none]");

  /* ---------- composer ---------- */
  const form = document.querySelector("[data-composer]");
  const input = form.querySelector("[data-input]");
  const attach = form.querySelector("[data-attach]");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return nudgeEmpty();
    post({ text });
    input.value = "";
  });
  /* Send with nothing typed: say so, in the field and to screen readers */
  const note = form.querySelector("[data-composer-note]");
  const hint = input.placeholder;
  let hintTimer;
  function nudgeEmpty() {
    input.focus();
    input.placeholder = "Write a message first";
    note.textContent = "Write a message first.";
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { input.placeholder = hint; note.textContent = ""; }, 2500);
    if (!reduce()) gsap.fromTo(input, { x: 0 }, { keyframes: { x: [-4, 4, -2, 2, 0] }, duration: 0.3, ease: "none", clearProps: "transform" });
  }
  input.addEventListener("input", () => { if (input.placeholder !== hint) { clearTimeout(hintTimer); input.placeholder = hint; note.textContent = ""; } });
  input.addEventListener("focus", () => rows.find((r) => r.dataset.convo === current)?.classList.remove("is-unread"));

  attach.addEventListener("change", () => {
    const files = [...attach.files].filter((f) => f.type.startsWith("image/")).slice(0, 6);
    if (files.length) post({ photos: files.map((f) => URL.createObjectURL(f)) });
    attach.value = "";
  });

  function post({ text = "", photos = [] }) {
    const time = clock();
    const ol = threads[current];
    const days = ol.querySelectorAll(".bz-sys");
    if (days[days.length - 1]?.textContent !== "Today") {
      const sys = document.createElement("li");
      sys.className = "bz-sys";
      sys.textContent = "Today";
      ol.append(sys);
    }
    const li = msg({ text, photos, meta: `You · ${time}`, mine: true });
    ol.append(li);
    gsap.to(scroll, { scrollTop: scroll.scrollHeight, duration: reduce() ? 0 : 0.35, ease: "power2.out" });
    if (!reduce()) gsap.from(li, { autoAlpha: 0, y: 12, scale: 0.98, transformOrigin: "100% 100%", duration: 0.35, ease: "power3.out", clearProps: "all" });
    const row = rows.find((r) => r.dataset.convo === current);
    row.classList.remove("is-unread");
    row.querySelector("[data-last]").textContent = text || (photos.length === 1 ? "Photo" : `${photos.length} photos`);
    row.querySelector("[data-time]").textContent = time;
  }
}

function msg({ text, photos = [], meta, mine }) {
  const li = document.createElement("li");
  li.className = "bz-msg" + (mine ? " bz-msg--mine" : "");
  const bubble = document.createElement(photos.length ? "div" : "p");
  bubble.className = "bz-bubble" + (text ? "" : " bz-bubble--photos");
  if (photos.length) {
    if (text) bubble.append(Object.assign(document.createElement("p"), { textContent: text }));
    const ul = document.createElement("ul");
    ul.className = "bz-bubble__photos";
    ul.setAttribute("role", "list");
    photos.forEach((src) => {
      const p = document.createElement("li");
      p.append(Object.assign(document.createElement("img"), { src, alt: "Photo", className: "is-real" }));
      ul.append(p);
    });
    bubble.append(ul);
  } else bubble.textContent = text;
  const m = document.createElement("p");
  m.className = "bz-msg__meta";
  m.textContent = meta;
  li.append(bubble, m);
  return li;
}

/* "4:40pm", as in the design */
function clock(d = new Date()) {
  const h = d.getHours() % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, "0")}${d.getHours() < 12 ? "am" : "pm"}`;
}
