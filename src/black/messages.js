/**
 * J15-06f Messages: the client's conversations with search leads and the HILORA BLACK team.
 * ?id=BLK-… opens that conversation. Replies sent here or from a brief page are saved in the account
 * (account.msgs[id] = [{ at, text }]) and show up on both.
 */
import { loadAccount, saveAccount } from "./account.js";
import { LEADS, TODAY } from "./data.js";
import { THREADS, stampOf, clock } from "./brief-data.js";
import { esc, toast } from "./shell.js";

const $ = (s, r = document) => r.querySelector(s);
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const sameDay = (a, b) => a.toDateString() === b.toDateString();

const dayLabel = (d) => (sameDay(d, TODAY) ? "Today" : `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`);
const rowTime = (d) => {
  if (sameDay(d, TODAY)) return clock(d);
  if (TODAY - d < 7 * 86400000) return DAYS[d.getDay()];
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};
const firstOf = (t) => (t.who === "HB" ? "Hilora" : LEADS[t.who].first);

function threadsNow(acc) {
  return THREADS.map((t) => {
    const mine = (acc.msgs?.[t.id] || []).map((m) => ({ from: "me", ...m }));
    const msgs = [...t.msgs, ...mine].map((m) => ({ ...m, when: new Date(m.at) })).sort((a, b) => a.when - b.when);
    return { ...t, msgs, last: msgs[msgs.length - 1] };
  }).sort((a, b) => b.last.when - a.last.when);
}

export function initMessages() {
  const q = new URLSearchParams(location.search);
  const unreadAtLoad = !loadAccount().msgRead;
  let acc = loadAccount();
  let list = threadsNow(acc);
  let current = list.find((t) => t.id === q.get("id"))?.id || list[0].id;
  let phoneThread = q.has("id");
  let filter = "";

  const rows = $("[data-rows]");
  const thread = $("[data-thread]");
  const wrap = $("[data-msgs]");

  const avatar = (t, cls = "") => `<span class="bk-mav ${t.who === "HB" ? "is-dark" : ""} ${cls}" aria-hidden="true">${t.who}</span>`;
  const preview = (t) => `${t.last.from === "me" ? "You" : t.last.from === "team" ? "Hilora" : firstOf(t)}: ${t.last.text}`;

  function paintList() {
    const f = filter.trim().toLowerCase();
    const shown = list.filter((t) => !f || t.title.toLowerCase().includes(f) || t.msgs.some((m) => m.text.toLowerCase().includes(f)));
    rows.innerHTML = shown.map((t) => `<li><button type="button" class="bk-mrow" data-open="${esc(t.id)}"${t.id === current ? ' aria-current="true"' : ""}>${avatar(t)}<span class="bk-mrow__c"><span class="bk-mrow__top"><strong>${esc(t.title)}</strong><span class="bk-mrow__time${unreadAtLoad && t.id === "BLK-2611-007" ? " is-new" : ""}">${esc(rowTime(t.last.when))}</span></span><span class="bk-mrow__p">${esc(preview(t))}</span></span></button></li>`).join("");
    $("[data-none]").hidden = shown.length > 0;
  }

  function paintThread(keepDraft) {
    const t = list.find((x) => x.id === current);
    const draft = keepDraft ? $(".bk-comp__in")?.value || "" : "";
    let lastDay = "";
    const body = t.msgs.map((m) => {
      const d = dayLabel(m.when);
      const sep = d !== lastDay ? `<p class="bk-dsep"><span>${esc(d)}</span></p>` : "";
      lastDay = d;
      const who = m.from === "me" ? "You" : m.from === "team" ? "Hilora" : firstOf(t);
      return `${sep}<div class="bk-bub ${m.from === "me" ? "is-me" : ""}"><p>${esc(m.text)}</p><span>${esc(who)}  ·  ${esc(clock(m.when))}</span></div>`;
    }).join("");
    thread.classList.toggle("is-open", phoneThread);
    thread.innerHTML = `
      <header class="bk-thead">
        <button type="button" class="bk-thead__back" data-back aria-label="Back to all messages"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M11.7 15l-5-5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        ${avatar(t, "is-lg")}
        <div class="bk-thead__t"><h2>${esc(t.title)}</h2><p>${esc(t.sub)}</p></div>
        ${t.href ? `<a class="bk-btn bk-btn--line" href="${t.href}">View brief</a>` : ""}
      </header>
      <p class="bk-notice"><img src="/assets/black/f2/lock.svg" width="16" height="16" alt="" />Only you and the HILORA BLACK team can read these messages.</p>
      <div class="bk-thread__msgs" tabindex="0" role="log" aria-label="Messages in ${esc(t.title)}" data-log>${body}</div>
      <form class="bk-comp" data-comp novalidate>
        <button type="button" class="bk-comp__attach" aria-label="Attach a file" data-parked><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M14.5 9.5l-5 5a3 3 0 01-4.2-4.2l6-6a2 2 0 112.9 2.9l-6 6a1 1 0 01-1.5-1.5l5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <label class="sr-only" for="msg-in">Write a message</label>
        <input id="msg-in" class="bk-comp__in" type="text" placeholder="Write a message" autocomplete="off" aria-describedby="msg-err" value="${esc(draft)}" />
        <button type="submit" class="bk-comp__go" aria-label="Send message"><svg viewBox="0 0 18 18" width="20" height="20" aria-hidden="true"><path d="M3 3.5l12 5.5-12 5.5V10.5l6-1.5-6-1.5V3.5z" fill="currentColor"/></svg></button>
        <p class="bk-err" id="msg-err" hidden>Write a message to send</p>
      </form>`;
    const log = $("[data-log]");
    log.scrollTop = log.scrollHeight;
  }

  function open(id, focusInput) {
    current = id;
    phoneThread = true;
    paintList();
    paintThread();
    history.replaceState(null, "", `${location.pathname}?id=${encodeURIComponent(id)}`);
    if (focusInput) $(".bk-comp__in").focus();
  }

  rows.addEventListener("click", (e) => { const b = e.target.closest("[data-open]"); if (b) { open(b.dataset.open); if (matchMedia("(max-width: 900px)").matches) $("[data-back]").focus(); } });
  $("[data-search]").addEventListener("input", (e) => { filter = e.target.value; paintList(); });
  thread.addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) { phoneThread = false; thread.classList.remove("is-open"); rows.querySelector("[aria-current]")?.focus(); }
  });
  thread.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $(".bk-comp__in");
    const text = input.value.trim();
    if (!text) { $("#msg-err").hidden = false; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
    acc = loadAccount();
    const mine = acc.msgs?.[current] || [];
    const at = new Date(TODAY.getTime() + (mine.length + 1) * 60000).toISOString();
    saveAccount({ msgs: { ...(acc.msgs || {}), [current]: [...mine, { at, text }] } });
    list = threadsNow(loadAccount());
    paintList();
    paintThread();
    $(".bk-comp__in").focus();
  });
  thread.addEventListener("input", (e) => { if (e.target.matches(".bk-comp__in") && e.target.value.trim()) { $("#msg-err").hidden = true; e.target.removeAttribute("aria-invalid"); } });

  paintList();
  paintThread();
  saveAccount({ msgRead: true });
}
