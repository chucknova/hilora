/**
 * F7 MESSAGES (professional/messages.html?c=…), P7-05 and P7-06.
 *
 * Conversations: Lagos Free Zone (accepted 12 Dec), any request Amaka
 * accepted here (it opens with the employer's request and a "You accepted"
 * note), then requests still waiting for an answer, which link to P7-02.
 * Lagos Free Zone's thread ends with three interview times (P7-05). No
 * time is picked to begin with; confirming one saves home.slot and shows
 * "Interview confirmed" (P7-06). Sent messages are kept in home.msgs.
 * Parked: "None work?", "Add to calendar".
 */
import { savePro } from "./account.js";
import { esc } from "./profile.js";
import { livePage } from "./talk.js";
import { PENDING, SLOTS, pendingFor, earlierFor, slotOf } from "./home-data.js";

const $ = (s, root = document) => root.querySelector(s);

export function initMessages() {
  const page = livePage("messages");
  if (!page) return;
  const { home, announce, me } = page;
  const params = new URLSearchParams(location.search);
  const list = $("[data-convos]");
  const thread = $("[data-thread]");

  /* ---------- the conversations ---------- */
  function convos() {
    const h = home();
    const earlier = earlierFor(h);
    const out = [];
    if (earlier.some((r) => r.id === "lagos")) {
      out.push({ id: "lagos", logo: "LF", company: "Lagos Free Zone", sub: ["Emeka Nwosu, Talent Lead", "Head of Reporting"], when: "10:05am", today: true, preview: "Here are three times that work for us…" });
    }
    for (const r of earlier.filter((x) => x.status === "Accepted" && PENDING.some((p) => p.id === x.id))) {
      out.push({ id: r.id, logo: r.logo, company: r.company, sub: [r.from, r.role], when: "Today", today: true, preview: `You accepted. ${r.contact} can now see your details` , req: r });
    }
    for (const r of pendingFor(h)) out.push({ id: r.id, logo: r.logo, company: r.company, when: r.when, preview: "Request waiting for your reply", pending: true });
    /* what Amaka sent is the latest line */
    for (const c of out) {
      const last = h.msgs?.[c.id]?.at(-1);
      if (last) Object.assign(c, { preview: `You: ${last.text}`, when: last.at, today: true });
    }
    return out;
  }

  let current = params.get("c");

  function drawList() {
    const all = convos();
    list.innerHTML = all.length
      ? all.map((c) => `<li><a class="pt-convo" href="${c.pending ? `/professional/request.html?id=${c.id}` : `/professional/messages.html?c=${c.id}`}"${c.id === current ? ' aria-current="true"' : ""}${c.pending ? "" : ` data-convo="${c.id}"`}>
          <span class="pt-av" aria-hidden="true">${esc(c.logo)}</span>
          <span class="pt-convo__copy"><span class="pt-convo__top"><span class="pt-convo__name">${esc(c.company)}</span><span class="pt-convo__when${c.today ? " is-today" : ""}">${esc(c.when)}</span></span><span class="pt-convo__preview">${esc(c.preview)}</span></span>
        </a></li>`).join("")
      : `<li class="pt-convos__none">No conversations yet.</li>`;
  }

  /* ---------- one thread ---------- */
  const bubble = (mine, text, by) => `<li class="pt-msg${mine ? " pt-msg--mine" : ""}"><p class="pt-bubble">${esc(text)}</p><p class="pt-msg__by">${esc(by)}</p></li>`;
  const event = (text) => `<li class="pt-event"><span>${esc(text)}</span></li>`;

  function proposal() {
    return `<li class="pt-pick"><fieldset class="pt-pick__set">
        <legend class="pt-pick__legend"><span class="pt-pick__title">Pick a time for your interview</span><span class="pt-pick__sub">45 minutes · video call · with Emeka</span></legend>
        <div class="pt-pick__slots">${SLOTS.map((s, i) => `<label class="pt-slot"><input type="radio" name="slot" value="${i}" /><span class="pt-slot__radio" aria-hidden="true"></span><span class="pt-slot__day">${s.day}</span><span class="pt-slot__time">${s.time}</span></label>`).join("")}</div>
        <p class="pt-pick__err" id="pt-pick-err" hidden>Pick one of the times first.</p>
        <div class="pt-pick__actions"><button type="button" class="pb-btn pb-btn--primary" data-confirm>Confirm a time</button><button type="button" class="pt-link" data-parked>None work?</button></div>
      </fieldset></li>`;
  }
  const confirmed = (s) => `${event("You chose a time")}<li class="pt-ok" tabindex="-1" data-confirmed><img src="/assets/pro/talk/ok.svg" width="22" height="22" alt="" /><div class="pt-ok__copy"><p class="pt-ok__title">Interview confirmed: ${s.day}, ${s.start}</p><p class="pt-ok__text">We’ve sent you both a calendar invite with the video link.</p></div><button type="button" class="pt-link pt-ok__cal" data-parked>Add to calendar</button></li>`;

  function items(c) {
    const h = home();
    if (c.id === "lagos") {
      const s = slotOf(h);
      return [
        bubble(false, `Thanks for accepting, ${me.first}. Could we set up a first interview this week?`, "Emeka · 12 Dec, 2:10pm"),
        bubble(true, "Yes, happy to. Any time Wednesday or Thursday works.", "You · 12 Dec, 3:02pm"),
        s ? confirmed(s) : proposal(),
      ];
    }
    const r = c.req;
    return [
      bubble(false, `Hi ${me.first}, ${r.letter.join(" ")}`, `${r.contact} · ${r.sentAt}`),
      event(`You accepted on ${r.when}`),
      `<li class="pt-shared-note">${esc(r.contact)} can now see your phone, email and salary expectation.</li>`,
    ];
  }

  function drawThread() {
    const c = convos().find((x) => x.id === current && !x.pending);
    if (!c) {
      thread.innerHTML = `<div class="pt-thread__none"><h2 class="pt-thread__none-title" id="pt-thread-title">No messages yet</h2><p>When you accept a contact request, you can talk to the employer here.</p><a class="pt-link" href="/professional/requests.html">See your contact requests</a></div>`;
      return;
    }
    const sent = (home().msgs?.[c.id] || []).map((m) => bubble(true, m.text, `You · ${m.at}`));
    thread.innerHTML = `<header class="pt-thread__head"><span class="pt-av pt-av--40" aria-hidden="true">${esc(c.logo)}</span><div class="pt-thread__who"><h2 class="pt-thread__name" id="pt-thread-title">${esc(c.company)}</h2><p class="pt-thread__sub">${c.sub.map(esc).join('<span aria-hidden="true">·</span>')}</p></div></header>
      <div class="pt-thread__scroll" data-scroll><ol class="pt-thread__msgs" role="list" aria-label="Messages with ${esc(c.company)}">${[...items(c), ...sent].join("")}</ol></div>
      <form class="pt-composer" data-composer novalidate>
        <label class="sr-only" for="pt-write">Message to ${esc(c.company)}</label>
        <input class="pt-composer__input" id="pt-write" name="text" type="text" placeholder="Write a message" autocomplete="off" />
        <button type="submit" class="pt-composer__send" aria-label="Send"><img src="/assets/pro/talk/send.svg" width="22" height="22" alt="" /></button>
      </form>`;
    const scroll = $("[data-scroll]", thread);
    scroll.scrollTop = scroll.scrollHeight;
  }

  function open(id, push) {
    current = id;
    drawList();
    drawThread();
    if (push) history.replaceState(null, "", `/professional/messages.html?c=${id}`);
  }

  /* pick a conversation without reloading */
  list.addEventListener("click", (e) => {
    const a = e.target.closest("[data-convo]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    open(a.dataset.convo, true);
    $("#pt-write")?.focus();
  });

  /* ---------- interview time ---------- */
  thread.addEventListener("change", (e) => {
    if (e.target.name !== "slot") return;
    const s = SLOTS[e.target.value];
    $("[data-confirm]", thread).textContent = `Confirm ${s.day}, ${s.start}`;
    $("#pt-pick-err", thread).hidden = true;
    $(".pt-pick__set", thread).removeAttribute("aria-describedby");
  });
  thread.addEventListener("click", (e) => {
    if (!e.target.closest("[data-confirm]")) return;
    const picked = $('input[name="slot"]:checked', thread);
    if (!picked) {
      $("#pt-pick-err", thread).hidden = false;
      $(".pt-pick__set", thread).setAttribute("aria-describedby", "pt-pick-err");
      $('input[name="slot"]', thread).focus();
      return;
    }
    const s = SLOTS[picked.value];
    savePro({ home: { ...home(), slot: Number(picked.value) } });
    drawList();
    drawThread();
    $("[data-confirmed]", thread).focus();
    announce(`Interview confirmed: ${s.day}, ${s.start}. We’ve sent you both a calendar invite with the video link.`);
  });

  /* ---------- sending ---------- */
  thread.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#pt-write", thread);
    const text = input.value.trim();
    if (!text) {
      announce("Write a message first.");
      input.focus();
      return;
    }
    const now = new Date();
    const at = `Today, ${now.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "").toLowerCase()}`;
    const h = home();
    savePro({ home: { ...h, msgs: { ...h.msgs, [current]: [...(h.msgs?.[current] || []), { text, at }] } } });
    drawList();
    drawThread();
    $("#pt-write", thread).focus();
    announce("Message sent.");
  });

  /* where to start: ?c=, else the first conversation; a waiting request opens P7-02 */
  const all = convos();
  const asked = all.find((c) => c.id === current);
  if (asked?.pending) {
    location.replace(`/professional/request.html?id=${current}`);
    return;
  }
  if (!asked) current = all.find((c) => !c.pending)?.id || null;
  open(current, false);
  if (params.has("accepted")) {
    const r = PENDING.find((x) => x.id === current);
    if (r) announce(`You accepted ${r.company}. ${r.contact} can now see your phone, email and salary expectation.`);
    history.replaceState(null, "", `/professional/messages.html?c=${current}`);
  }
}
