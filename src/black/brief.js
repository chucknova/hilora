/**
 * J15-06 Brief (the page for one search), 06a to 06e (its states) and 06g (all updates side panel).
 *
 * ?id=BLK-2611-007 (default). The state follows what the account has done: a sent brief is "received",
 * a quote is "quoted" until accepted ("payment"), a payment marked sent is "confirming", a cleared one is
 * "searching", then "delivered" and "hired"; a declined quote is "declined".
 * Preview flags (CFO only): ?state=received|payment|searching|day5|overdue|delivered|hired|declined, ?paid shows
 * the "Payment received" banner, ?updates opens the side panel, ?rate opens "How did we do?" (&fill fills it).
 * J15-08 day5: day 5 of 7, on track. J15-09 overdue (also what the CFO shows once account.late is set):
 * day 8, red meter, blue banner, ₦2,900,000 credited. J15-11 a candidate marked as hired closes the search.
 */
import { loadAccount, saveAccount } from "./account.js";
import { QUOTES, LEADS, TODAY, BRIEFS, amounts, money, money2, due as dueOf, fmtDate } from "./data.js";
import { findBrief } from "./brief-state.js";
import { DETAIL, shortDay, weekShort, stampOf, clock, longOf, medOf, isoDay, addWorkdays, addDays } from "./brief-data.js";
import { esc, toast, addPicker } from "./shell.js";

const $ = (s, r = document) => r.querySelector(s);
const CFO = "BLK-2611-007";
const ORDER = ["received", "quoted", "payment", "searching", "delivered", "hired"];
const PREVIEW = [...ORDER, "declined", "confirming", "day5", "overdue"];
const LATE_CREDIT = "₦2,900,000";

const ICON = {
  check: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M4.5 9.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  chev: '<svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><path d="M8.5 5l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevd: '<svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><path d="M5 8.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  chevs: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M7 4l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  send: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M3 3.5l12 5.5-12 5.5V10.5l6-1.5-6-1.5V3.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M9 1.8l2.2 4.7 5.1.6-3.8 3.5 1 5.1L9 13.2l-4.5 2.5 1-5.1-3.8-3.5 5.1-.6L9 1.8z" fill="currentColor"/></svg>',
  plus: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M9 3.5v11M3.5 9h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  dl: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M9 2.5v8M5.5 7.5L9 11l3.5-3.5M3 14.5h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  map: '<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M1.5 3l3.5-1.5 4 1.5 3.5-1.5v9.5L9 12.5 5 11l-3.5 1.5V3zM5 1.5V11M9 3v9.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>',
  list: '<svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M1.5 3.5l1.2 1.2 2-2M1.5 9l1.2 1.2 2-2M7 4h5.5M7 9.5h5.5" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

/* ---------- which state is this brief in ---------- */
function resolve(id, q) {
  const acc = loadAccount();
  const view = findBrief(id, acc);
  if (!view) return null;
  const base = [...(acc.sent || []), ...BRIEFS].find((b) => b.id === id) || view;
  const qs = acc.quote?.[id];
  const pay = acc.pay?.[id];
  let state;
  if (qs?.declined !== undefined) state = "declined";
  else if (pay && base.step < 3) state = pay.state === "paid" ? "searching" : "confirming";
  else if (qs?.accepted && base.step < 2) state = "payment";
  else state = ORDER[Math.min(base.step, 5)];
  const hire = acc.hire?.[id];
  if (hire && state !== "declined") state = "hired";
  if (id === CFO && acc.late && state === "searching") state = "overdue";
  const flag = id === CFO ? q.get("state") : null;
  const preview = flag && PREVIEW.includes(flag) ? flag : null;
  return { acc, view, base, state: preview || state, preview: !!preview, pay: preview || base.step >= 3 ? null : pay, qs: preview ? null : qs, hire: preview ? null : hire };
}

/* ---------- build everything the page shows for a state ---------- */
function build(r, showBanner) {
  const { view: b, base, acc } = r;
  const state = r.state;
  const S = state === "day5" || state === "overdue" ? "searching" : state; // how the steps and the card read
  const late = state === "overdue";
  const lead = LEADS[b.lead];
  const cfg = DETAIL[b.id] || {};
  const quote = QUOTES[b.id];
  const fresh = !!base.sentOn; // a brief sent in this session
  const dates = { ...(cfg.dates || {}) };
  if (fresh) Object.assign(dates, { brief: base.sentOn });
  const payIso = r.pay?.at ? isoDay(new Date(r.pay.at)) : isoDay(TODAY);
  for (const k of ["pay", "search"]) if (dates[k] === "@pay") dates[k] = payIso;
  const level = b.level;

  /* money */
  const total = quote ? money(amounts(quote, quote.cur).total, quote.cur) : "";
  const paidAmt = cfg.money?.amount || (quote && r.pay ? (() => { const d = dueOf(quote, r.pay.credit); return Number.isInteger(d.due) ? money(d.due, quote.cur) : money2(d.due, quote.cur); })() : total);
  const inv = cfg.money?.invoice || `INV-${b.id}`;
  const paidOn = cfg.money?.paidOn || weekShort(payIso);

  /* the clock */
  const paidNow = !!r.pay && S === "searching";
  const day = paidNow ? 1 : state === "day5" ? 5 : late ? 8 : cfg.day || 1;
  const dueDate = paidNow || !cfg.due ? addDays(payIso, 7) : late ? new Date(2026, 11, 14) : fmtDate(cfg.due);

  /* updates visible in this state, newest first */
  let ups = (cfg.updates || []).filter((u) => u.st.includes(state)).map((u) => ({ ...u, when: new Date(u.at === "@pay" ? (r.pay?.at || TODAY.toISOString()) : u.at) }));
  if (fresh) ups = [{ when: new Date(TODAY), text: `Thanks for the brief, Kemi. I’ll call you by ${longOf(addWorkdays(base.sentOn, 3))} to go through it.`, st: ["received"] }];
  if (state === "declined" && !ups.some((u) => u.st.includes("declined") && u.st.length === 1)) {
    ups.push({ when: new Date(TODAY), text: `Understood, Kemi. If things change, I can re-quote within a day.`, st: ["declined"] });
  }
  if (r.hire) {
    ups = ups.filter((u) => !/Congratulations on hiring/.test(u.text));
    ups.push({ when: new Date(TODAY.getTime() + 60000), text: `Congratulations on hiring ${r.hire.name}. I’ll check in with you both after the first month.`, st: ["hired"] });
  }
  ups.sort((a, c) => c.when - a.when);

  /* steps */
  const cur = { received: 1, quoted: 1, payment: 2, confirming: 2, searching: 3, delivered: 4, hired: 5, declined: 1 }[S];
  const quoteDue = cfg.quoteWhen || `Due ${shortDay(isoDay(addWorkdays(dates.brief, 3)))}`;
  const declinedOn = S === "declined" ? shortDay(r.qs?.declined !== undefined ? isoDay(TODAY) : cfg.decline?.on || isoDay(TODAY)) : "";
  const known = (i) => ({
    0: dates.brief && shortDay(dates.brief),
    1: dates.quote && shortDay(dates.quote),
    2: dates.pay && shortDay(dates.pay),
    3: dates.search && shortDay(dates.search),
    4: dates.delivered && shortDay(dates.delivered),
  }[i]);
  const steps = ["Brief", "Quote", "Payment", "Search", "Shortlist"].map((label, i) => {
    let kind = i < cur ? "done" : i === cur ? "now" : "todo";
    if (S === "hired") kind = "done";
    let date = "";
    let tone = "";
    if (S === "declined" && i === 1) { kind = "bad"; label = "Declined"; date = declinedOn; tone = "bad"; }
    else if (kind === "done" || kind === "now") date = known(i) || "";
    if (kind === "now") {
      if (i === 1 && state === "received") { date = quoteDue; tone = "due"; }
      if (i === 1 && state === "quoted") date = quote ? `Valid to ${shortDay(quote.validUntil)}` : "";
      if (i === 2) { date = state === "confirming" ? "Confirming" : "Due now"; tone = "due"; }
    }
    if (kind === "todo" && i === 4 && S === "searching") { date = `Due ${shortDay(isoDay(dueDate))}`; tone = "due"; }
    return { label, kind, date, tone, n: i + 1 };
  });

  /* heading, sentence, actions */
  const H = { tone: "", actions: [] };
  const sub = (tail) => `${b.id}  ·  ${level} search  ·  ${tail}`;
  const Q = `/black/quote.html?id=${encodeURIComponent(b.id)}`;
  const P = `/black/pay.html?id=${encodeURIComponent(b.id)}`;
  const MSG = `/black/messages.html?id=${encodeURIComponent(b.id)}`;
  let money_;
  let updatesLink = true;
  switch (S) {
    case "received":
      H.h = "Quote on the way";
      H.p = `${lead.first} will call you by ${cfg.callBy && !fresh ? cfg.callBy : longOf(addWorkdays(dates.brief, 3))}, then send a fixed quote.`;
      H.actions = [{ label: `Message ${lead.first}`, href: MSG, kind: "line" }];
      H.sub = sub(`Received ${weekShort(dates.brief)}`); updatesLink = false;
      money_ = { t: "Nothing to pay yet", s: "You pay once you accept a quote", parked: true };
      break;
    case "quoted":
      H.h = "Quote ready";
      H.p = `${lead.first} sent a fixed quote. It’s valid until ${longOf(fmtDate(quote.validUntil))}.`;
      H.actions = [{ label: "Review quote", href: Q, kind: "dark" }];
      H.sub = sub(`Received ${weekShort(dates.brief)}`); updatesLink = false;
      money_ = { t: `${total} quote`, s: `Valid until ${longOf(fmtDate(quote.validUntil))}  ·  review it`, href: Q };
      break;
    case "payment":
      H.h = "Waiting for payment";
      H.p = `Pay ${total || paidAmt} to start your seven-day search. The clock starts once it clears.`;
      H.actions = [{ label: "Review quote", href: Q, kind: "dark" }, { label: "Download invoice", icon: "dl", kind: "line", parked: true }];
      H.sub = sub(`Quote accepted ${cfg.acceptedOn || weekShort(isoDay(TODAY))}`);
      money_ = { t: `${total || paidAmt} due`, s: `Invoice ${inv}  ·  pay now`, href: P };
      break;
    case "confirming":
      H.h = "Confirming your payment";
      H.p = `We’re confirming your ${r.pay?.via === "wire" ? "wire" : "transfer"}. Your seven-day search starts as soon as it clears.`;
      H.actions = [{ label: "Payment details", href: P, kind: "dark" }];
      H.sub = sub(`Payment marked as sent ${weekShort(isoDay(TODAY))}`);
      money_ = { t: `${total || paidAmt} being confirmed`, s: `Invoice ${inv}`, href: P };
      break;
    case "searching":
      H.h = late ? "Overdue: day 8" : "Searching";
      H.p = late ? `New date: ${longOf(dueDate)}. ${LATE_CREDIT} credited to your account.` : state === "day5" ? `Day 5 of 7. You’re on track for ${longOf(dueDate)}.` : `Day ${day} of 7. Your shortlist is due ${longOf(dueDate)}.`;
      H.sub = sub(`Paid ${longOf(fmtDate(dates.pay))}`);
      H.meter = day; H.late = late; H.day5 = state === "day5";
      H.stats = cfg.stats || (paidNow ? `Mapping the market. The numbers appear here as ${lead.first} approaches people.` : "");
      money_ = late ? { t: `${paidAmt} paid`, s: `${LATE_CREDIT} credit applied Thu 10 Dec`, href: "/black/invoices.html?black=late" } : { t: `${paidAmt} paid`, s: `${paidOn}  ·  Invoice ${inv}`, parked: true };
      break;
    case "delivered":
      H.h = "Shortlist delivered";
      H.p = `Delivered on day ${cfg.deliveredDay || "6 of 7"}, ${longOf(fmtDate(dates.delivered))}. ${cfg.candidates || 4} candidates, each referenced and willing to be considered.`;
      H.actions = [{ label: "Review shortlist", href: `/black/shortlist.html?id=${encodeURIComponent(b.id)}`, kind: "dark" }];
      H.sub = "";
      money_ = { t: `${paidAmt} paid`, s: `${paidOn}  ·  Invoice ${inv}`, parked: true };
      break;
    case "hired": {
      const h = r.hire ? { name: r.hire.name, starts: longOf(fmtDate(r.hire.start)), who: r.hire.who } : cfg.hire || { name: "your hire", starts: "" };
      if (r.hire) dates.closed = isoDay(TODAY);
      H.h = "Closed: hired";
      H.p = `You hired ${h.name}. ${h.who || h.name.split(" ")[0]} ${h.past ? "started" : "starts"} on ${h.starts}.`;
      const rated = acc.rating?.[b.id];
      H.actions = rated?.stars ? [{ raw: `<span class="bk-btn bk-btn--done bk-rated">${ICON.star}Rated ${rated.stars} of 5</span>` }] : [{ label: "Rate this search", icon: "star", kind: "line", rate: true }];
      H.sub = sub(`Closed ${medOf(fmtDate(dates.closed))}`);
      money_ = { t: `${paidAmt} paid`, s: `${paidOn}  ·  Invoice ${inv}`, parked: true };
      break;
    }
    case "declined": {
      const why = r.qs?.declined ?? cfg.decline?.reason ?? "";
      const reason = why ? why.charAt(0).toLowerCase() + why.slice(1) : "";
      H.h = "Quote declined"; H.tone = "bad";
      H.p = reason ? `Reason: ${reason}. You weren’t charged.` : "You weren’t charged.";
      H.actions = [{ label: "Request a briefing", icon: "plus", href: "/black/briefs.html?new", kind: "line" }];
      H.sub = sub(`Declined ${medOf(r.qs ? TODAY : fmtDate(cfg.decline?.on || isoDay(TODAY)))}`); updatesLink = false;
      money_ = { t: "Nothing to pay", s: "You declined the quote", parked: true };
      break;
    }
  }

  /* the "Payment received" banner (V2): only straight after paying, or ?paid in a preview */
  let banner = null;
  if (S === "searching" && !late && state !== "day5" && showBanner) {
    if (r.pay) banner = { amt: paidAmt, stamp: stampOf(new Date(r.pay.at)) };
    else if (b.id === CFO) banner = { amt: paidAmt, stamp: cfg.money.paidStamp };
    if (banner) banner.due = longOf(dueDate);
  }

  let wide = null;
  if (late) wide = { t: "We missed the seven-day deadline. ₦2,900,000 is credited to your account.", s: `That’s 20% of the search fee. ${lead.first} is still searching.` };

  return { b, lead, cfg, state, S, steps, H, wide, money: money_, updates: ups, updatesLink, banner, rows: cfg.rows || fieldsRows(base), summary: cfg.summary || fieldsSummary(base) };
}

/* a brief sent from the form carries its answers in fields */
function fieldsRows(b) {
  const f = b.fields || {};
  return [["Location", f.location || b.location], ["Salary band", f.salary], ["Confidentiality", b.level], ["Replacement", f.replacement === "yes" ? "Yes" : f.replacement === "no" ? "No" : ""], ["Needed by", f.deadline ? longDate(f.deadline) : ""]].filter(([, v]) => v);
}
function fieldsSummary(b) { return fieldsRows(b).filter(([k]) => ["Location", "Salary band", "Confidentiality"].includes(k)).map(([, v]) => v).join(" · "); }
function longDate(iso) { const d = fmtDate(iso); return `${d.getDate()} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getMonth()]} ${d.getFullYear()}`; }

/* ---------- render ---------- */
const act = (a) => {
  if (a.raw) return a.raw;
  const cls = `bk-btn ${a.kind === "line" ? "bk-btn--line" : ""}`;
  const inner = `${a.icon ? ICON[a.icon] : ""}${esc(a.label)}`;
  if (a.rate) return `<button type="button" class="${cls}" data-open-rate>${inner}</button>`;
  if (a.parked) return `<button type="button" class="${cls}" data-parked>${inner}</button>`;
  return `<a class="${cls}" href="${a.href}">${inner}</a>`;
};
const linkCard = (c, ex = "") => {
  const body = `<span class="bk-lcard__t"><strong>${esc(c.t)}</strong><span>${esc(c.s)}</span></span>${ICON.chev}`;
  return c.href ? `<a class="bk-card bk-lcard${ex}" href="${c.href}">${body}</a>` : `<a class="bk-card bk-lcard${ex}" href="#" data-parked>${body}</a>`;
};
const stamp = (d) => stampOf(d);

function render(v) {
  const { H, lead, steps } = v;
  document.title = `${v.b.title} · HILORA BLACK`;
  $("[data-title]").textContent = v.b.title;
  const sub = $("[data-sub]");
  sub.textContent = H.sub; sub.hidden = !H.sub;

  const track = steps.map((s, i) => {
    const c = s.kind === "done" ? `<span class="bk-dot bk-dot--done">${ICON.check}</span>` : s.kind === "bad" ? `<span class="bk-dot bk-dot--bad">${ICON.x}</span>` : `<span class="bk-dot bk-dot--${s.kind}">${s.n}</span>`;
    const line = i < 4 ? `<span class="bk-line${s.kind === "done" ? " is-on" : ""}"></span>` : "";
    return c + line;
  }).join("");
  const labels = steps.map((s) => `<li class="is-${s.kind}"><span class="bk-trk__l">${esc(s.label)}</span>${s.date ? `<span class="bk-trk__d${s.tone ? ` is-${s.tone}` : ""}">${esc(s.date)}</span>` : ""}</li>`).join("");
  const meter = H.meter ? `<div class="bk-meter${H.late ? " is-late" : H.day5 ? " is-warm" : ""}" role="img" aria-label="${H.late ? `Overdue: working day ${H.meter}, the shortlist is late` : `Working day ${H.meter} of 7`}">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<span class="${n < H.meter ? "is-done" : n === H.meter ? "is-now" : ""}"></span>`).join("")}</div>${H.stats ? `<p class="bk-stats">${esc(H.stats)}</p>` : ""}` : "";
  const latest = v.updates[0];
  const chip = (c) => c ? (c.kind === "list" ? `<a class="bk-chip" href="/black/shortlist.html?id=${encodeURIComponent(v.b.id)}">${ICON.list}${esc(c.label)}</a>` : `<button type="button" class="bk-chip" data-parked>${ICON.map}${esc(c.label)}</button>`) : "";

  $("[data-wide]").innerHTML = v.wide ? `<div class="bk-late" role="status"><svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="#0d0d5e" stroke-width="3"/><path d="M18 9v9.5l6 3.5" fill="none" stroke="#0d0d5e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><p><strong>${esc(v.wide.t)}</strong><span>${esc(v.wide.s)}</span></p></div>` : "";
  $("[data-banner]").innerHTML = v.banner ? `<div class="bk-banner" role="status"><span class="bk-banner__ic" aria-hidden="true">${ICON.check}</span><div class="bk-banner__t"><strong>Payment received. Your search has started.</strong><span>${esc(v.banner.amt)} cleared ${esc(v.banner.stamp)}. Your shortlist is due ${esc(v.banner.due)}.</span></div><button type="button" class="bk-btn bk-btn--ghost bk-banner__dl" data-parked>Download receipt</button><button type="button" class="bk-banner__x" aria-label="Dismiss" data-close-banner><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>` : "";

  $("[data-status]").innerHTML = `
    <div class="bk-leadrow"><span class="bk-lavatar" aria-hidden="true">${lead.initials}</span><p>${esc(lead.name)}  ·  ${esc(lead.title)}</p></div>
    <div class="bk-state"><h2 class="${H.tone === "bad" ? "is-bad" : ""}" tabindex="-1" data-state-h>${esc(H.h)}</h2><p>${esc(H.p)}</p></div>
    ${meter}
    <div class="bk-trk"><div class="bk-trk__row" aria-hidden="true">${track}</div><ol class="bk-trk__labels" aria-label="Progress">${labels}</ol></div>
    ${H.actions.length ? `<div class="bk-acts">${H.actions.map(act).join("")}</div>` : ""}
    ${v.updatesLink && v.updates.length > 1 ? `<button type="button" class="bk-allup" data-open-updates aria-haspopup="dialog">View all updates (${v.updates.length})${ICON.chevs}</button>` : ""}`;

  $("[data-latest]").innerHTML = latest ? `
    <h2>Latest from ${esc(lead.first)}</h2>
    <div class="bk-latest">
      <span class="bk-avatar2" aria-hidden="true">${lead.initials}</span>
      <div class="bk-latest__c">
        <p class="bk-meta"><strong>${esc(lead.first)}</strong><span>· ${esc(stamp(latest.when))}</span><span class="bk-pill bk-pill--latest">Latest</span></p>
        <p class="bk-latest__t">${esc(latest.text)}</p>
        ${chip(latest.chip)}
        ${replyForm("rf-main", lead)}
      </div>
    </div>` : "";

  $("[data-more]").innerHTML = `
    <section class="bk-card bk-acc">
      <button type="button" class="bk-acc__btn" aria-expanded="false" aria-controls="bk-details" data-details>
        <span class="bk-lcard__t"><strong>Brief details</strong><span data-details-sum>${esc(v.summary)}</span></span>${ICON.chevd}
      </button>
      <dl class="bk-acc__rows" id="bk-details" hidden>${v.rows.map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${esc(x)}</dd></div>`).join("")}</dl>
    </section>
    ${linkCard(v.money)}
    ${linkCard({ t: "Need help with something?", s: `Message ${lead.first}, or pause the search`, href: `/black/messages.html?id=${encodeURIComponent(v.b.id)}` })}`;

  /* the side panel */
  $("#bk-updates [data-panel-sub]").textContent = `${v.b.title}  ·  ${v.b.id}`;
  $("#bk-updates [data-panel-title]").textContent = `Updates from ${lead.first}`;
  const byDay = [];
  v.updates.forEach((u) => { const k = longOf(u.when); (byDay.find((g) => g[0] === k) || (byDay[byDay.length] = [k, []]))[1].push(u); });
  $("#bk-updates [data-panel-list]").innerHTML = byDay.map(([k, list]) => `<section class="bk-day"><h3>${esc(k)}</h3>${list.map((u) => `<article class="bk-upd"><span class="bk-avatar2 bk-avatar2--sm" aria-hidden="true">${lead.initials}</span><div><p class="bk-meta"><strong>${esc(lead.first)}</strong><span>· ${esc(clock(u.when))}</span></p><p class="bk-upd__t">${esc(u.text)}</p>${chip(u.chip)}</div></article>`).join("")}</section>`).join("");
  $("#bk-updates [data-panel-reply]").innerHTML = replyForm("rf-panel", lead);
}

const replyForm = (id, lead) => `<form class="bk-reply" data-reply novalidate><label class="sr-only" for="${id}">Reply to ${esc(lead.first)}</label><input id="${id}" class="bk-reply__in" type="text" placeholder="Reply to ${esc(lead.first)}" autocomplete="off" aria-describedby="${id}-err" /><button type="submit" class="bk-reply__go" aria-label="Send reply">${ICON.send}</button><p class="bk-err" id="${id}-err" hidden>Write a message to send</p></form>`;

/* ---------- init ---------- */
export function initBrief() {
  const q = new URLSearchParams(location.search);
  const id = q.get("id") || CFO;
  const r = resolve(id, q);
  const preview = q.get("state") || "";
  if (!r) { location.replace("/black/briefs.html"); return; }
  const v = build(r, q.has("paid"));
  render(v);
  $("[data-back-link]").href = "/black/briefs.html";

  /* details accordion */
  $("[data-more]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-details]");
    if (!b) return;
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open));
    $("#bk-details").hidden = !open;
    b.closest(".bk-acc").classList.toggle("is-open", open);
  });

  /* banner */
  document.addEventListener("click", (e) => { if (e.target.closest("[data-close-banner]")) $("[data-banner]").innerHTML = ""; });
  if (q.has("paid") && v.state === "searching") history.replaceState(null, "", location.pathname + `?id=${encodeURIComponent(id)}`);

  /* side panel */
  const dlg = $("#bk-updates");
  let opener = null;
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-open-updates]");
    if (t) { opener = t; dlg.showModal(); dlg.querySelector("[data-close-panel]").focus(); }
    if (e.target.closest("[data-close-panel]")) dlg.close();
  });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => opener?.focus());

  /* replies: saved as a message in the conversation with the search lead */
  document.addEventListener("submit", (e) => {
    const f = e.target.closest("[data-reply]");
    if (!f) return;
    e.preventDefault();
    const input = f.querySelector("input");
    const err = f.querySelector(".bk-err");
    const text = input.value.trim();
    if (!text) { err.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
    const acc = loadAccount();
    const mine = acc.msgs?.[id] || [];
    const at = new Date(TODAY.getTime() + (mine.length + 1) * 60000).toISOString();
    saveAccount({ msgs: { ...(acc.msgs || {}), [id]: [...mine, { at, text }] } });
    input.value = ""; err.hidden = true; input.removeAttribute("aria-invalid");
    toast({ title: "Message sent", text: `${v.lead.first} will reply within a working day.` });
  });
  document.addEventListener("input", (e) => { const i = e.target.closest(".bk-reply__in"); if (i && i.value.trim()) { i.closest("form").querySelector(".bk-err").hidden = true; i.removeAttribute("aria-invalid"); } });

  if (q.has("updates") && v.updates.length > 1) dlg.showModal();

  /* J15-11b "How did we do?" */
  const rate = $("#bk-rate");
  const stars = [...rate.querySelectorAll('input[name="stars"]')];
  const paintStars = () => {
    const n = Number(stars.find((i) => i.checked)?.value || 0);
    rate.querySelectorAll(".bk-star").forEach((l, i) => l.classList.toggle("is-on", i < n));
  };
  function openRate(fill) {
    $("[data-rate-intro]", rate).textContent = `Your search for a ${v.b.title} is closed. A quick rating helps us improve HILORA BLACK.`;
    stars.forEach((i) => (i.checked = fill && i.value === "4"));
    $("#rate-text").value = fill ? "Faster first call would have helped." : "";
    $("#rate-err").hidden = true; paintStars();
    rate.showModal(); (stars.find((i) => i.checked) || stars[0]).focus();
  }
  rate.addEventListener("change", () => { paintStars(); $("#rate-err").hidden = true; });
  rate.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", () => rate.close()));
  rate.addEventListener("click", (e) => { if (e.target === rate) rate.close(); });
  document.addEventListener("click", (e) => { if (e.target.closest("[data-open-rate]")) openRate(false); });
  $("[data-skip-rate]").addEventListener("click", () => { const a = loadAccount(); saveAccount({ rating: { ...(a.rating || {}), [id]: { skipped: true } } }); rate.close(); });
  $("[data-rate-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const n = Number(stars.find((i) => i.checked)?.value || 0);
    if (!n) { $("#rate-err").hidden = false; stars[0].focus(); return; }
    const a = loadAccount();
    saveAccount({ rating: { ...(a.rating || {}), [id]: { stars: n, text: $("#rate-text").value.trim() } } });
    rate.close();
    $("[data-status] .bk-acts").innerHTML = `<span class="bk-btn bk-btn--done bk-rated">${ICON.star}Rated ${n} of 5</span>`;
    toast({ title: "Thanks for your feedback", text: "It goes to the HILORA BLACK team." });
  });
  if (q.has("rate") && v.state === "hired") { openRate(q.has("fill")); history.replaceState(null, "", location.pathname + `?id=${encodeURIComponent(id)}${preview ? `&state=${preview}` : ""}`); }

  const c = `/black/brief.html?black=default&id=${CFO}`;
  addPicker([
    ["searching", "J15-06 Searching", `${c}`],
    ["day5", "J15-08 Day 5 · on track", `${c}&state=day5`],
    ["overdue", "J15-09 Deadline missed and credit", `${c}&state=overdue`],
    ["paid", "Payment received banner", `${c}&paid`],
    ["received", "J15-06a Quote on the way", `${c}&state=received`],
    ["payment", "J15-06b Waiting for payment", `${c}&state=payment`],
    ["delivered", "J15-06c Shortlist delivered", `${c}&state=delivered`],
    ["hired", "J15-06d Closed: hired", `${c}&state=hired`],
    ["rate", "J15-11b Rate the search", `${c}&state=hired&rate&fill`],
    ["declined", "J15-06e Quote declined", `${c}&state=declined`],
    ["updates", "J15-06g All updates", `${c}&updates`],
    ["ghana", "Country Manager, Ghana (quote ready)", "/black/brief.html?black=default&id=BLK-2611-011"],
  ], id !== CFO ? "ghana" : q.has("rate") ? "rate" : q.has("updates") ? "updates" : q.has("paid") ? "paid" : v.state);
}
