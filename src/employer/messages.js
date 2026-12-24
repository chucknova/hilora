/**
 * E5 CONTACT AND INTERVIEW (Figma 851:9327)
 *
 *   E5-01  message someone (inline)   Message on the E2 profile panel, once the company
 *                                     is verified: /employer/profile.html?id=amaka&ask=message
 *   E5-02  request sent               /employer/messages.html?with=amaka
 *   E5-03  request accepted           (Amaka accepts: E9-04)
 *   E5-04  request declined           (Amaka isn't taking new roles: E9-05)
 *   E5-05  propose interview times    "Propose interview" in a thread, or Schedule interview
 *                                     on a shortlist (…&ask=interview)
 *   E5-06  interview times sent
 *   E5-07  interview confirmed        (Amaka picks a time on her side, P7-05)
 *   E5-08  interviews                 /employer/interviews.html (interviews.js)
 *
 * The professional answers on their own side, so "accepted", "declined" and
 * "picked a time" are preview states here (the picker, or ?e5=<frame>).
 *
 * State (see account.js): "threads" (the conversations), "interviews" (times
 * sent and booked). Sending a request uses a contact unlock (billing.js) and
 * moves the person on the chosen shortlist to Contact requested; accepting
 * moves them to In conversation, a booked interview to Interviewing (E4).
 *
 * Dates: "today" is Wed 16 Dec 2026. Figma's E5 frames say "Thu 18 Dec" and
 * "Fri 19 Dec", which are a Friday and a Saturday in 2026, so Amaka's times
 * are Thu 17 Dec (10:00am, 2:00pm) and Fri 18 Dec (11:00am).
 */
import { loadAccount, saveAccount } from "./account.js";
import { personOf, profileOf, roleOf } from "./talent.js";
import { addPicker, esc, toast } from "./shell.js";
import { shortlists } from "./shortlists.js";
import { openOutOfUnlocks, unlocksLeft } from "./billing.js";

export const TODAY = "2026-12-16"; /* Wed 16 Dec 2026 */
const params = new URLSearchParams(location.search);
const showPicker = () => import.meta.env?.DEV || params.has("preview");
const $ = (s, root = document) => root.querySelector(s);

export const E5_FRAMES = [
  ["e5-01", "E5-01 Message Amaka (profile)", "/employer/profile.html?plan=sample&id=amaka&ask=message&company=verified&e5=e5-01"],
  ["e5-02", "E5-02 Messages · request sent", "/employer/messages.html?with=amaka&e5=e5-02"],
  ["e5-03", "E5-03 Messages · accepted", "/employer/messages.html?with=amaka&e5=e5-03"],
  ["e5-04", "E5-04 Messages · declined", "/employer/messages.html?with=amaka&e5=e5-04"],
  ["e5-05", "E5-05 Propose interview times", "/employer/messages.html?with=amaka&ask=interview&e5=e5-03"],
  ["e5-06", "E5-06 Messages · times sent", "/employer/messages.html?with=amaka&e5=e5-06"],
  ["e5-07", "E5-07 Messages · interview confirmed", "/employer/messages.html?with=amaka&e5=e5-07"],
  ["e5-08", "E5-08 Interviews", "/employer/interviews.html?e5=e5-02"],
];

/* ---------- dates ---------- */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dateOf = (iso) => new Date(`${iso}T12:00:00`);
/* "Thu 17 Dec" (weekday) or "17 Dec" */
export function day(iso, weekday = true) {
  const d = dateOf(iso);
  return `${weekday ? `${DAYS[d.getDay()]} ` : ""}${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== 2026 ? ` ${d.getFullYear()}` : ""}`;
}
/* "10:00am"; "10:00" for the start of a range in the same half of the day */
export function clock(hhmm, suffix = true) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}${suffix ? (h < 12 ? "am" : "pm") : ""}`;
}
const addMins = (hhmm, mins) => {
  const [h, m] = hhmm.split(":").map(Number);
  const t = h * 60 + m + Number(mins);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};
/* "10:00 to 10:45am", "11:30am to 12:15pm" */
export function range(start, mins) {
  const end = addMins(start, mins);
  const same = Number(start.slice(0, 2)) < 12 === Number(end.slice(0, 2)) < 12;
  return `${clock(start, !same)} to ${clock(end)}`;
}
/* "Thu 17 Dec, 10:00am" */
export const when = (iso, hhmm) => `${day(iso)}${hhmm ? `, ${clock(hhmm)}` : ""}`;
/* a message's time: "You · 10 Dec, 6:40pm", or "Today, 9:05am" */
const stamp = (at) => {
  const [d, t] = at.split("T");
  return `${d === TODAY ? "Today" : day(d, false)}${t ? `, ${clock(t)}` : ""}`;
};
const now = () => {
  const n = new Date();
  return `${TODAY}T${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
};
export const FORMATS = { video: "Video call", phone: "Phone call", person: "In person" };

/* ======================================================================
   SAMPLE DATA: Okafor Logistics' conversations and interviews
   Order is the list's order (Figma's: Segun, Tunde, Bola; Amaka goes on top
   when Folake messages her; Hauwa is added so her "Open thread" works).
   ====================================================================== */
const msg = (me, text, at) => ({ t: "msg", me, text, at });
export const SAMPLE_THREADS = [
  { id: "segun", list: "finance-director", state: "accepted", items: [
    msg(true, "Hello Segun, we’re hiring a Finance Director at Okafor Logistics. Your group reporting across five subsidiaries stands out. Would you be open to a conversation?", "2026-12-07T10:15"),
    { t: "accepted", at: "2026-12-08T09:02" },
    msg(false, "Thank you, Folake. Happy to talk. I’m free most mornings this week.", "2026-12-08T09:05"),
    { t: "booked", at: "2026-12-16T08:05", date: "2026-12-17", start: "11:00", length: 45, format: "video" },
    msg(false, "Thursday works for me", "2026-12-16T08:07"),
  ] },
  { id: "tunde-o", list: "finance-director", state: "requested", items: [
    msg(true, "Hello Tunde, we’re hiring a Finance Director at Okafor Logistics. Your years as CFO of a retail group stand out. Would you be open to a conversation?", "2026-12-09T11:20"),
  ] },
  { id: "bola", list: "finance-director", state: "accepted", items: [
    msg(true, "Hello Bola, we’re hiring a Finance Director at Okafor Logistics. Your work running the close for two mills stands out. Would you be open to a conversation?", "2026-12-03T10:00"),
    { t: "accepted", at: "2026-12-04T08:40" },
    msg(false, "Thanks, Folake. I’d be glad to hear more about the role.", "2026-12-04T08:42"),
    { t: "booked", at: "2026-12-08T13:10", date: "2026-12-18", start: "10:00", length: 45, format: "video" },
  ] },
  { id: "hauwa-m", list: "finance-director", state: "accepted", items: [
    msg(true, "Hello Hauwa, we’re hiring a Finance Director at Okafor Logistics. Your logistics and tax background stands out. Would you be open to a conversation?", "2026-12-09T15:00"),
    { t: "accepted", at: "2026-12-10T11:30" },
    msg(false, "Yes, I’m interested. Mornings suit me best.", "2026-12-10T11:34"),
    { t: "times", at: "2026-12-11T12:30", slots: [["2026-12-21", "10:00"], ["2026-12-21", "14:00"], ["2026-12-22", "11:00"]], length: 45, format: "video" },
  ] },
];

/* interviews by person id. state: "proposed" (times sent) | "booked".
   Kemi isn't on a shortlist: her name and role are kept here (E5-08 "Past"). */
export const SAMPLE_INTERVIEWS = {
  segun: { state: "booked", date: "2026-12-17", start: "11:00", length: 45, format: "video", link: "meet.google.com/okf-segun-int" },
  bola: { state: "booked", date: "2026-12-18", start: "10:00", length: 45, format: "video", link: "meet.google.com/okf-bola-int" },
  "hauwa-m": { state: "proposed", sent: "2026-12-11", slots: [["2026-12-21", "10:00"], ["2026-12-21", "14:00"], ["2026-12-22", "11:00"]], length: 45, format: "video", link: "meet.google.com/okf-hauwa-int" },
  kemi: { state: "booked", date: "2026-12-02", start: "15:00", length: 45, format: "video", name: "Kemi Olaoye", role: "Financial Analyst", project: "Graduate scheme 2027" },
};

/* Amaka's story, frame by frame (Figma's dates and words) */
const AMAKA_HELLO = "Hello Amaka, we’re hiring a Finance Director at Okafor Logistics. Your audit and IFRS background stands out. Would you be open to a conversation?";
const AMAKA_SLOTS = [["2026-12-17", "10:00"], ["2026-12-17", "14:00"], ["2026-12-18", "11:00"]];
function amakaAt(frame) {
  const items = [msg(true, AMAKA_HELLO, "2026-12-10T18:40")];
  if (frame === "e5-04") return { thread: { id: "amaka", list: "finance-director", state: "declined", items: [...items, { t: "declined", at: "2026-12-11T08:50" }] }, stage: "notfit" };
  if (frame === "e5-02") return { thread: { id: "amaka", list: "finance-director", state: "requested", items }, stage: "requested" };
  items.push(msg(false, "Thank you, Folake. Yes, I’d like to hear more about the role.", "2026-12-11T09:12"), { t: "accepted", at: "2026-12-11T09:12" });
  let iv = null;
  if (frame === "e5-06" || frame === "e5-07") {
    items.push({ t: "times", at: "2026-12-16T09:40", slots: AMAKA_SLOTS, length: 45, format: "video" });
    iv = { state: "proposed", sent: TODAY, slots: AMAKA_SLOTS, length: 45, format: "video", link: "meet.google.com/hlr-okf-int" };
  }
  if (frame === "e5-07") {
    items.push({ t: "booked", at: "2026-12-16T11:20", date: "2026-12-17", start: "10:00", length: 45, format: "video" });
    iv = { ...iv, state: "booked", date: "2026-12-17", start: "10:00" };
  }
  return { thread: { id: "amaka", list: "finance-director", state: "accepted", items }, stage: iv?.state === "booked" ? "interviewing" : "conversation", iv };
}

/* ---------- state ---------- */
export const threads = () => structuredClone(loadAccount().threads || SAMPLE_THREADS);
export const interviews = () => structuredClone(loadAccount().interviews || SAMPLE_INTERVIEWS);
const saveThreads = (t) => saveAccount({ threads: t });
const saveInterviews = (iv) => saveAccount({ interviews: iv });

/* where someone sits on the shortlists (the first list they're live on) */
export function entryOf(id, listId = null) {
  for (const l of shortlists()) {
    if (listId && l.id !== listId) continue;
    const e = l.people.find((x) => x.id === id);
    if (e) return { list: l, e };
  }
  return null;
}
const listName = (listId) => shortlists().find((l) => l.id === listId)?.name;
/* move a person on a shortlist (adds them if they aren't on it), keeping E4 in step */
function setStage(id, listId, stage, extra = {}) {
  const lists = shortlists();
  const l = lists.find((x) => x.id === listId) || lists[0];
  if (!l) return;
  let e = l.people.find((x) => x.id === id);
  if (!e) l.people.push((e = { id }));
  Object.assign(e, { stage }, extra);
  if (stage === "notfit" || stage === "hired") delete e.reminder;
  saveAccount({ shortlists: lists });
}

/* ?e5=<frame>: put the sample back, then Amaka where the frame has her */
export function applyE5Preview() {
  const frame = params.get("e5");
  if (!frame) return;
  const patch = { threads: undefined, interviews: undefined, shortlists: undefined, unlocks: undefined };
  const released = (loadAccount().released || []).filter((x) => x !== "amaka");
  saveAccount({ ...patch, released });
  if (["e5-02", "e5-03", "e5-04", "e5-06", "e5-07"].includes(frame)) {
    const { thread, stage, iv } = amakaAt(frame);
    saveAccount({ threads: [thread, ...SAMPLE_THREADS], unlocks: 36, ...(iv ? { interviews: { amaka: iv, ...SAMPLE_INTERVIEWS } } : {}) });
    if (stage === "conversation" || stage === "interviewing") saveAccount({ released: [...released, "amaka"] });
    setStage("amaka", "finance-director", stage, { sent: "2026-12-10", ...(iv?.state === "booked" ? { interview: iv.date } : {}) });
  }
  params.delete("e5");
  history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
}

/* the conversation with a person: the stored one, or one that follows from
   where they are on a shortlist (E4-06 already sent a request, and so on) */
export function threadOf(id) {
  const t = threads().find((x) => x.id === id);
  if (t) return t;
  const at = entryOf(id);
  if (!at || at.e.stage === "shortlisted") return null;
  const { list, e } = at;
  if (e.stage === "requested") return { id, list: list.id, state: "requested", items: [{ t: "sent", at: e.sent || TODAY }], virtual: true };
  if (e.stage === "notfit") return null;
  return { id, list: list.id, state: "accepted", items: [{ t: "accepted", at: null }], virtual: true };
}
/* the link to someone's conversation (Message / Schedule interview elsewhere) */
export const threadUrl = (id, ask = "") => `/employer/messages.html?with=${encodeURIComponent(id)}${ask ? `&ask=${ask}` : ""}`;

/* what the list shows under a name */
function preview(t) {
  if (t.state === "requested") return "Request sent";
  if (t.state === "declined") return "Request declined";
  const last = t.items.filter((x) => x.t !== "accepted").at(-1) || t.items.at(-1);
  if (last.t === "booked") return "Interview confirmed";
  if (last.t === "times") return "Interview times sent";
  if (last.t === "accepted") return "Accepted your request";
  return last.me ? `You: ${last.text}` : last.text;
}
const lastDate = (t) => (t.items.at(-1).at || TODAY).split("T")[0];

/* ---------- small pieces ---------- */
const first = (p) => p.name.split(" ")[0];
const pron = (p) => (p.pron === "he" ? ["he", "His"] : p.pron === "she" ? ["she", "Her"] : ["they", "Their"]);
const hasProfile = (p) => !!p.years;
const avatar = (p, size = 44) => p?.photo
  ? `<img class="em5-av" src="${p.photo}" width="${size}" height="${size}" alt="" />`
  : `<span class="em5-av" aria-hidden="true"><img src="/assets/employer/msg/person.svg" width="22" height="22" alt="" /></span>`;
function contactOf(p) {
  if (hasProfile(p)) return profileOf(p).contact || {};
  const [f, l] = p.name.toLowerCase().split(" ");
  return { phone: "0803 555 0190", email: `${f}.${l}@gmail.com`, salary: "₦200,000 a month" };
}
/* until someone accepts, phone numbers and emails are taken out (E5-01) */
const scrub = (text) => text.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email removed]").replace(/(\+?\d[\d\s-]{7,}\d)/g, "[number removed]");

/* ======================================================================
   E5-01 THE REQUEST FORM: inline on the profile, or in an empty thread
   ====================================================================== */
let formN = 0;
function requestForm(p) {
  const n = ++formN;
  const lists = shortlists();
  return `<form class="em5-req" novalidate data-req="${esc(p.id)}" aria-labelledby="em5-req-${n}">
      <h2 class="em5-req__title" id="em5-req-${n}" tabindex="-1">Message ${esc(first(p))}</h2>
      <div>
        <div class="em-field em-field--select">
          <label class="em-field__box">
            <span class="em-field__label">Role</span>
            <select name="list" aria-describedby="em5-req-${n}-list-err">
              <option value=""></option>
              ${lists.map((l) => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join("")}
            </select>
            <img class="em-field__chev" src="/assets/employer/sl/chevron.svg" width="20" height="20" alt="" />
          </label>
        </div>
        <p class="au-note is-error" id="em5-req-${n}-list-err" hidden></p>
      </div>
      <div>
        <div class="em-field em5-req__msg">
          <label class="em-field__box">
            <span class="em-field__label">Your message</span>
            <textarea name="text" rows="3" maxlength="1000" aria-describedby="em5-req-${n}-note em5-req-${n}-text-err"></textarea>
          </label>
        </div>
        <p class="au-note is-error" id="em5-req-${n}-text-err" hidden></p>
      </div>
      <p class="em5-req__note" id="em5-req-${n}-note">Sending uses 1 contact unlock. Phone numbers and emails are removed from messages until ${esc(first(p))} accepts.</p>
      <div class="em5-req__btns">
        <button type="button" class="em-btn em-btn--ghost" data-req-cancel>Cancel</button>
        <button type="submit" class="em-btn">Send request</button>
      </div>
    </form>`;
}

function wireRequest(form, { onCancel, onSent }) {
  const id = form.dataset.req;
  const p = personOf(id);
  const fill = (el) => el.closest(".em-field").classList.toggle("is-filled", !!el.value);
  const err = (el, text) => {
    const box = form.querySelector(`#${el.getAttribute("aria-describedby").split(" ").pop()}`);
    box.textContent = text;
    box.hidden = !text;
    el.closest(".em-field").classList.toggle("is-invalid", !!text);
    el.setAttribute("aria-invalid", String(!!text));
  };
  for (const el of form.querySelectorAll("select, textarea")) {
    el.addEventListener("input", () => {
      fill(el);
      if (el.value.trim()) err(el, "");
    });
  }
  form.querySelector("[data-req-cancel]").addEventListener("click", onCancel);
  form.addEventListener("keydown", (e) => e.key === "Escape" && (e.preventDefault(), onCancel()));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const list = form.elements.list;
    const text = form.elements.text;
    err(list, list.value ? "" : `Choose the role you’re hiring ${first(p)} for`);
    err(text, text.value.trim() ? "" : `Write a message to ${first(p)}`);
    const bad = form.querySelector("[aria-invalid=true]");
    if (bad) return bad.focus();
    const send = form.querySelector("[type=submit]");
    if (unlocksLeft() <= 0) return openOutOfUnlocks(send);
    const left = unlocksLeft() - 1;
    const all = threads().filter((t) => t.id !== id);
    all.unshift({ id, list: list.value, state: "requested", items: [msg(true, scrub(text.value.trim()), now())] });
    saveThreads(all);
    saveAccount({ unlocks: left });
    setStage(id, list.value, "requested", { sent: TODAY });
    onSent(left);
  });
}

/* Message buttons: data-message="<person id>". On the profile panel the form
   opens in place (E5-01); once there's a conversation, it opens in Messages.
   The company check (data-needs-verify, company.js) runs first. */
export function initMessageButtons() {
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-message]");
    if (!btn) return;
    e.preventDefault();
    open(btn);
  });
  function open(btn) {
    const id = btn.dataset.message;
    if (threadOf(id)) return (location.href = threadUrl(id));
    const actions = btn.closest(".em-pf__actions");
    if (!actions) return (location.href = threadUrl(id));
    const p = personOf(id);
    actions.hidden = true;
    actions.insertAdjacentHTML("afterend", requestForm(p));
    const form = actions.nextElementSibling;
    const close = () => {
      form.remove();
      actions.hidden = false;
      btn.focus();
    };
    wireRequest(form, {
      onCancel: close,
      onSent: () => (location.href = `${threadUrl(id)}&sent`),
    });
    form.elements.list.focus();
  }
  if (params.get("ask") === "message") {
    const btn = document.querySelector("[data-message]");
    const verified = loadAccount().verification?.state === "verified";
    if (btn && verified) requestAnimationFrame(() => open(btn));
    if (showPicker()) {
      document.querySelector(".bz-picker")?.remove();
      addPicker(E5_FRAMES, "e5-01");
      const dlg = document.querySelector("dialog[open]");
      if (dlg) dlg.append(document.querySelector(".bz-picker"));
    }
  }
}

/* top bar: "36 contact unlocks left" */
export function drawUnlocksPill() {
  const el = $("[data-unlocks-pill]");
  if (!el) return;
  const n = unlocksLeft();
  el.textContent = `${n} contact ${n === 1 ? "unlock" : "unlocks"} left`;
}

/* ======================================================================
   E5-02 … E5-07 MESSAGES
   ====================================================================== */
export function initMessages() {
  const list = $("[data-threads]");
  const pane = $("[data-convo]");
  const announce = (text) => {
    const el = $("[data-announce]");
    el.textContent = "";
    setTimeout(() => (el.textContent = text), 30);
  };
  drawUnlocksPill();

  /* everyone in the list: stored threads, then any that follow from the
     shortlists (requests sent from E4), then whoever ?with= asks for */
  function all() {
    const out = threads();
    for (const l of shortlists()) {
      for (const e of l.people) {
        /* requests sent before today without a message (E4's sample) stay out, as drawn */
        if (out.some((t) => t.id === e.id) || !(["conversation", "interviewing"].includes(e.stage) || (e.stage === "requested" && e.sent >= TODAY))) continue;
        const t = threadOf(e.id);
        if (t) out.push(t);
      }
    }
    return out;
  }
  let current = params.get("with");
  if (current && !personOf(current)) current = null;

  function drawList() {
    const ts = all();
    const extra = current && !ts.some((t) => t.id === current) ? [{ id: current, fresh: true }] : [];
    list.innerHTML = [...extra, ...ts].map((t) => {
      const p = personOf(t.id);
      if (!p) return "";
      const d = t.fresh ? TODAY : lastDate(t);
      return `<li><a class="em5-thread" href="${threadUrl(t.id)}" data-thread="${esc(t.id)}"${t.id === current ? ' aria-current="true"' : ""}>
          ${avatar(p)}
          <span class="em5-thread__copy">
            <span class="em5-thread__top"><span class="em5-thread__name">${esc(p.name)}</span><span class="em5-thread__when">${d === TODAY ? "Today" : day(d, false)}</span></span>
            <span class="em5-thread__preview">${esc(t.fresh ? "New message" : preview(t))}</span>
          </span>
        </a></li>`;
    }).join("") || `<li class="em5-threads__none">No conversations yet.</li>`;
  }

  /* ---------- one conversation ---------- */
  const bubble = (mine, text, by) => `<li class="em5-msg${mine ? " em5-msg--mine" : ""}"><p class="em5-bubble">${esc(text)}</p><p class="em5-msg__by">${esc(by)}</p></li>`;
  const divider = (text) => `<li class="em5-divider"><span>${esc(text)}</span></li>`;
  const note = (title, text, extra = "", cls = "") => `<li class="em5-note${cls}" tabindex="-1"><div class="em5-note__copy"><p class="em5-note__title">${title}</p><p>${text}</p></div>${extra}</li>`;
  const ok = (title, text, extra = "") => `<li class="em5-ok" tabindex="-1"><img src="/assets/employer/msg/check.svg" width="20" height="20" alt="" /><div class="em5-ok__copy"><p class="em5-ok__title">${title}</p><p>${text}</p></div>${extra}</li>`;

  function items(t, p) {
    const f = esc(first(p));
    const [he, His] = pron(p);
    const iv = interviews()[t.id];
    const later = (i) => t.items.slice(i + 1).some((x) => x.t === "times" || x.t === "booked");
    const out = [];
    t.items.forEach((it, i) => {
      if (it.t === "msg") out.push(bubble(it.me, it.text, `${it.me ? "You" : first(p)} · ${stamp(it.at)}`));
      else if (it.t === "sent") out.push(`<li class="em5-sentnote">You sent a contact request on ${esc(day(it.at.split("T")[0], false))}.</li>`);
      else if (it.t === "accepted" && !later(i)) {
        /* as drawn: the accepted note and contact details show until times are sent */
        const c = contactOf(p);
        out.push(ok(`${f} accepted your request`, `${His} contact details are now shown to you.`));
        out.push(`<li class="em5-contact"><dl>
            <div><dt>Phone</dt><dd>${esc(c.phone)}</dd></div>
            <div><dt>Email</dt><dd>${esc(c.email)}</dd></div>
            <div><dt>Salary expectation</dt><dd>${esc(c.salary)}</dd></div>
          </dl></li>`);
      } else if (it.t === "declined") {
        out.push(note(`${f} isn’t taking new roles right now`, "Your request is closed. You can look for other professionals.", `<a class="em5-note__link" href="/employer/search.html">Search talent</a>`, " em5-note--row"));
      } else if (it.t === "times" && !t.items.slice(i + 1).some((x) => x.t === "times" || x.t === "booked")) {
        const waiting = iv?.state === "proposed";
        out.push(`<li class="em5-times" tabindex="-1" data-times>
            <p class="em5-times__title">Times sent to ${f}</p>
            <p class="em5-times__sub">${esc(lengthText(it.length))} · ${esc(FORMATS[it.format].toLowerCase())}</p>
            <ul class="em5-times__list" role="list">${it.slots.map(([d, s]) => `<li class="em5-slot"><span class="em5-slot__day">${esc(day(d))}</span><span>${esc(range(s, it.length))}</span></li>`).join("")}</ul>
            ${waiting ? `<p class="em5-times__status">Waiting for ${f} to pick a time. <button type="button" class="em5-link" data-propose>Change times<span class="sr-only"> for ${f}</span></button></p>` : ""}
          </li>`);
      } else if (it.t === "booked") {
        out.push(ok(`Interview confirmed: ${esc(when(it.date, it.start))}`, `We’ve sent you both a calendar invite${it.format === "video" ? " with the video link" : ""}.`, `<button type="button" class="em5-link em5-ok__cal" data-parked>Add to calendar</button>`));
      }
    });
    if (t.state === "requested") {
      out.push(divider("Request sent"));
      out.push(note(`Waiting for ${f}`, `We’ll tell you when ${he} replies.`));
    }
    return out.join("");
  }

  function head(p, t) {
    const listLabel = t ? listName(t.list) : null;
    const sub = [roleOf(p), listLabel && `${listLabel} project`].filter(Boolean);
    const canPropose = t?.state === "accepted" && !interviews()[t.id];
    const action = canPropose
      ? `<button type="button" class="em-btn em-btn--ghost em5-convo__btn" data-propose>Propose interview</button>`
      : hasProfile(p)
        ? `<a class="em5-link em5-convo__view" href="/employer/profile.html?id=${encodeURIComponent(p.id)}">View profile<span class="sr-only"> of ${esc(p.name)}</span></a>`
        : "";
    return `<header class="em5-convo__head">${avatar(p)}<div class="em5-convo__who"><h2 class="em5-convo__name" id="em5-convo-name" tabindex="-1">${esc(p.name)}</h2><p class="em5-convo__sub">${sub.map(esc).join('<span aria-hidden="true"> · </span><span class="sr-only">, </span>')}</p></div>${action}</header>`;
  }

  function drawConvo() {
    const p = current && personOf(current);
    if (!p) {
      pane.innerHTML = `<div class="em5-convo__none"><h2 class="em5-convo__name" id="em5-convo-name">No conversation open</h2><p>Message someone from their profile, or pick a conversation from the list.</p><a class="em5-link" href="/employer/search.html">Search talent</a></div>`;
      return;
    }
    const t = threadOf(current);
    if (!t) {
      /* nobody contacted yet: the request form (E5-01) in the thread */
      pane.innerHTML = `${head(p, null)}<div class="em5-convo__scroll"><div class="em5-convo__new">${requestForm(p)}</div></div>`;
      const form = $("[data-req]", pane);
      wireRequest(form, {
        onCancel: () => {
          const next = all()[0]?.id;
          if (next) openThread(next, true);
          (list.querySelector('[aria-current="true"]') || list.querySelector("a"))?.focus();
        },
        onSent: (left) => {
          drawUnlocksPill();
          drawList();
          drawConvo();
          announce(`Request sent to ${first(p)}. ${left} contact unlocks left.`);
          $("#em5-convo-name", pane).focus();
        },
      });
      return;
    }
    const open = t.state === "accepted";
    const placeholder = t.state === "requested" ? `You can write again after ${first(p)} replies` : t.state === "declined" ? "This conversation is closed" : "Write a message";
    pane.innerHTML = `${head(p, t)}
      <div class="em5-convo__scroll" data-scroll><ol class="em5-convo__msgs" role="list" aria-label="Messages with ${esc(p.name)}">${items(t, p)}</ol></div>
      <form class="em5-composer" data-composer novalidate>
        <label class="sr-only" for="em5-write">Message to ${esc(p.name)}</label>
        <input class="em5-composer__input" id="em5-write" name="text" type="text" autocomplete="off" placeholder="${esc(placeholder)}"${open ? "" : " disabled"} />
        <button type="submit" class="em5-composer__send" aria-label="Send"${open ? "" : " disabled"}><img src="/assets/employer/msg/send.svg" width="18" height="18" alt="" /></button>
      </form>`;
    const scroll = $("[data-scroll]", pane);
    scroll.scrollTop = scroll.scrollHeight;
  }

  function openThread(id, push) {
    current = id;
    drawList();
    drawConvo();
    if (push) history.replaceState(null, "", threadUrl(id));
  }

  list.addEventListener("click", (e) => {
    const a = e.target.closest("[data-thread]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    openThread(a.dataset.thread, true);
    $("#em5-convo-name", pane)?.focus();
  });

  /* ---------- writing ---------- */
  pane.addEventListener("submit", (e) => {
    if (!e.target.matches("[data-composer]")) return;
    e.preventDefault();
    const input = $("#em5-write", pane);
    const text = input.value.trim();
    if (!text) {
      announce("Write a message first.");
      return input.focus();
    }
    const all = threads();
    let t = all.find((x) => x.id === current);
    if (!t) {
      t = { ...threadOf(current) };
      delete t.virtual;
      all.unshift(t);
    }
    t.items.push(msg(true, text, now()));
    saveThreads(all);
    drawList();
    drawConvo();
    $("#em5-write", pane).focus();
    announce("Message sent.");
  });

  /* ---------- E5-05 propose interview times ---------- */
  const pi = proposeModal({
    onSent(id, data) {
      const all = threads();
      let t = all.find((x) => x.id === id);
      if (!t) {
        t = { ...threadOf(id) };
        delete t.virtual;
        all.unshift(t);
      }
      t.items.push({ t: "times", at: now(), slots: data.slots, length: data.length, format: data.format });
      saveThreads(all);
      saveInterviews({ ...interviews(), [id]: { state: "proposed", sent: TODAY, ...data } });
      drawList();
      drawConvo();
      const p = personOf(id);
      toast(`Times sent to ${esc(first(p))}. We’ll tell you when ${pron(p)[0]} picks one.`);
      $("[data-times]", pane)?.focus();
    },
  });
  pane.addEventListener("click", (e) => {
    const b = e.target.closest("[data-propose]");
    if (b) pi.open(current, b);
  });

  /* where to start: ?with=, else the first conversation */
  if (!current) current = all()[0]?.id || null;
  openThread(current, false);
  if (params.has("sent")) {
    const p = personOf(current);
    toast(`Request sent to ${esc(first(p))}. ${unlocksLeft()} contact unlocks left.`);
    params.delete("sent");
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
  }
  const t = current && threadOf(current);
  if (params.get("ask") === "interview" && t) {
    if (t.state === "accepted") pi.open(current, $("[data-propose]", pane) || $("#em5-write", pane));
    else toast(`You can propose interview times once ${esc(first(personOf(current)))} accepts your request.`);
  }

  if (showPicker()) {
    const amaka = current === "amaka" && threadOf("amaka");
    const iv = interviews().amaka;
    const key = params.get("ask") === "interview" ? "e5-05"
      : !amaka ? "e5-02"
      : amaka.state === "declined" ? "e5-04"
      : amaka.state === "requested" ? "e5-02"
      : iv?.state === "booked" ? "e5-07"
      : iv ? "e5-06" : "e5-03";
    addPicker(E5_FRAMES, key);
    const pk = document.querySelector(".bz-picker");
    const top = document.querySelector("dialog[open]");
    if (top && pk) top.append(pk);
  }
}

const lengthText = (mins) => (Number(mins) === 60 ? "1 hour" : Number(mins) === 90 ? "1 hour 30 minutes" : `${mins} minutes`);

/* ---------- E5-05 the modal ---------- */
const TIMES = [];
for (let h = 8; h <= 18; h++) for (const m of ["00", "30"]) if (!(h === 18 && m === "30")) TIMES.push(`${String(h).padStart(2, "0")}:${m}`);
const TOMORROW = "2026-12-17";

function proposeModal({ onSent }) {
  const dlg = $("[data-pi]");
  const form = dlg.querySelector("form");
  const slotsEl = dlg.querySelector("[data-pi-slots]");
  const linkWrap = dlg.querySelector("[data-pi-linkwrap]");
  const linkLabel = dlg.querySelector("[data-pi-linklabel]");
  let id = null;
  let back = null;

  const slot = (n) => `<fieldset class="em5-pi__slot">
      <legend class="sr-only">Time ${n}${n === 1 ? "" : " (optional)"}</legend>
      <div class="em5-pi__cell">
        <div class="em-field is-filled em5-pi__date">
          <label class="em-field__box">
            <span class="em-field__label">Date${n === 1 ? "" : " (optional)"}</span>
            <input type="date" name="date${n}" min="${TOMORROW}" aria-describedby="em5-pi-date${n}-err" />
          </label>
        </div>
        <p class="au-note is-error" id="em5-pi-date${n}-err" hidden></p>
      </div>
      <div class="em5-pi__cell">
        <div class="em-field em-field--select">
          <label class="em-field__box">
            <span class="em-field__label">Start</span>
            <select name="start${n}" aria-describedby="em5-pi-start${n}-err">
              <option value=""></option>
              ${TIMES.map((t) => `<option value="${t}">${clock(t)}</option>`).join("")}
            </select>
            <img class="em-field__chev" src="/assets/employer/sl/chevron.svg" width="20" height="20" alt="" />
          </label>
        </div>
        <p class="au-note is-error" id="em5-pi-start${n}-err" hidden></p>
      </div>
    </fieldset>`;

  function reset() {
    slotsEl.innerHTML = [1, 2, 3].map(slot).join("");
    form.reset();
    for (const el of form.querySelectorAll("select, input:not([type=date])")) el.closest(".em-field").classList.remove("is-filled");
    for (const el of form.elements) if (el.name) err(el, "");
    showLink();
  }
  function err(el, text) {
    const box = dlg.querySelector(`#${el.getAttribute("aria-describedby")}`);
    if (!box) return;
    box.textContent = text;
    box.hidden = !text;
    el.closest(".em-field").classList.toggle("is-invalid", !!text);
    el.setAttribute("aria-invalid", String(!!text));
  }
  function showLink() {
    const f = form.elements.format.value;
    linkWrap.hidden = f === "phone";
    linkLabel.textContent = f === "person" ? "Address" : "Video link";
  }

  form.addEventListener("input", (e) => {
    const el = e.target;
    if (el.type !== "date") el.closest(".em-field")?.classList.toggle("is-filled", !!el.value);
    if (el.value) err(el, "");
    if (el.name === "format") showLink();
  });

  function open(pid, from) {
    id = pid;
    back = from;
    reset();
    dlg.querySelector("[data-pi-who]").textContent = first(personOf(pid));
    dlg.showModal();
    form.elements.date1.focus();
  }
  dlg.querySelectorAll("[data-pi-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  dlg.addEventListener("close", () => {
    if (back?.isConnected) back.focus(); /* after sending, onSent moves focus to the times */
    else if (back) $("[data-propose]")?.focus();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const el = form.elements;
    const slots = [];
    for (const n of [1, 2, 3]) {
      const d = el[`date${n}`];
      const s = el[`start${n}`];
      err(d, "");
      err(s, "");
      if (!d.value && !s.value && n > 1) continue;
      if (!d.value) err(d, n === 1 ? "Choose a date" : "Choose a date, or clear the start time");
      else if (d.value < TOMORROW) err(d, `Choose a date from ${day(TOMORROW)} on`);
      if (!s.value) err(s, "Choose a start time");
      if (d.value && s.value && d.value >= TOMORROW) {
        if (slots.some(([a, b]) => a === d.value && b === s.value)) err(s, "You’ve already offered this time");
        else slots.push([d.value, s.value]);
      }
    }
    const len = el.namedItem("length"); /* el.length is the number of fields */
    err(len, len.value ? "" : "Choose how long the interview is");
    err(el.format, el.format.value ? "" : "Choose how you’ll meet");
    const needLink = el.format.value && el.format.value !== "phone";
    err(el.link, needLink && !el.link.value.trim() ? (el.format.value === "person" ? "Add the address" : "Add the video link") : "");
    const bad = form.querySelector("[aria-invalid=true]");
    if (bad) return bad.focus();
    slots.sort((a, b) => (a[0] + a[1]).localeCompare(b[0] + b[1]));
    const data = { slots, length: Number(len.value), format: el.format.value, link: needLink ? el.link.value.trim() : "" };
    back = null;
    dlg.close();
    onSent(id, data);
  });
  return { open };
}
