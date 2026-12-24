/**
 * Every conversation on the Requests page, worked out from the sample data, the
 * bookings and what was done this session. One per job, so a booking accepted or
 * finished anywhere on the contractor side shows here too.
 *
 *   { id, tab, first, area, initials, title, side, soon, unread, sort,
 *     pill: [text, tone], items, foot: { kind, text, lock }, booking, facts }
 *
 * items: { day } · { sys } · { text, photos, time, mine } · { card, time, … }
 * Cards: quote · book · booked · done · paid. Only the newest is navy; `light`
 * marks the older, one-line ones.
 */
import { NEW, QUOTED, CLOSED, BOOKED, SUPPORT, jobTalk } from "./requests-data.js";
import { loadHandled } from "./requests-state.js";
import { loadBookings, naira, OUTCOMES } from "./bookings-data.js";
import { payoutAccount } from "./payouts.js";

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const TODAY = "Fri 20 Nov";
const DAYS = { Sun: "Sunday", Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday" };
export const TAB_NAMES = { new: "New", quoted: "Quoted", booked: "Booked", closed: "Closed" };
const DONE_JOBS = 6; // finished jobs listed under Closed; any other opens by its link

const recent = (ts, time) => (Date.now() - ts < 120000 ? "Just now" : time);
const asked = (r) => [{ day: r.day }, { text: r.text, photos: r.photos, time: r.time }];
const quoteCard = (r, light) => ({ card: "quote", light, quote: r.quote, time: r.quote.time, mine: true });

/* "Tue 24 Nov, 10am" → parts for the calendar and the words */
export function slot(b) {
  const [, day, date, month] = b.when.match(/(\w{3}) (\d+)(?: to \w{3} \d+)? (\w{3})/) || [];
  return { day, date, month, long: DAYS[day], time: b.startTime, label: `${day} ${date} ${month}` };
}
/* "Flat 4B, 17 Marina View Road" without the area and city */
const street = (b) => (b.address || "").split(", ").filter((p) => p !== b.area && p !== "Lagos");

/* "Thu 19 Nov" → "Sun 15 Nov": completed jobs were asked for a few days earlier */
function daysBefore(label, n) {
  const m = label.match(/(\d+) (\w{3})/);
  if (!m) return label;
  const at = new Date(`${m[1]} ${m[2]} 2026`);
  at.setDate(at.getDate() - n);
  return `${at.toLocaleDateString("en-GB", { weekday: "short" })} ${at.getDate()} ${MONTHS[at.getMonth()]}`;
}
function plusWorkingDays(label, n) {
  const [, d, m] = label.match(/(\d+) (\w{3})/);
  const at = new Date(`${d} ${m} 2026`);
  while (n) {
    at.setDate(at.getDate() + 1);
    if (at.getDay() % 6) n--;
  }
  return `${at.toLocaleDateString("en-GB", { weekday: "short" })} ${at.getDate()} ${MONTHS[at.getMonth()]}`;
}

export function conversations() {
  const h = loadHandled();
  const all = loadBookings();
  const sentIds = new Map(h.sent.map((s) => [s.id, s]));
  const gone = new Set(h.declined);
  const list = [];

  NEW.forEach((r) => {
    if (sentIds.has(r.id) || gone.has(r.id)) return;
    list.push({ ...r, tab: "new", pill: [r.dueText, r.soon ? "red" : "plain"], items: asked(r), foot: { kind: "quote", text: `You can message ${r.first} after they book you.` } });
  });

  const waiting = (r) => ({ ...r, tab: "quoted", soon: false, pill: [`Waiting for ${r.first}`, "plain"], foot: { kind: "note", lock: true, text: `You can message ${r.first} after they book you.` } });
  h.sent.forEach((s) => {
    const r = NEW.find((x) => x.id === s.id);
    if (!r) return;
    const items = asked(r);
    if (r.day !== "Today") items.push({ day: "Today" });
    list.push({ ...waiting(r), side: recent(s.ts, s.time), items: [...items, quoteCard({ quote: s })] });
  });
  QUOTED.forEach((r) => list.push({ ...waiting(r), items: [...asked(r), quoteCard(r)] }));

  const closed = [];
  h.declined.forEach((id) => {
    const r = NEW.find((x) => x.id === id);
    if (r) closed.push({ ...r, tab: "closed", soon: false, side: "Declined", pill: ["Declined", "plain"], items: asked(r), foot: { kind: "note", text: "You declined this request today." } });
  });
  let done = 0;
  all.forEach((b) => {
    const c = fromBooking(b, h);
    if (c.tab === "booked") list.push(c);
    else {
      /* finished jobs stay reachable by link even when they aren't listed */
      const own = !!BOOKED[b.id];
      c.hidden = !own && b.state === "paid" && (b.payout === "failed" || done++ >= DONE_JOBS);
      closed.push(c);
    }
  });
  /* a later stage of one job is on show: the other bookings' "today" is now Friday */
  if (all.some((b) => b.today))
    list.filter((c) => c.booking && !c.booking.today).forEach((c) => {
      c.items.forEach((i) => i.day === "Today" ? (i.day = TODAY) : i.day === "Yesterday" && (i.day = "Thu 19 Nov"));
      if (/^\d.*m$/.test(c.side)) c.side = "Fri";
    });
  const first = closed.filter((c) => !c.booking || BOOKED[c.id]);
  const rest = closed.filter((c) => c.booking && !BOOKED[c.id]);
  const ended = CLOSED.map((r) => ({ ...r, tab: "closed", pill: [r.side, "plain"], items: [...asked(r), ...(r.quote ? [quoteCard(r, true)] : [])], foot: { kind: "note", text: r.why } }));
  list.push(...first, ...ended, ...rest);

  list.push({ id: "support", tab: "support", first: "Hilora support", initials: "H", title: "Help with a job or payment", items: [...SUPPORT, ...said("support", h)], foot: { kind: "write" } });
  return list;
}

/* messages written on this page, under "Today" */
function said(id, h) {
  const own = (h.messages[id] || []).map((m) => ({ ...m, mine: true }));
  return own.length && id === "support" ? [{ day: "Today" }, ...own] : own;
}

function fromBooking(b, h) {
  const talk = BOOKED[b.id] || { ...jobTalk(b), day: daysBefore(b.when, 4) };
  const has = (...s) => s.includes(b.state);
  const conv = { id: b.id, first: b.first, area: b.area, initials: b.initials, title: b.title, booking: b, items: [] };
  const { items } = conv;

  /* 1. how it started */
  if (talk.text) items.push({ day: talk.day }, { text: talk.text, time: talk.time }, quoteCard(talk, true));
  if (b.state === "needs") {
    items.push({ day: "Today" }, { card: "book", time: talk.bookedAt });
    return Object.assign(conv, {
      tab: "booked", soon: true, side: `Accept by ${b.confirmBy.slice(0, 3)}`, pill: [`${b.first} booked you`, "red"],
      foot: { kind: "note", lock: true, text: `You can message ${b.first} after you accept.` },
    });
  }
  if (b.state === "cancelled") {
    const mine = b.reason.startsWith("You declined");
    return Object.assign(conv, {
      tab: "closed", side: mine ? "Declined" : "Cancelled", pill: [mine ? "Declined" : "Cancelled", "plain"],
      foot: { kind: "note", text: mine ? `You declined this booking. ${b.first} got ${naira(b.amount)} back.` : b.reason },
    });
  }
  const live = !!BOOKED[b.id];
  if (has("confirmed")) items.push({ day: talk.bookedDay || "Today" }, { card: "booked", time: talk.bookedDay ? talk.bookedAt : b.acceptedAt || "" });
  else if (live) items.push({ sys: `You accepted the booking on ${talk.accepted || talk.bookedDay || TODAY}` });
  if (live) items.push(...(talk.talk || []));

  /* 2. updates, messages and "done", in the order they happened */
  const happened = [];
  const add = (when, item, ts = 0) => {
    let [day, time] = when.split(", ");
    if (day === "Today" && b.today) day = TODAY; // a later stage: "today" has moved on
    else if (day === (b.today || TODAY)) day = "Today";
    happened.push({ day, ts, item: { time: time || "", ...item } });
  };
  b.updates.forEach((u) => {
    add(u.when, { mine: true, text: u.text, photos: u.shots || Array.from({ length: u.photos || 0 }, (_, k) => ({ alt: `Photo ${k + 1} from your update` })) }, u.ts);
  });
  (b.chat || []).forEach((m) => add(m.when, m));
  if (has("check", "problem", "paid", "resolved") && (live || b.state === "paid")) {
    const when = b.markedAt || b.paidOn;
    add(when, { card: "done", light: b.state !== "check", mine: true, on: when.split(", ")[0] }, b.markedTs || 0);
  }
  (b.after || []).forEach((m) => add(m.when, m));
  if (has("problem", "resolved") && b.report) add(b.report.at, { text: `${b.report.reason}. ${b.report.text}`, photos: b.report.shots });
  if (has("problem", "resolved") && b.response?.msg) add(b.response.at || `${TODAY}, `, { mine: true, text: b.response.msg, photos: b.response.shots || [] });
  said(b.id, h).forEach((m) => add(`Today, ${m.time}`, m, m.ts));
  if (b.today) happened.filter((x) => x.ts).forEach((x) => (x.day = "Today"));
  let day = [...items].reverse().find((i) => i.day)?.day;
  if (live && !has("confirmed")) day = null;
  happened.map((x, i) => [x, i]).sort(([a, i], [c, j]) => a.ts - c.ts || i - j).forEach(([x]) => {
    if (x.day !== day) items.push({ day: (day = x.day) });
    items.push(x.item);
  });

  const lastTimed = happened.length ? happened.reduce((a, c) => (c.ts >= a.ts ? c : a)) : null;
  const last = [...items].reverse().find((i) => i.time);
  const side = b.state === "confirmed" && b.acceptedTs && !lastTimed ? recent(b.acceptedTs, b.acceptedAt)
    : lastTimed?.ts ? recent(lastTimed.ts, last.time) : last?.time || "Today";

  /* 3. finished */
  if (has("paid", "resolved")) {
    const o = b.state === "resolved" ? OUTCOMES[b.outcome] : null;
    const back = o ? o.refund ?? b.response?.amount ?? 20000 : 0;
    const all = back >= b.amount;
    if (all) items.push({ sys: `Hilora refunded ${b.first} ${naira(b.amount)}` });
    else {
      const sentOn = (b.paidAt || b.paidOn || "").split(",")[0];
      const onWay = o || b.payout === "way";
      items.push({
        card: "paid", amount: b.amount - back, time: b.paidAt || (o ? "Fri 27 Nov" : `${b.paidOn}, 5:30pm`),
        line: back ? `${b.first} got ${naira(back)} back` : o?.hilora ? "Hilora checked the work" : `${b.first} approved your work`,
        when: onWay ? ["Arrives by", o ? o.pay : plusWorkingDays(sentOn, 2)] : ["Arrived on", b.paidOn], account: payoutAccount(),
      });
    }
    return Object.assign(conv, { tab: "closed", side: all ? "Refunded" : "Done", pill: all ? ["Refunded", "plain"] : ["Done", "green"], foot: { kind: "note", lock: true, text: "This job is done, so the chat is closed." } });
  }

  /* 4. booked and open */
  const r = b.response;
  const pill = {
    confirmed: () => [`Booked for ${slot(b).label}`, "green"],
    working: () => [`Day ${b.day} of ${b.days}`, "green"],
    check: () => [`${b.first} is checking the work`, "plain"],
    problem: () => (!r ? [`${b.first} reported a problem`, "red"] : [{ fix: `Return visit ${r.date}`, refund: "Refund offered", disagree: "Hilora is deciding" }[r.kind], "plain"]),
  }[b.state]();
  const at = street(b);
  conv.facts = {
    money: `${naira(b.amount)} ${b.state === "problem" ? "on hold" : "held for you"}`,
    date: b.when.includes(" to ") ? b.when.replace(/[A-Z][a-z]{2} (?=\d)/g, "") : b.when.replace("Starts ", ""),
    place: at[at.length - 1], phone: b.phone,
  };
  conv.where = [b.startTime, ...at].filter(Boolean).join(", ");
  return Object.assign(conv, { tab: "booked", side, pill, unread: !!talk.unread && b.state === "confirmed" && !h.read.includes(b.id), foot: { kind: "write" } });
}

/** Another job already accepted for the same day, for the booking card's warning. */
export function clash(b) {
  const day = slot(b).label;
  return loadBookings().find((x) => x.id !== b.id && x.state === "confirmed" && slot(x).label === day);
}
