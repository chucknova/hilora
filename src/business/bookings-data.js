/**
 * Bookings for J13-08 (list) and J13-09 / J13-10 / J13-10b (detail).
 *
 * The three "Upcoming and active" bookings and Funke's detail are the design's
 * own. The Completed (46) and Cancelled (2) tabs, and the details of the other
 * bookings, have no frames, so they are sample data in the same style (the
 * user asked for gaps to be filled, 2026-12-08).
 *
 * state: needs (waiting for you to accept) · confirmed · working ·
 *        check (customer checking) · paid · cancelled ·
 *        problem (customer reported a problem; b.response once you reply) ·
 *        resolved (b.outcome: fixed · agreed · kept · partial · refunded)
 * Changes you make (accept, decline, updates, mark as done) are kept in
 * sessionStorage so the list and the detail page agree.
 * An update's photos are `shots` [{ src, alt }]; `photos` is how many there were.
 */
import { REWIRE } from "../market/photos.js";
import { loadPlan } from "./plan.js";

const ACTIVE = [
  {
    id: "kemi", state: "needs", title: "Fault finding in an office", first: "Kemi", name: "Kemi Bello", short: "Kemi B.", initials: "KB",
    she: "she", her: "her", area: "Lagos Island", address: "Flat 4B, 17 Marina View Road, Lagos Island, Lagos", phone: "0802 555 0143",
    when: "Tue 24 Nov, 10am", dates: "Tue 24 Nov, from 10am", startDay: "Tue 24 Nov", place: "office", startTime: "10am", amount: 10000, ref: "HB-2611-0422",
    confirmBy: "Sun 22 Nov, 4:10pm", at: 24,
  },
  {
    id: "funke", state: "working", title: "Full rewire of a 3-bedroom flat", first: "Funke", name: "Funke Adebayo", short: "Funke A.", initials: "FA",
    she: "she", her: "her", area: "Yaba", address: "14 Akinola Street, Yaba, Lagos", phone: "0803 441 2290",
    when: "Thu 19 to Sat 21 Nov", dates: "Thu 19 to Sat 21 Nov, from 8am", day: 2, days: 3, ends: "Sat 21 Nov", amount: 185000, ref: "HB-2611-0418", at: 19,
    startDay: "Thursday", startTime: "8am",
    updates: [
      { text: "Old wiring is out and the walls are opened up for the new cables. No surprises so far.", when: "Thu 19 Nov, 1:05pm", photos: 2, shots: [REWIRE.site[0], REWIRE.site[2]] },
      { text: "Cables run in the kitchen and bedroom 1. We’ve swept up and the power is safe to use tonight.", when: "Thu 19 Nov, 5:15pm", photos: 1, shots: [REWIRE.site[4]] },
      { text: "First fix done in all three bedrooms and the kitchen. New board is mounted. Sockets and lights tomorrow.", when: "Today, 4:40pm", photos: 3, shots: [REWIRE.site[1], REWIRE.site[5], REWIRE.site[3]] },
    ],
    /* J14-04 / J14-05: what Funke reports once the job is marked as done */
    report: {
      at: "Mon 23 Nov, 10:05am", replyBy: "Wed 25 Nov, 5pm", reason: "The work isn’t done properly",
      text: "Two sockets in bedroom 2 don’t work and the board cover is loose.",
      shots: [
        { src: "/assets/market/work/electrician-1576446470.webp", alt: "The new board with its cover off" },
        { src: "/assets/market/work/electrician-1601462904.webp", alt: "Cables showing behind a socket in bedroom 2" },
      ],
    },
  },
  {
    id: "segun", state: "confirmed", title: "Distribution board upgrade", first: "Segun", name: "Segun Ogunleye", short: "Segun O.", initials: "SO",
    she: "he", her: "his", area: "Surulere", address: "7 Bode Thomas Street, Surulere, Lagos", phone: "0809 218 7745",
    when: "Starts Mon 23 Nov, 9am", dates: "Mon 23 Nov, from 9am", startDay: "Monday", startTime: "9am", amount: 48000, ref: "HB-2611-0409", at: 23,
  },
];

/* J13-11b and 11c: December, when the free booking comes back once a month */
const DECEMBER = [
  {
    id: "tolu", state: "needs", title: "Ceiling fan installation", first: "Tolu", name: "Tolu Adeniyi", short: "Tolu A.", initials: "TA",
    she: "they", her: "their", area: "Ikeja", address: "22 Allen Close, Ikeja, Lagos", phone: "0805 730 1186",
    when: "Thu 10 Dec, 9am", dates: "Thu 10 Dec, from 9am", startDay: "Thursday", startTime: "9am", amount: 18000, ref: "HB-2612-0436", confirmBy: "Tue 8 Dec, 2:30pm", at: 40,
  },
  {
    id: "bola", state: "needs", title: "Kitchen socket replacement", first: "Bola", name: "Bola Fashola", short: "Bola F.", initials: "BF",
    she: "they", her: "their", area: "Yaba", address: "9 Harvey Road, Yaba, Lagos", phone: "0816 402 5538",
    when: "Fri 18 Dec, 11am", dates: "Fri 18 Dec, from 11am", startDay: "Friday", startTime: "11am", amount: 22000, ref: "HB-2612-0451", confirmBy: "Wed 16 Dec, 6:20pm", at: 48,
  },
];
const december = () => ({ dec: DECEMBER.slice(0, 1), late: [...DECEMBER] })[loadPlan().month] || [];

/* 46 completed jobs: a mix of the trade's usual work across the four areas.
   Ratings follow the 38 reviews (34 five-star, 3 four-star, 1 three-star);
   8 customers left none. c1's payout is on its way; c4's payout failed (Payouts). */
const NO_REVIEW = new Set([5, 11, 17, 23, 29, 35, 41, 45]);
const FOUR = new Set([3, 15, 27]);
const THREE = 9;
const PEOPLE = [
  ["Chidi", "Eze", "he", "his"], ["Bisi", "Adeyemi", "she", "her"], ["Tunde", "Ojo", "he", "his"], ["Aisha", "Bello", "she", "her"],
  ["Emeka", "Nwosu", "he", "his"], ["Ifeoma", "Okafor", "she", "her"], ["Yemi", "Alabi", "they", "their"], ["Halima", "Musa", "she", "her"],
  ["Femi", "Bankole", "he", "his"], ["Ngozi", "Eze", "she", "her"], ["Rotimi", "Ade", "he", "his"], ["Lola", "Akin", "she", "her"],
];
const JOBS = [
  ["Install ceiling fans in 3 rooms", 45000], ["Replace 12 ceiling lights with LED", 38000], ["Fix tripping breaker", 25000],
  ["Install inverter and changeover", 95000], ["Earthing check and report", 30000], ["Move sockets for kitchen remodel", 60000],
  ["Install security lights and sensor", 52000], ["Rewire a shop", 140000], ["Install 4 wall sockets", 22000],
  ["Fault finding, no power in 2 rooms", 18000], ["Generator changeover switch", 35000],
];
const AREAS = ["Yaba", "Surulere", "Ebute-Metta", "Lagos Island"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function completed() {
  const out = [];
  /* walk back from Thu 19 Nov 2026, one job every two or three days */
  const d = new Date(2026, 10, 19);
  for (let i = 0; i < 46; i++) {
    const [first, last, she, her] = PEOPLE[(i * 5) % PEOPLE.length];
    const [title, amount] = JOBS[(i * 7) % JOBS.length];
    const area = AREAS[(i * 3) % AREAS.length];
    const date = `${WEEK[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`;
    out.push({
      id: `c${i + 1}`, state: "paid", title, first, name: `${first} ${last}`, short: `${first} ${last[0]}.`, initials: first[0] + last[0],
      she, her, area, when: date, dates: date, paidOn: date, amount, ref: `HB-${String(2600 - i * 7).padStart(4, "0")}-${String(400 - i * 3).padStart(4, "0")}`,
      rating: NO_REVIEW.has(i) ? null : i === THREE ? 3 : FOUR.has(i) ? 4 : 5, at: -i,
      payout: i === 0 ? "way" : i === 3 ? "failed" : "paid", updates: [{ text: "All done and tested. Thank you for booking.", when: date, photos: 0 }],
    });
    d.setDate(d.getDate() - (i % 2 ? 3 : 2));
  }
  return out;
}

const CANCELLED = [
  { id: "x1", state: "cancelled", title: "Install outdoor socket", first: "Musa", name: "Musa Ibrahim", short: "Musa I.", initials: "MI", she: "he", her: "his", area: "Ebute-Metta", when: "Fri 13 Nov", dates: "Fri 13 Nov", amount: 15000, ref: "HB-2611-0377", reason: "Musa cancelled before the job started. He was refunded in full.", at: -3 },
  { id: "x2", state: "cancelled", title: "Doorbell and intercom wiring", first: "Ada", name: "Ada Nwachukwu", short: "Ada N.", initials: "AN", she: "she", her: "her", area: "Yaba", when: "Mon 2 Nov", dates: "Mon 2 Nov", amount: 28000, ref: "HB-2611-0301", reason: "You didn’t accept in time, so Ada was refunded in full.", at: -9 },
];

/* J14-05a to 05e. refund: what went back to the customer (null = what you offered) */
export const OUTCOMES = {
  fixed: { on: "Tue 24 Nov", hilora: false, refund: 0, pay: "Fri 27 Nov" },
  agreed: { on: "Tue 24 Nov", hilora: false, refund: null, pay: "Fri 27 Nov" },
  kept: { on: "Fri 27 Nov", hilora: true, refund: 0, pay: "Tue 1 Dec",
    found: "Your photos from Sat 21 Nov show both sockets working and the board cover fixed in place. That matches the work Funke booked." },
  partial: { on: "Fri 27 Nov", hilora: true, refund: 25000, pay: "Tue 1 Dec",
    found: "Most of the rewire was done as agreed. The two sockets in bedroom 2 still needed rework, and ₦25,000 covers that." },
  refunded: { on: "Fri 27 Nov", hilora: true, refund: 185000, pay: null,
    found: "The photos don’t show the sockets working or the board cover fixed, so we couldn’t confirm the job was done as agreed." },
};

/* Funke's job at later stages, for the "Preview state" pickers. today: the day
   that stage is seen on; chat and after: what was said around "done". */
const DONE = {
  markedAt: "Sat 21 Nov, 5:10pm", autoPay: "Mon 23 Nov, 5:10pm", markedTs: null, today: "Sat 21 Nov", paidAt: null,
  chat: null,
  updates: [...ACTIVE.find((b) => b.id === "funke").updates, { text: "All sockets and switches fitted and tested. The test certificate is attached.", when: "Sat 21 Nov, 5:10pm", photos: 3, shots: REWIRE.final.slice(0, 3) }],
  after: [{ text: "Thank you! I’ll look around this evening.", when: "Sat 21 Nov, 5:22pm" }],
};
export const FUNKE = {
  working: { state: "working", today: null, chat: null, updates: undefined, after: null, markedAt: null, markedTs: null },
  check: { state: "check", ...DONE },
  late: { ...DONE, today: "Mon 23 Nov" },
  paid: { state: "paid", ...DONE, today: "Sun 22 Nov", payout: "way", paidOn: "Sun 22 Nov", paidAt: "Sun 22 Nov, 9:05am" },
};

/** What went back to the customer once a problem was settled. */
export const refundOf = (b) => OUTCOMES[b.outcome].refund ?? b.response?.amount ?? 20000;

export const naira = (n) => "₦" + Number(n).toLocaleString("en-NG");

const KEY = "hilora:bookings";
/* every booking, with this session's changes applied */
export function loadBookings() {
  const all = [...december().reverse(), ...ACTIVE, ...completed(), ...CANCELLED].map((b) => ({ ...b, updates: [...(b.updates || [])] }));
  let changes = {};
  try {
    changes = JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {}
  return all.map((b) => ({ ...b, ...(changes[b.id] || {}) }));
}
export function saveBooking(id, patch) {
  let changes = {};
  try {
    changes = JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {}
  changes[id] = { ...(changes[id] || {}), ...patch };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(changes));
  } catch {
    /* too many photos for the browser to keep: save the rest without them */
    changes[id].updates = changes[id].updates?.map(({ shots, ...u }) => u);
    if (changes[id].response) delete changes[id].response.shots;
    sessionStorage.setItem(KEY, JSON.stringify(changes));
  }
}

/* the time now, on the prototype's today (Fri 20 Nov 2026) */
export function today(real = new Date()) {
  return new Date(2026, 10, 20, real.getHours(), real.getMinutes());
}
/* "Fri 20 Nov, 12:40pm" */
export function stamp(d = today()) {
  const h = d.getHours() % 12 || 12;
  return `${WEEK[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}, ${h}:${String(d.getMinutes()).padStart(2, "0")}${d.getHours() < 12 ? "am" : "pm"}`;
}
export function clock(d = new Date()) {
  const h = d.getHours() % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, "0")}${d.getHours() < 12 ? "am" : "pm"}`;
}

/* which tab a booking belongs to */
export const tabOf = (b) => {
  if (b.state === "resolved") return b.outcome === "refunded" ? "cancelled" : "completed";
  return b.state === "paid" ? "completed" : b.state === "cancelled" ? "cancelled" : "active";
};

