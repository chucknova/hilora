/**
 * REQUESTS — Figma J13-06, J13-07 and J13-19 (section 6760:62714).
 *
 * One page for requests and messages: a list with four tabs, and the
 * conversation for the job you picked. conversations.js works out what each one
 * says; this file draws it and handles quotes, declines, bookings, messages,
 * search and reports.
 *
 *   ?tab=booked      opens a tab
 *   ?job=funke       opens that job, whichever tab it is in (any booking id works)
 *   ?show=<frame>    loads a Figma frame, for the "Preview state" picker
 *
 * A contractor can only write once a customer has booked and they've accepted.
 * With no free bookings left, Accept goes to the subscription pop-up on Bookings.
 * On phones the list and the conversation are two views (.is-open).
 */
import { gsap } from "gsap";
import { fadeClose, riseOpen } from "./dialogs.js";
import { initToast } from "./toast.js";
import { countFree, needsPlan } from "./plan.js";
import { askAccept } from "./decisions.js";
import { renderCount, renderPlan } from "./sidebar.js";
import { conversations, clash, slot, TAB_NAMES } from "./conversations.js";
import { loadHandled, saveHandled, openRequests } from "./requests-state.js";
import { saveBooking, naira, clock, FUNKE } from "./bookings-data.js";
import { openPhotos } from "../market/viewer.js";
import { previewPicker } from "../market/preview.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => window.matchMedia("(max-width: 900px)").matches;
/* Nigerian mobile numbers, with or without +234 and spaces or dashes */
const PHONE = /(?:\+?234[\s-]?|\b0)[789][01](?:[\s-]?\d){8}\b/g;
const EMPTY = {
  new: ["No new requests", "Enquiries from customers in your areas show up here."],
  quoted: ["No quotes waiting", "Quotes you send stay here until the customer replies."],
  booked: ["No bookings yet", "When a customer books you, the job and its chat show up here."],
  closed: ["Nothing closed yet", "Finished, declined and expired requests show up here."],
};
const icon = (d, extra = "") => `<svg viewBox="0 0 24 24" aria-hidden="true"${extra}><path d="${d}" /></svg>`;
const CHEV = icon("M9.5 6l6 6-6 6");
const LOCK = '<img src="/assets/business/f2/i-lock.svg" width="18" height="18" alt="" />';
const NOIMG = '<img src="/assets/business/f2/i-image.svg" width="22" height="22" alt="" />';

export function initRequests() {
  const $ = (s, root = document) => root.querySelector(s);
  const params = new URLSearchParams(location.search);
  const show = params.get("show") || "";
  if (show) loadFrame(show);

  const page = $("[data-rq]");
  const listEl = $("[data-list]");
  const talk = $("[data-talk]");
  const tabs = [...document.querySelectorAll("[data-tab]")];
  const toast = initToast();
  let all = conversations();
  let tab = "new";
  let current = null;
  let searching = false;
  let shots = []; // photos in the open conversation, for the viewer
  const inTab = (t) => all.filter((c) => c.tab === t && !c.hidden);
  const find = (id) => all.find((c) => c.id === id);

  /* ---------- the list ---------- */
  function row(c) {
    const side = searching ? TAB_NAMES[c.tab] : c.side;
    return `<li><button type="button" class="rq-row${c.unread ? " is-unread" : ""}" data-id="${c.id}"${c.id === current ? ' aria-current="true"' : ""}>
      <span class="rq-face" aria-hidden="true">${esc(c.initials)}</span>
      <span class="rq-row__copy">
        <span class="rq-row__top"><strong>${esc(c.first)}, ${esc(c.area)}</strong><span class="rq-row__side${c.soon && !searching ? " is-soon" : ""}">${esc(side)}</span></span>
        <span class="rq-row__job"><span>${esc(c.title)}</span>${c.unread ? '<i class="rq-dot"></i><span class="sr-only">New message</span>' : ""}</span>
      </span></button></li>`;
  }
  function drawList() {
    const words = $("[data-search-input]").value.trim().toLowerCase();
    const hits = searching ? (words ? all.filter((c) => c.area && !c.hidden && `${c.first}, ${c.area} ${c.title}`.toLowerCase().includes(words)) : []) : inTab(tab);
    listEl.innerHTML = hits.map(row).join("");
    $("[data-support]").innerHTML = `<button type="button" class="rq-row" data-id="support"${current === "support" ? ' aria-current="true"' : ""}>
      <span class="rq-face rq-face--navy" aria-hidden="true">H</span>
      <span class="rq-row__copy"><strong>Hilora support</strong><span class="rq-row__job">Help with a job or payment</span></span></button>`;
    tabs.forEach((t) => {
      const on = t.dataset.tab === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
    });
    const count = { new: inTab("new").length, booked: inTab("booked").filter((c) => c.soon).length };
    document.querySelectorAll("[data-count]").forEach((el) => {
      el.textContent = count[el.dataset.count];
      el.hidden = !count[el.dataset.count];
    });
    $("[data-panel]").setAttribute("aria-labelledby", `tab-${tab}`);
    const found = $("[data-found]");
    found.hidden = !searching;
    found.textContent = !words ? "Search every tab by name, area or job." : hits.length ? `${hits.length} ${hits.length === 1 ? "job" : "jobs"}` : `No jobs match “${words}”.`;
    renderCount();
  }

  /* ---------- the conversation ---------- */
  function shot(p, k) {
    const i = p.src ? shots.push(p) - 1 : -1;
    return `<li>${p.src ? `<button type="button" class="rq-shot" data-shot="${i}" aria-label="Open photo ${k + 1}: ${esc(p.alt)}"><img src="${p.src}" alt="" /></button>` : `<span class="rq-shot" role="img" aria-label="${esc(p.alt)}">${NOIMG}</span>`}</li>`;
  }
  const oneLine = (title, sub, amount, attrs, tag = "button") =>
    `<${tag} ${attrs} class="rq-card rq-card--line"><span><strong>${title}</strong><span>${esc(sub)}</span></span><b>${naira(amount)}</b>${CHEV}</${tag}>`;

  function card(it, c, i) {
    const b = c.booking;
    if (it.card === "quote") {
      const sub = `${it.quote.start}, takes ${it.quote.takes}`;
      if (it.light) return oneLine("Your quote", sub, it.quote.price, `type="button" data-quote="${i}"`);
      return `<button type="button" class="rq-card rq-card--quote" data-quote="${i}"><span class="rq-card__main"><span>Your quote</span><strong class="rq-big">${naira(it.quote.price)}</strong></span><span class="rq-card__stub">${esc(sub)}${CHEV}</span></button>`;
    }
    if (it.card === "book") {
      const s = slot(b);
      const other = clash(b);
      return `<div class="rq-card rq-card--pad"><h3>${esc(b.first)} wants to book you</h3>
        <div class="rq-when"><span class="rq-cal" aria-hidden="true"><i>${s.day}</i><b>${s.date}</b><small>${s.month}</small></span>
          <p><strong>${s.long}, ${s.time}</strong><span${other ? ' class="is-busy-day"' : ""}>${other ? icon("M12 8v5M12 16.2v.1M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z") + `${esc(other.first)}’s job is at ${other.startTime}` : icon("M5 12.5l4.5 4.5L19 7.5") + "You’re free that day"}</span></p></div>
        <div class="rq-card__acts"><button type="button" class="rq-cbtn rq-cbtn--line" data-decline-booking>Decline</button><button type="button" class="rq-cbtn" data-accept>Accept booking</button></div>
        <p class="rq-card__note">${esc(b.first)} has paid. Reply by ${esc(b.confirmBy)}.</p></div>`;
    }
    if (it.card === "booked")
      return `<div class="rq-card rq-card--map"><img src="/assets/business/f10/map.webp" width="340" height="103" alt="" /><div class="rq-card--pad"><h3>You’re booked for ${slot(b).long}</h3><p>${esc(c.where)}</p><a class="rq-cbtn" href="/business/booking.html?b=${b.id}">View booking</a></div></div>`;
    if (it.card === "done") {
      if (it.light) return oneLine("Job done", it.on, b.amount, `href="/business/booking.html?b=${b.id}"`, "a");
      return `<div class="rq-card rq-card--pad rq-card--done"><p>You’ll be paid</p><strong class="rq-big">${naira(b.amount)}</strong><p class="rq-soft">by ${esc(b.autoPay.split(",")[0])} at the latest</p><span class="rq-steps" aria-hidden="true"><i></i><i></i><i class="is-now"></i><i></i></span><p><b>${esc(b.first)} is checking the work</b></p></div>`;
    }
    return `<div class="rq-card rq-card--paid"><div class="rq-card__main"><span>You’ve been paid</span><strong class="rq-big">${naira(it.amount)}</strong><span class="rq-card__line">${esc(it.line)}</span></div>
      <div class="rq-card__stub"><dl><div><dt>Going to</dt><dd>${it.account ? `${esc(it.account.short)} •••• ${esc(it.account.last4)}` : "Add an account"}</dd></div><div><dt>${it.when[0]}</dt><dd>${esc(it.when[1])}</dd></div></dl><a class="rq-cbtn" href="/business/payouts.html?p=${b.id}">View payout</a></div></div>`;
  }

  function item(it, c, i) {
    if (it.day) return `<li class="rq-day">${esc(it.day)}</li>`;
    if (it.sys) return `<li class="rq-day">${esc(it.sys)}</li>`;
    const mine = it.mine;
    const body = it.card ? card(it, c, i)
      : mine ? `<div class="rq-bubble">${it.text ? `<p>${esc(it.text)}</p>` : ""}${it.photos?.length ? `<ul class="rq-shots" role="list">${it.photos.map(shot).join("")}</ul>` : ""}</div>`
      : `<p class="rq-bubble">${esc(it.text)}</p>${it.photos?.length ? `<ul class="rq-shots" role="list">${it.photos.map(shot).join("")}</ul>` : ""}`;
    const who = mine ? "You" : c.first;
    return `<li class="rq-msg${mine ? " rq-msg--mine" : ""}">${mine ? "" : `<span class="rq-face rq-face--sm${c.id === "support" ? " rq-face--navy" : ""}" aria-hidden="true">${esc(c.initials)}</span>`}
      <div class="rq-msg__body"><span class="sr-only">${esc(who)}:</span>${body}${it.time ? `<p class="rq-time">${esc(it.time)}</p>` : ""}</div></li>`;
  }

  function foot(c) {
    const f = c.foot;
    if (f.kind === "quote")
      return `<div class="rq-ask"><div><p class="rq-ask__title">What would you charge?</p><p>${esc(f.text)}</p></div><div class="rq-ask__acts"><button type="button" class="bz-btn bz-btn--danger" data-decline-request>Decline Request</button><button type="button" class="bz-btn bz-btn--primary bz-btn--quote" data-open-quote>Send a Quote <img src="/assets/business/f2/i-send.svg" width="18" height="18" alt="" /></button></div></div>`;
    if (f.kind === "note") return `<div class="rq-foot"><p class="rq-note">${f.lock ? LOCK : ""}${esc(f.text)}</p></div>`;
    return `<form class="rq-foot rq-write" data-write><ul class="rq-picked" role="list" data-picked hidden></ul>
      <label class="rq-attach"><img src="/assets/business/f2/i-attach.svg" width="20" height="20" alt="" /><span class="sr-only">Attach photos</span><input type="file" accept="image/*" multiple class="sr-only" data-attach /></label>
      <input class="rq-write__in" aria-label="Write a message to ${esc(c.first)}" placeholder="Write a message" autocomplete="off" maxlength="1000" data-say />
      <button type="submit" class="rq-send" aria-label="Send"><img src="/assets/business/f2/i-send-round.svg" width="20" height="20" alt="" /></button></form>`;
  }

  function drawTalk({ focus = false, rise = true } = {}) {
    const c = find(current);
    shots = [];
    picked = [];
    if (!c) {
      const [title, text] = EMPTY[tab];
      talk.innerHTML = `<div class="rq-none"><span aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 13.5h4.5l1 2.5h5l1-2.5H20" /></svg></span><h2>${title}</h2><p>${text}</p></div>`;
      page.classList.remove("is-open");
      page.classList.add("is-empty");
      return;
    }
    page.classList.remove("is-empty");
    const support = c.id === "support";
    const open = c.foot.kind === "write" && !support;
    const reported = loadHandled().reported.includes(c.id);
    const view = c.booking && (open || (c.tab === "closed" && c.booking.state !== "cancelled"));
    talk.innerHTML = `<header class="rq-head">
        <button type="button" class="rq-round rq-back" aria-label="Back to requests" data-back>${icon("M14.5 6l-6 6 6 6")}</button>
        <span class="rq-face rq-face--lg${support ? " rq-face--navy" : ""}" aria-hidden="true">${esc(c.initials)}</span>
        <div class="rq-head__who"><div><h2 tabindex="-1" data-name>${esc(c.first)}${support ? "" : `, ${esc(c.area)}`}</h2>${c.pill ? `<span class="rq-pill rq-pill--${c.pill[1]}">${esc(c.pill[0])}</span>` : ""}</div><p>${esc(c.title)}</p></div>
        ${support ? "" : `<div class="rq-head__acts">${reported ? '<span class="rq-reported">Reported</span>' : `<button type="button" class="rq-link" data-report>Report</button>`}${view ? `<a class="bz-btn bz-btn--primary" href="/business/booking.html?b=${c.id}">View booking</a>` : ""}</div>`}
      </header>
      ${c.facts ? `<ul class="rq-facts" role="list" aria-label="Booking details">
        <li><img src="/assets/business/f2/i-pay.svg" width="18" height="18" alt="" />${c.facts.money}</li><li><img src="/assets/business/f2/i-calendar.svg" width="18" height="18" alt="" />${esc(c.facts.date)}</li>
        ${c.facts.place ? `<li><img src="/assets/business/f3/i-loc.svg" width="18" height="18" alt="" />${esc(c.facts.place)}</li>` : ""}${c.facts.phone ? `<li><a href="tel:${c.facts.phone.replace(/\s/g, "")}"><img src="/assets/business/f3/i-call.svg" width="18" height="18" alt="" />${c.facts.phone}</a></li>` : ""}</ul>` : ""}
      <div class="rq-scroll" tabindex="0" role="region" aria-label="Messages" data-scroll><ol class="rq-msgs${c.foot.kind === "write" || c.foot.lock && c.tab === "closed" ? " is-low" : ""}" role="list">
        ${open ? `<li class="rq-day rq-safe">${LOCK}Keep payments on Hilora. We can’t protect jobs paid outside it.</li>` : ""}
        ${c.items.map((it, i) => item(it, c, i)).join("")}</ol></div>
      ${foot(c)}`;
    const box = $("[data-scroll]", talk);
    box.scrollTop = box.scrollHeight;
    if (focus) $("[data-name]", talk).focus({ preventScroll: true });
    if (rise && !reduce()) gsap.fromTo(box.firstElementChild, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }

  function open(id, { focus = phone(), rise = true, view = true } = {}) {
    current = id;
    if (find(id)?.unread) {
      const h = loadHandled();
      h.read.push(id);
      saveHandled(h);
      all = conversations();
    }
    page.classList.toggle("is-open", !!id && view);
    drawList();
    drawTalk({ focus, rise });
  }
  /* after something changed: work it all out again and open what comes next */
  function refresh(id, opts) {
    all = conversations();
    const c = find(id);
    if (c && c.tab in TAB_NAMES) tab = c.tab;
    open(c ? id : inTab(tab)[0]?.id ?? null, opts);
  }
  const pickRow = (e) => {
    const b = e.target.closest("[data-id]");
    if (!b) return;
    open(b.dataset.id);
    if (!phone()) document.querySelector(`.rq-list [data-id="${b.dataset.id}"]`)?.focus();
  };
  listEl.addEventListener("click", pickRow);
  $("[data-support]").addEventListener("click", pickRow);

  /* ---------- tabs ---------- */
  function setTab(next, focus) {
    tab = next;
    open(inTab(tab)[0]?.id ?? null, { focus: false, view: false });
    if (focus) tabs.find((t) => t.dataset.tab === tab).focus();
    if (!reduce()) gsap.fromTo(listEl.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.025, ease: "power2.out", clearProps: "all" });
  }
  tabs.forEach((t) => t.addEventListener("click", () => setTab(t.dataset.tab)));
  $("[data-tabs]").addEventListener("keydown", (e) => {
    const i = tabs.findIndex((t) => t.dataset.tab === tab);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setTab(tabs[(to + tabs.length) % tabs.length].dataset.tab, true);
  });

  /* ---------- J13-06e search, across the four tabs ---------- */
  function search(on) {
    searching = on;
    $("[data-search]").hidden = !on;
    $("[data-head]").hidden = $("[data-tabs]").hidden = on;
    $("[data-panel]").setAttribute("role", on ? "region" : "tabpanel");
    const input = $("[data-search-input]");
    if (on) input.focus();
    else {
      input.value = "";
      const t = find(current)?.tab;
      if (t in TAB_NAMES) tab = t; // stay on the job you found
    }
    drawList();
    if (!on) $("[data-search-open]").focus();
  }
  $("[data-search-open]").addEventListener("click", () => search(true));
  $("[data-search-close]").addEventListener("click", () => search(false));
  $("[data-search-input]").addEventListener("input", drawList);
  $("[data-search]").addEventListener("submit", (e) => e.preventDefault());
  $("[data-search]").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); search(false); } });

  /* ---------- everything you can press in a conversation ---------- */
  talk.addEventListener("click", (e) => {
    const on = (s) => e.target.closest(s);
    const c = find(current);
    if (on("[data-back]")) {
      page.classList.remove("is-open");
      document.querySelector(`.rq-list [data-id="${current}"]`)?.focus();
    } else if (on("[data-shot]")) openPhotos(shots, Number(on("[data-shot]").dataset.shot), c.title);
    else if (on("[data-quote]")) openSentQuote(c, c.items[on("[data-quote]").dataset.quote].quote);
    else if (on("[data-open-quote]")) openQuote();
    else if (on("[data-decline-request]")) declineRequest();
    else if (on("[data-accept]")) accept(on("[data-accept]"));
    else if (on("[data-decline-booking]")) askDecline(c);
    else if (on("[data-report]")) openReport(c);
    else if (on("[data-unpick]")) {
      picked.splice(Number(on("[data-unpick]").dataset.unpick), 1);
      drawPicked();
      ($("[data-unpick]", talk) || $("[data-say]", talk)).focus();
    }
  });

  /* ---------- writing ---------- */
  let picked = [];
  function drawPicked() {
    const ul = $("[data-picked]", talk);
    ul.hidden = !picked.length;
    ul.innerHTML = picked.map((src, i) => `<li><img src="${src}" alt="Photo ${i + 1}" /><button type="button" data-unpick="${i}" aria-label="Remove photo ${i + 1}">×</button></li>`).join("");
  }
  talk.addEventListener("change", async (e) => {
    if (!e.target.matches("[data-attach]")) return;
    const files = [...e.target.files].filter((f) => f.type.startsWith("image/")).slice(0, 6 - picked.length);
    e.target.value = "";
    const to = current;
    const made = (await Promise.all(files.map(small))).filter(Boolean);
    if (to !== current) return;
    picked.push(...made);
    drawPicked();
    $("[data-say]", talk).focus();
  });
  talk.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("[data-say]", talk);
    const text = input.value.trim();
    if (!text && !picked.length) {
      input.placeholder = "Write a message first";
      input.focus();
      return nudge([input]);
    }
    const h = loadHandled();
    (h.messages[current] ||= []).push({ text, time: clock(), ts: Date.now(), photos: picked.map((src, i) => ({ src, alt: `Your photo ${i + 1}` })) });
    saveHandled(h);
    all = conversations();
    open(current, { rise: false, focus: false });
    $("[data-say]", talk).focus();
    if (!reduce()) gsap.from(".rq-msgs > :last-child", { autoAlpha: 0, y: 12, duration: 0.35, ease: "power3.out", clearProps: "all" });
  });

  /* ---------- decline a request: moves to Closed, with Undo. Declines made while
     the toast is still up are gathered, so Undo brings every one of them back. ---------- */
  let undoable = [];
  function declineRequest() {
    const c = find(current);
    if (c?.tab !== "new") return;
    if ($(".bz-toast").hidden) undoable = [];
    undoable.push(c.id);
    const h = loadHandled();
    h.declined.unshift(c.id);
    saveHandled(h);
    const ids = [...undoable];
    refresh(null, { focus: true, view: false });
    if (phone()) (listEl.querySelector("button") || tabs[0]).focus();
    toast({
      title: ids.length > 1 ? `You declined ${ids.length} requests` : `You declined ${c.first}’s request`,
      text: "Moved to Closed.",
      above: talk.querySelector(".rq-ask"),
      undo: () => {
        const now = loadHandled();
        now.declined = now.declined.filter((id) => !ids.includes(id));
        saveHandled(now);
        undoable = [];
        refresh(ids[0], { focus: true });
      },
    });
  }

  /* ---------- accept or decline a booking ---------- */
  async function accept(btn) {
    if (needsPlan()) return (location.href = `/business/bookings.html?paywall=${current}`);
    if (btn.classList.contains("is-busy") || !(await askAccept(find(current).booking))) return;
    btn.classList.add("is-busy");
    const id = current;
    setTimeout(() => {
      saveBooking(id, { state: "confirmed", acceptedAt: clock(), acceptedTs: Date.now() });
      countFree(1);
      renderPlan();
      all = conversations();
      if (current !== id) return drawList();
      refresh(id, { focus: true, rise: false });
      if (!reduce()) gsap.from(".rq-card--map", { autoAlpha: 0, scale: 0.96, y: 10, duration: 0.45, ease: "power3.out", clearProps: "all" });
    }, reduce() ? 0 : 600);
  }
  const decDialog = document.getElementById("decline-dialog");
  function askDecline(c) {
    $("#dec-title").textContent = `Decline ${c.first}’s booking?`;
    $("#dec-text").textContent = `${c.first} gets the full ${naira(c.booking.amount)} back. You can’t undo this.`;
    openDialog(decDialog);
  }
  $("[data-decline-yes]").addEventListener("click", () => {
    const c = find(current);
    saveBooking(c.id, { state: "cancelled", reason: `You declined, so ${c.first} was refunded in full.` });
    fadeClose(decDialog, () => {
      refresh(null, { focus: true });
      toast({ title: `You declined ${c.first}’s booking`, text: `${c.first} gets ${naira(c.booking.amount)} back. Moved to Closed.` });
    });
  });

  /* ---------- J13-07e the quote you sent ---------- */
  const sentDialog = document.getElementById("sent-quote");
  function openSentQuote(c, quote) {
    $("#sq-title").textContent = `Your quote to ${c.first}`;
    $("[data-sq]").innerHTML = `<dl>${[["Price", naira(quote.price)], ["Can start", quote.start], ["Takes", quote.takes]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>${quote.note ? `<div class="rq-sq__note"><p>Your note</p><p>${esc(quote.note)}</p></div>` : ""}`;
    openDialog(sentDialog);
  }

  /* ---------- J13-19d report ---------- */
  const repDialog = document.getElementById("report-dialog");
  const repForm = $("form", repDialog);
  const repErr = $("#report-err");
  function openReport(c) {
    repForm.reset();
    repErr.hidden = true;
    $("#report-title").textContent = `Report ${c.first}`;
    $(".bz-input", repDialog).classList.remove("is-filled");
    openDialog(repDialog);
  }
  repForm.elements.more.addEventListener("input", (e) => e.target.closest(".bz-input").classList.toggle("is-filled", !!e.target.value));
  repForm.addEventListener("change", () => (repErr.hidden = true));
  repForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!repForm.elements.reason.value) {
      repErr.hidden = false;
      return repForm.elements.reason[0].focus();
    }
    const c = find(current);
    const h = loadHandled();
    h.reported.push(c.id);
    saveHandled(h);
    fadeClose(repDialog, () => {
      drawTalk({ focus: true, rise: false });
      toast({ title: "Report sent", text: `${c.first} won’t know you reported them.`, above: talk.querySelector(".rq-ask, .rq-foot") });
    });
  });

  function openDialog(d) {
    if (!d.dataset.ready) {
      d.dataset.ready = "1";
      d.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => fadeClose(d)));
      d.addEventListener("cancel", (e) => { e.preventDefault(); fadeClose(d); });
      d.addEventListener("click", (e) => { if (e.target === d) fadeClose(d); });
    }
    riseOpen(d);
    d.querySelector("[data-autofocus]").focus();
  }

  /* ---------- J13-07 your quote ---------- */
  const dialog = document.getElementById("quote-dialog");
  const form = dialog.querySelector("form");
  const price = form.elements.price;
  const note = form.elements.note;
  const noteBox = note.closest(".bz-qinput");
  const mirror = dialog.querySelector("[data-mirror]");
  const blocked = dialog.querySelector(".bz-blocked");
  const receive = dialog.querySelector("[data-receive]");
  const send = form.querySelector('[type="submit"]');
  fillDays(form.elements.start);
  function openQuote() {
    form.reset();
    form.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    updateNote();
    updateReceive(false);
    dialog.querySelector("[data-customer]").textContent = find(current).first;
    openDialog(dialog);
  }
  dialog.querySelector("[data-decline]").addEventListener("click", () => fadeClose(dialog, declineRequest));

  /* price: digits only, shown with commas; "You'll receive" follows it */
  price.addEventListener("input", () => {
    const digits = price.value.replace(/\D/g, "").slice(0, 9);
    price.value = digits ? Number(digits).toLocaleString("en-NG") : "";
    updateReceive(true);
  });
  function updateReceive(animate) {
    const show = price.value !== "";
    receive.querySelector("[data-amount]").textContent = price.value;
    if (show === !receive.hidden) return;
    receive.hidden = !show;
    if (show && animate && !reduce()) gsap.fromTo(receive, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }

  /* note: phone numbers are underlined in red and block sending */
  function updateNote() {
    const text = note.value;
    const hasPhone = new RegExp(PHONE.source).test(text);
    mirror.innerHTML = escapeHtml(text).replace(new RegExp(PHONE.source, "g"), (m) => `<mark>${m}</mark>`) + "\n";
    mirror.scrollTop = note.scrollTop;
    noteBox.classList.toggle("is-blocked", hasPhone);
    if (hasPhone === !blocked.hidden) return;
    blocked.hidden = !hasPhone;
    if (hasPhone && !reduce()) gsap.fromTo(blocked, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out", clearProps: "all" });
  }
  note.addEventListener("input", updateNote);
  note.addEventListener("scroll", () => (mirror.scrollTop = note.scrollTop));

  form.addEventListener("input", (e) => e.target.closest(".bz-qinput")?.classList.remove("is-invalid"));
  form.addEventListener("change", (e) => e.target.closest(".bz-qinput")?.classList.remove("is-invalid"));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (send.classList.contains("is-busy")) return;
    const bad = [price, form.elements.start, form.elements.takes].filter((el) => el.value.trim() === "");
    bad.forEach((el) => { el.closest(".bz-qinput").classList.add("is-invalid"); el.setAttribute("aria-invalid", "true"); });
    if (bad.length) return nudge(bad.map((el) => el.closest(".bz-qinput")), bad[0]);
    if (!blocked.hidden) return nudge([blocked], note);
    send.classList.add("is-busy");
    setTimeout(() => {
      send.classList.remove("is-busy");
      const id = current;
      const h = loadHandled();
      h.sent.unshift({ id, price: Number(price.value.replace(/\D/g, "")), start: form.elements.start.selectedOptions[0].text, takes: form.elements.takes.value.trim(), note: note.value.trim(), time: clock(), ts: Date.now() });
      saveHandled(h);
      /* J13-07b: it opens in Quoted, with the quote as the newest card */
      fadeClose(dialog, () => {
        refresh(id, { focus: true, rise: false });
        if (!reduce()) gsap.from(".rq-card--quote", { autoAlpha: 0, x: 24, duration: 0.45, ease: "power3.out", clearProps: "all" });
      });
    }, reduce() ? 0 : 700);
  });
  [price, form.elements.start, form.elements.takes].forEach((el) => el.addEventListener("input", () => el.removeAttribute("aria-invalid")));

  function nudge(els, focusEl) {
    focusEl?.focus();
    if (!reduce()) gsap.fromTo(els, { x: 0 }, { keyframes: { x: [-5, 5, -3, 3, 0] }, duration: 0.35, ease: "none", clearProps: "transform" });
  }

  /* ---------- where to start ---------- */
  const job = find(params.get("job") || START[show]?.job);
  if (job) {
    job.hidden = false;
    if (job.tab in TAB_NAMES) tab = job.tab;
  } else if (params.get("tab") in TAB_NAMES) tab = params.get("tab");
  else if (START[show]?.tab) tab = START[show].tab;
  open(job?.id ?? inTab(tab)[0]?.id ?? null, { focus: false, rise: false, view: !!job });
  if (show) {
    history.replaceState(null, "", location.pathname);
    startFrame();
  }
  previewPicker(FRAMES, show || (Object.keys(sessionStorage).some((k) => k === "hilora:requests" || k === "hilora:bookings") ? "" : "new"), (v) => (location.href = `/business/requests.html?show=${v}`), "bz-picker rq-picker");
  const picker = document.querySelector(".rq-picker");
  document.querySelector(".bz-side__free").before(picker);
  const pick = picker.querySelector("select");
  if (pick.selectedIndex < 0) pick.add(new Option("Your own changes", "", true, true), 0);

  function startFrame() {
    if (show.startsWith("quote-")) {
      openQuote();
      price.value = "18,000";
      form.elements.start.selectedIndex = 1;
      form.elements.takes.value = "1 day";
      note.value = `I’ll replace the socket and test the circuit before I leave.${show === "quote-phone" ? " Call me on 0803 412 7781 to discuss." : ""}`;
      updateNote();
      updateReceive(false);
    }
    if (show === "declined") declineRequest();
    if (show === "opened") openSentQuote(find("tobi"), find("tobi").items.at(-1).quote);
    if (show === "decline-booking") askDecline(find("kemi"));
    if (show === "report") openReport(find("tobi"));
    if (show === "search") {
      search(true);
      $("[data-search-input]").value = "socket";
      drawList();
    }
  }
}

/* ---------- prototype-only: the Figma frames ---------- */
const FRAMES = [
  ["New", [["new", "J13-06 New request"], ["quote-send", "J13-07 Send a quote"], ["quote-phone", "J13-07a Phone number blocked"], ["declined", "J13-06a Request declined"], ["none", "J13-06b No new requests"]]],
  ["Quoted", [["sent", "J13-07b Quote sent"], ["opened", "J13-07e Quote opened"]]],
  ["Booked", [["accept", "J13-07c Booking to accept"], ["busy", "J13-07f Already busy that day"], ["decline-booking", "J13-07d Decline a booking"], ["accepted", "J13-19 Booking accepted"], ["working", "J13-19a Job in progress"], ["check", "J13-19b Customer checks the work"], ["problem", "Filled in: problem reported"]]],
  ["Closed and more", [["paid", "J13-06c Done and paid"], ["not-chosen", "J13-06d Booked someone else"], ["search", "J13-06e Search"], ["support", "J13-19c Hilora support"], ["report", "J13-19d Report a customer"]]],
];
const START = {
  new: { tab: "new" }, sent: { job: "tobi" }, opened: { job: "tobi" }, accept: { job: "kemi" }, busy: { job: "kemi" }, "decline-booking": { job: "kemi" }, accepted: { job: "kemi" },
  working: { job: "funke" }, check: { job: "funke" }, problem: { job: "funke" }, paid: { job: "funke" }, "not-chosen": { job: "wale" }, support: { job: "support" },
};
function loadFrame(show) {
  ["hilora:requests", "hilora:bookings"].forEach((k) => sessionStorage.removeItem(k));
  const h = loadHandled();
  if (show === "none") h.declined = openRequests().map((r) => r.id);
  if (show === "sent" || show === "opened") h.sent = [{ id: "tobi", price: 18000, start: "Fri 20 Nov", takes: "1 day", note: "I’ll replace the socket and test the circuit before I leave.", time: "10:02am", ts: Date.now() }];
  if (["check", "paid", "problem"].includes(show)) h.read = ["segun"];
  saveHandled(h);
  if (show === "busy") saveBooking("kemi", { when: "Mon 23 Nov, 10am", dates: "Mon 23 Nov, from 10am", startDay: "Mon 23 Nov" });
  if (show === "accepted") saveBooking("kemi", { state: "confirmed", acceptedAt: "11:32am", acceptedTs: Date.now() });
  if (show === "check" || show === "paid") saveBooking("funke", FUNKE[show]);
  if (show === "problem") saveBooking("funke", { ...FUNKE.late, state: "problem", response: null });
}

/* a photo small enough to keep for the session */
async function small(file) {
  try {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 900 / Math.max(img.width, img.height));
    const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.75);
  } catch {
    return null;
  }
}

/* "Can start": the next 14 days from the prototype's today (Fri 20 Nov 2026),
   written like the design ("Thu 19 Nov") */
function fillDays(select) {
  select.add(new Option("", "", true, true));
  const d = new Date(2026, 10, 20);
  const pad = (n) => String(n).padStart(2, "0");
  for (let i = 0; i < 14; i++, d.setDate(d.getDate() + 1)) {
    const label = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
    select.add(new Option(label, `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`));
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function esc(s = "") {
  return escapeHtml(String(s));
}
