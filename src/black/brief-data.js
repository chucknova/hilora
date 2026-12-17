/**
 * Brief page (J15-06) and Messages (J15-06f) sample data.
 * The CFO brief carries Figma's exact words. The other three sample briefs and any brief the client sends
 * get the same shapes with their own dates, so every state of every brief reads the same way.
 * Weekdays are checked for 2026: 26 Nov Thu, 27 Nov Fri, 30 Nov Mon, 1 Dec Tue, 2 Dec Wed, 8 Dec Tue.
 */
import { TODAY, fmtLong, fmtDate } from "./data.js";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const shortDay = (iso) => { const d = fmtDate(iso); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const weekShort = (iso) => { const d = fmtDate(iso); return `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}`; };
export const clock = (d) => { const h = d.getHours(); return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}${h < 12 ? "am" : "pm"}`; };
export const stampOf = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}, ${clock(d)}`;
export const longOf = (d) => fmtLong(d);
/** "Wed 2 December" (Figma uses this on the declined and closed subtitles) */
export const medOf = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][d.getMonth()]}`;
export const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function addWorkdays(iso, n) {
  const d = fmtDate(iso);
  while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) n--; }
  return d;
}
export const addDays = (iso, n) => { const d = fmtDate(iso); d.setDate(d.getDate() + n); return d; };

/** A message from the search lead. st = the states in which it is visible. at "@pay" = when the client paid. */
const u = (at, text, st, chip) => ({ at, text, st, chip });
const ALL_PAID = ["searching", "day5", "overdue", "delivered", "hired"];

export const DETAIL = {
  "BLK-2611-007": {
    dates: { brief: "2026-11-27", quote: "2026-11-30", pay: "2026-11-30", search: "2026-12-01", delivered: "2026-12-08", closed: "2026-12-18" },
    acceptedOn: "Tue 1 Dec",
    rows: [["Location", "Apapa, Lagos"], ["Salary band", "₦120m to ₦160m"], ["Confidentiality", "Discreet"], ["Replacement", "Yes"], ["Needed by", "1 March 2027"]],
    summary: "Apapa, Lagos · ₦120m to ₦160m · Discreet",
    money: { amount: "₦15,587,500", invoice: "INV-BLK-2611-007", paidOn: "Mon 30 Nov", paidStamp: "Mon 30 Nov, 11:02am", invoiceDate: "2026-12-01" },
    day: 3, due: "2026-12-09", stats: "11 approached · 4 interested · 3 being referenced",
    candidates: 4, deliveredDay: "6 of 7",
    hire: { name: "Olumide Bakare", starts: "Monday 1 February 2027", who: "He" },
    decline: { reason: "the budget changed", on: "2026-12-02" },
    quoteWhen: "Due 2 Dec", callBy: "Wednesday 2 December",
    updates: [
      u("2026-11-27T15:05", "Thanks for the brief, Kemi. I’ll call you on Monday morning to go through it.", ["received", "payment", "confirming", "declined"]),
      u("2026-11-30T09:30", "Good call this morning. I’m sending your fixed quote now.", ["payment", "confirming", "declined"]),
      u("2026-11-30T10:10", "Your quote is ready: ₦14,500,000 plus VAT, valid until Friday 4 December.", ["payment", "confirming", "declined"]),
      u("2026-12-01T09:50", "Thanks for accepting. Once your transfer clears, I’ll start the market map the same day.", ["payment", "confirming"]),
      u("2026-11-30T11:30", "Payment’s through, so we’re on day 1. I’m starting the market map today.", ALL_PAID),
      u("2026-12-01T10:15", "Kick-off call done. I have what I need on the team and the debt refinancing.", ALL_PAID),
      u("2026-12-01T18:02", "Market map done. I’ve approached 11 people so far, without naming Okafor Logistics.", ALL_PAID, { kind: "map", label: "Market map · 38 profiles" }),
      u("2026-12-02T11:10", "Understood, Kemi. If the budget changes, I can re-quote within a day.", ["declined"]),
      u("2026-12-02T16:10", "Strong interest from two candidates currently at listed manufacturers. Both are comfortable with the band.", ALL_PAID),
      u("2026-12-04T12:05", "Three candidates fully referenced and keen. I’m finishing checks on a fourth, a CFO at a listed logistics group.", ["day5", "overdue"]),
      u("2026-12-09T17:40", "I’m sorry we missed day 7. One candidate withdrew after a counter-offer. Two replacements are being referenced, and your shortlist is now due Monday 14 December.", ["overdue"]),
      u("2026-12-07T11:00", "Referencing is done on all four candidates. I’m writing up the shortlist now.", ["delivered", "hired"]),
      u("2026-12-08T15:30", "Your shortlist is ready. I’d start with Olumide and Ngozi: both have led refinancing at listed companies.", ["delivered", "hired"], { kind: "list", label: "Shortlist · 4 candidates" }),
      u("2026-12-18T11:00", "Congratulations on hiring Olumide. I’ll check in with you both after his first month.", ["hired"]),
    ],
  },
  "BLK-2611-011": {
    dates: { brief: "2026-11-26", quote: "2026-11-30", pay: "@pay", search: "@pay", delivered: "2026-12-08", closed: "2026-12-18" },
    acceptedOn: "Wed 2 Dec",
    rows: [["Location", "Accra"], ["Salary band", "US$120k to US$150k"], ["Confidentiality", "Standard"], ["Replacement", "No"], ["Needed by", "1 April 2027"]],
    summary: "Accra · US$120k to US$150k · Standard",
    money: { amount: null, invoice: "INV-BLK-2611-011" },
    stats: "Mapping the market. The numbers appear here as Abena approaches people.",
    callBy: "Monday 30 November",
    updates: [
      u("2026-11-26T11:40", "Thanks for the brief, Kemi. I’ve read it and will call you before I send a quote.", ["received", "quoted", "payment", "confirming", "searching"]),
      u("2026-11-30T14:20", "Your quote is ready to review. It’s a fixed fee of US$9,800, valid until Friday 4 December.", ["quoted", "payment", "confirming", "searching"]),
      u("2026-12-02T16:20", "Thanks for accepting. Once your payment clears, I’ll start the market map the same day.", ["payment", "confirming"]),
      u("@pay", "Payment’s through, so we’re on day 1. I’m starting the market map today.", ["searching"]),
    ],
  },
  "BLK-2610-019": {
    dates: { brief: "2026-10-12", quote: "2026-10-13", pay: "2026-10-15", search: "2026-10-16", delivered: "2026-10-22" },
    rows: [["Location", "Lagos"], ["Salary band", "₦45m to ₦60m"], ["Confidentiality", "Discreet"], ["Replacement", "No"], ["Needed by", "1 December 2026"]],
    summary: "Lagos · ₦45m to ₦60m · Discreet",
    money: { amount: "₦11,825,000", invoice: "INV-BLK-2610-019", paidOn: "Thu 15 Oct", invoiceDate: "2026-10-12" },
    candidates: 4, deliveredDay: "7 of 7",
    updates: [
      u("2026-10-16T10:00", "Payment’s through, so we’re on day 1. I’m mapping the market today.", ALL_PAID),
      u("2026-10-19T17:30", "I’ve approached 14 people in procurement at listed and private groups. Six are interested.", ALL_PAID),
      u("2026-10-22T14:00", "Your shortlist is ready, and two interviews are already booked.", ALL_PAID, { kind: "list", label: "Shortlist · 4 candidates" }),
    ],
  },
  "BLK-2608-004": {
    dates: { brief: "2026-09-07", quote: "2026-09-08", pay: "2026-09-09", search: "2026-09-10", delivered: "2026-09-17", closed: "2026-10-01" },
    rows: [["Location", "Lagos"], ["Salary band", "₦60m to ₦80m"], ["Confidentiality", "Standard"], ["Replacement", "Yes"], ["Needed by", "1 November 2026"]],
    summary: "Lagos · ₦60m to ₦80m · Standard",
    money: { amount: "₦9,675,000", invoice: "INV-BLK-2608-004", paidOn: "Wed 9 Sep", invoiceDate: "2026-09-08" },
    candidates: 5, deliveredDay: "7 of 7",
    hire: { name: "Toyin Alade", starts: "Monday 2 November 2026", who: "Toyin", past: true },
    updates: [
      u("2026-09-10T10:00", "Payment’s through, so we’re on day 1. I’m mapping the market today.", ALL_PAID),
      u("2026-09-17T15:00", "Your shortlist is ready. Five candidates, each referenced.", ALL_PAID, { kind: "list", label: "Shortlist · 5 candidates" }),
      u("2026-10-01T11:00", "Congratulations on hiring Toyin. I’ll check in with you both after the first month.", ["hired"]),
    ],
  },
};

/** The conversations on Messages (J15-06f). Only the CFO thread is open in Figma. */
export const THREADS = [
  {
    id: "BLK-2611-007", title: "Chief Financial Officer", who: "DE", sub: "Damilola Ekwueme, search lead  ·  BLK-2611-007", href: "/black/brief.html?id=BLK-2611-007",
    msgs: [
      { from: "lead", at: "2026-12-01T10:15", text: "Kick-off call done. I have what I need on the team and the debt refinancing." },
      { from: "lead", at: "2026-12-02T09:12", text: "Good morning Kemi. Two candidates from listed manufacturers are keen. Both are comfortable with the band." },
      { from: "me", at: "2026-12-02T09:40", text: "Great news. Is either of them open to relocating to Apapa?" },
      { from: "lead", at: "2026-12-02T10:05", text: "Yes, both are Lagos-based. I’ll confirm notice periods by Friday." },
    ],
  },
  {
    id: "BLK-2611-011", title: "Country Manager, Ghana", who: "AO", sub: "Abena Osei, search lead  ·  BLK-2611-011", href: "/black/brief.html?id=BLK-2611-011",
    msgs: [
      { from: "lead", at: "2026-11-26T11:40", text: "Thanks for the brief, Kemi. I’ve read it and will call you before I send a quote." },
      { from: "lead", at: "2026-11-30T14:20", text: "Your quote is ready to review." },
    ],
  },
  {
    id: "BLK-2610-019", title: "Head of Procurement", who: "DE", sub: "Damilola Ekwueme, search lead  ·  BLK-2610-019", href: "/black/brief.html?id=BLK-2610-019",
    msgs: [
      { from: "lead", at: "2026-10-22T14:00", text: "Your shortlist is ready, and two interviews are already booked." },
      { from: "lead", at: "2026-10-22T14:05", text: "Both interviews are booked for next week." },
    ],
  },
  {
    id: "billing", title: "Account and billing", who: "HB", sub: "The HILORA BLACK team", href: "",
    msgs: [{ from: "team", at: "2026-10-15T09:00", text: "Your invoice INV-BLK-2610-019 is paid. Thank you." }],
  },
];

export const whoOf = { DE: "Damilola", AO: "Abena", HB: "Hilora" };
export { TODAY };
