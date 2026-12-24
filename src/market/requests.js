/**
 * QUOTE REQUESTS — everything known about a job before it is booked.
 *
 * One place for the sample requests (data.js JOBS) and the ones sent from the
 * quote dialog (quote-request.js), so My jobs, the request page, checkout and
 * messages always show the same job, people and prices.
 *
 *   requestFor(id)        the request: title, words, dates, photos, who was asked
 *   quoteOf(id, person)   that contractor's quote. Sample ones are in data.js; the
 *                         rest are worked out from their own guide prices, so a
 *                         request you send yourself gets sensible quotes too
 *   quotesIn(id)          how many have come in (kept for the tab)
 *   bookedWith(id)        who was booked and paid, if anyone
 *   dropped(id)           did the customer cancel it?
 */
import { TRADES, byId, plural } from "./contractors.js";
import { hash } from "./people.js";
import { JOBS, QUOTES, naira } from "./data.js";
import { sentRequests, saveRequests } from "./quote-request.js";

const read = (k, or) => { try { return JSON.parse(sessionStorage.getItem(k)) ?? or; } catch { return or; } };
const write = (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} };
const own = (id) => sentRequests().find((r) => r.id === id && r.people);
const photo = (f, i) => ({ src: `/assets/market/work/${f}.webp`, alt: `Your photo ${i + 1}` });
const day = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

export function requestFor(id) {
  const base = Object.hasOwn(JOBS, id) && JOBS[id];
  if (base) return { id, ...base, status: dropped(id) ? "cancelled" : base.status || "open", photos: base.photos.map(photo) };
  const r = own(id);
  if (!r) return null;
  return {
    id, title: r.title, short: r.title, tradeId: r.trade, trade: r.trade ? TRADES[r.trade].plural : "contractors",
    address: `${r.street}, ${r.area}`, area: r.area, text: r.text, sent: "today", own: true,
    need: r.from ? `Needed ${r.to ? `${day(r.from)} to ${day(r.to)}` : `from ${day(r.from)}`}` : "Needed as soon as possible",
    by: r.from ? "Choose a quote before then" : "Within 2 days from today",
    photos: (r.photos || []).map((src, i) => ({ src, alt: `Your photo ${i + 1}` })),
    /* the first quote comes a few seconds after you open the request */
    quotes: r.people.map((p, i) => [p, 5 + i * 6]), status: r.cancelled ? "cancelled" : "open",
  };
}

/* ---------- quotes ---------- */
const NOTES = [
  (p) => `The price covers labour and my transport to you. I’ll confirm any materials before I buy them.`,
  (p) => `I’ve done this kind of job ${Math.max(6, Math.round(p.jobs / 4))} times. The price is fixed unless the job changes.`,
  (p) => `I can bring everything I need. Send me a message if you’d like to change the time.`,
];
const TAKES = { electrician: "1 day", plumber: "3 hours", ac: "3 hours", painter: "2 days", carpenter: "2 days", generator: "2 hours", tiler: "3 days", mechanic: "Half a day", surveyor: "2 days", doctor: "1 hour", qhse: "1 day" };
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
/* "Mon to Fri" is 5, "Tue and Thu" is 2, anything unclear is 5 */
function daysIn(text = "") {
  const found = (text.toLowerCase().match(/mon|tue|wed|thu|fri|sat|sun/g) || []).map((d) => DAYS.indexOf(d));
  if (found.length === 2 && /to|-|–/.test(text)) return ((found[1] - found[0] + 7) % 7) + 1;
  return new Set(found).size || 5;
}

export function quoteOf(id, personId) {
  const p = byId(personId);
  if (!p) return null;
  const { name, business, area, jobs, rating, reviews, photo } = p;
  const who = { name, business, area, jobs, rating, reviews, photo };
  const base = Object.hasOwn(JOBS, id) && JOBS[id];
  if (base?.offers) return base.offers[personId] ? { ...who, ...base.offers[personId] } : null;
  if (base) return QUOTES[personId]?.price ? QUOTES[personId] : null;
  const r = own(id);
  if (!r) return null;
  const h = hash(`${id}${personId}`);
  const soon = p.available === "today";
  const start = r.from ? day(r.from) : soon ? "Tomorrow" : "Mon 23 Nov";
  const at = soon ? "10am" : "9am";
  const when = { start, startTime: `${start === "Tomorrow" ? "Sat 21 Nov" : start}, ${at}`, startRank: r.from ? h % 3 : soon ? 0 : 2 };
  if (p.trade === "nanny") {
    const livesIn = r.live === "in";
    const fee = p.fees.find((f) => (livesIn ? /month/ : /day/).test(f.per)) || p.fees[0];
    const days = livesIn ? 1 : daysIn(r.days);
    return { ...who, ...when, price: fee.price * days, takes: livesIn ? "First month" : `First week, ${days} day${days === 1 ? "" : "s"}`, takesLabel: "It covers", note: `I’ve looked after children for ${p.years} years. Happy to meet your family before I start.` };
  }
  /* the guide price whose name shares most words with the request, give or take 15% */
  const words = `${r.title} ${r.text}`.toLowerCase();
  const score = (f) => `${f.title} ${f.desc}`.toLowerCase().split(/\W+/).filter((w) => w.length > 3 && words.includes(w.slice(0, 5))).length;
  const priced = p.fees.filter((f) => !/per square/i.test(f.desc));
  const fee = priced.reduce((a, b) => (score(b) > score(a) ? b : a), priced[0]);
  return { ...who, ...when, price: Math.max(1000, Math.round((fee.price * (0.88 + (h % 28) / 100)) / 500) * 500), takes: TAKES[p.trade] || "1 day", note: NOTES[h % NOTES.length](p) };
}

/* ---------- where a request has got to ---------- */
export function quotesIn(id) {
  const saved = read("hilora:quotes-in", {})[id];
  const r = requestFor(id);
  if (!r) return 0;
  return Math.min(saved ?? r.quotes.filter(([, wait]) => wait === 0).length, r.quotes.filter(([, wait]) => wait !== null).length);
}
export const saveQuotesIn = (id, n) => write("hilora:quotes-in", { ...read("hilora:quotes-in", {}), [id]: n });
export const cheapest = (id) => Math.min(...requestFor(id).quotes.slice(0, quotesIn(id)).map(([p]) => quoteOf(id, p).price));

export function bookedWith(id) {
  let who = null;
  try { who = sessionStorage.getItem(`hilora:booked-${id}`); } catch {}
  return who && id !== "rewire" && quoteOf(id, who) ? who : null;
}

export const dropped = (id) => !!read("hilora:dropped", {})[id] || !!sentRequests().find((r) => r.id === id)?.cancelled;
export function drop(id) {
  write("hilora:dropped", { ...read("hilora:dropped", {}), [id]: true });
  saveRequests(sentRequests().map((r) => (r.id === id ? { ...r, cancelled: true } : r)));
}
export const againHref = (r) => `/contractors/results.html?trade=${r.tradeId || "electrician"}`;

/* ---------- the card on My jobs ---------- */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const page = (id) => `/contractors/quotes.html?job=${id}`;

/** What My jobs says about a request that isn't booked yet. */
export function requestCard(id, extra = {}) {
  const r = requestFor(id);
  const n = quotesIn(id);
  const total = r.quotes.length;
  const what = r.tradeId ? TRADES[r.tradeId].label : "Contractors";
  const card = {
    id, title: esc(r.title), href: page(id), request: true, faces: r.quotes.map(([p]) => byId(p).photo), money: "Not paid yet",
    meta: `${what} · Requested ${r.sent} · ${esc(r.area)}`, ...extra,
  };
  if (r.status === "cancelled")
    return { ...card, tab: "past", pill: { text: "Cancelled", tone: "muted" }, money: "Nothing paid", meta: "Request cancelled today",
      text: n ? "You cancelled this request without booking anyone." : "You cancelled this request before any quotes came in.", actions: [{ text: "Request again", href: againHref(r), kind: "outline" }] };
  if (r.status === "expired") return card; // its words are in jobs-data.js
  if (n)
    return { ...card, tab: "ongoing", stage: 1, pill: { text: "Needs you", tone: "needs" },
      text: `${n === total ? (n === 1 ? "Your quote is in" : `All ${n} quotes are in`) : `${n} of ${total} quotes in`}, ${n === 1 ? "at" : "from"} ${naira(cheapest(id))}. ${n === 1 ? "Take a look and book if you’re happy." : "Compare them and pick one."}`,
      actions: [{ text: n === 1 ? "View quote" : "Compare quotes", href: page(id), kind: "primary" }] };
  const asked = r.tradeId ? plural(r.tradeId, total) : total === 1 ? "contractor" : "contractors";
  return { ...card, tab: "ongoing", stage: 0,
    text: `Sent to ${total} ${asked}. Most reply within ${r.own ? "24 hours" : "a few hours"}. We’ll text you when a quote comes in.`,
    actions: [{ text: "Cancel request", act: "cancel-request", kind: "danger" }, { text: "View request", href: page(id), kind: "outline" }] };
}
