/**
 * MY JOB BOOKINGS (J12-13) — sample jobs, one per card state on the spec board.
 *
 * stage: where the 5-part bar is — 0 Getting quotes · 1 Quotes received ·
 *        2 Booked · 3 Check the work · 4 Done (ongoing jobs only; past jobs have
 *        no bar).
 * pill:  { text, tone }  tone = needs | done | warn | muted
 * faces: avatar images
 * actions: [{ text, href | act, kind: "primary" | "outline" | "danger" | "link" }]
 * request: a job not booked yet. Its card and page come from requests.js.
 *
 * The first job ("Full rewire of a 3-bedroom flat") isn't listed here: it's the
 * live booking from the booking page, built in jobs.js from its current state.
 * who:   the contractor (contractors.js). Before they accept, the card gives their
 *        own name; the business name only appears afterwards.
 * ask, pics: what the customer asked for, in their words, and which sample
 *        photos of that trade (photos.js WORK) went with it. ref, paid, amount: for the payment.
 * date, area: when and where, for the booking page.
 * state: which booking-page state the job is in; its links open
 * /contractors/booking.html?job=<id> (job-other.js), which reads this file.
 */
import { byId } from "./contractors.js";

const face = (...ids) => ids.map((id) => byId(id).photo); // initials when there's no photo

export const ONGOING = [
  { id: "repaint", request: true },
  { id: "sink", request: true },
  {
    id: "generator", ref: "HB-2611-0431", paid: "Today, 10:05am", pics: [0],
    ask: "7.5kVA petrol generator. It hasn’t been serviced in about 6 months and it smokes a little at start-up.",
    who: "musab", state: "waiting", date: "Sat 21 Nov, from 10am", area: "Ikeja", title: "Generator servicing, 7.5kVA", meta: "Musa B., mechanic · Paid today, 10:05am · Ikeja", money: "₦32,000 held",
    stage: 2, faces: face("musab"),
    text: "Waiting for Musa to accept, by 10:05am tomorrow. If they don’t, you get a full refund.",
    actions: [{ text: "Cancel booking", href: "/contractors/booking.html?job=generator&cancel", kind: "danger" }, { text: "View booking", href: "/contractors/booking.html?job=generator", kind: "outline" }],
  },
  {
    id: "fans", ref: "HB-2611-0427", paid: "Wed 18 Nov, 3:12pm", pics: [],
    ask: "Four ceiling fans, one in each bedroom and one in the parlour. The hooks and wiring are already there. I have the fans.",
    who: "chinedu", date: "Tue 24 Nov, 9am", area: "Yaba", state: "booked", title: "Install 4 ceiling fans", meta: "Bright Spark Electrical · Starts Tue 24 Nov, 9am · Yaba", money: "₦48,000 held",
    stage: 2, faces: face("chinedu"),
    text: "Booking accepted. Bright Spark arrives Tuesday at 9am. You can call or message them.",
    actions: [{ text: "View booking", href: "/contractors/booking.html?job=fans", kind: "outline" }],
  },
  {
    id: "ac", ref: "HB-2611-0402", paid: "Sat 14 Nov, 12:40pm", pics: [7],
    ask: "Two split units, 1.5HP in the parlour and 1HP in the main bedroom. The parlour one blows but isn’t cold.",
    who: "kemi", date: "Fri 20 Nov, 11am", area: "Surulere", state: "check", title: "AC servicing, 2 split units", meta: "CoolBreeze Services · Booked Sat 14 Nov · Surulere", money: "₦45,000 held · releases in 47h",
    stage: 3, pill: { text: "Needs you", tone: "needs" }, faces: face("kemi"),
    text: "CoolBreeze marked the job done today at 2:15pm. Check it and confirm, or report a problem.",
    actions: [{ text: "Report a problem", href: "/contractors/booking.html?job=ac&report", kind: "link-danger" }, { text: "Confirm job is done", act: "confirm-done", kind: "primary" }],
  },
  {
    id: "tiles", ref: "HB-2611-0409", paid: "Mon 16 Nov, 9:05am", pics: [1],
    ask: "Remove the old floor tiles in the main bathroom and lay new ones, about 6 square metres. The tiles are already bought.",
    who: "ifeoma", date: "Tue 17 to Wed 18 Nov", area: "Gbagada", state: "problem", title: "Retile bathroom floor", meta: "TileWorks Lagos · Reported Wed 18 Nov · Gbagada", money: "₦120,000 held",
    stage: 3, alert: true, pill: { text: "Under review", tone: "warn" }, faces: face("ifeoma"),
    text: "Hilora is reviewing both sides. We decide within 5 working days.",
    actions: [{ text: "View report", href: "/contractors/booking.html?job=tiles", kind: "outline" }],
  },
];

export const PAST = [
  {
    id: "pipe", ref: "HB-2611-0398", paid: "Sat 14 Nov, 7:50pm", pics: [0],
    ask: "A pipe under the kitchen sink burst. The water is off at the main tap, so we need it fixed first thing.",
    who: "abubakar", date: "Sun 15 Nov", area: "Yaba", state: "done-review", title: "Fix burst pipe under sink", meta: "AquaFix Plumbing · Finished Sun 15 Nov", money: "₦22,000 paid",
    pill: { text: "Done", tone: "done" }, faces: face("abubakar"),
    text: "You confirmed the job. How did AquaFix do?",
    actions: [{ text: "Leave a review", href: "/contractors/booking.html?job=pipe", kind: "primary" }],
  },
  {
    id: "sockets", ref: "HB-2610-0361", paid: "Sat 31 Oct, 11:20am", pics: [],
    ask: "Replace three double sockets in the kitchen. One is burnt and the other two are loose.",
    who: "chinedu", date: "Mon 2 Nov", area: "Yaba", state: "done-reviewed", title: "Replace kitchen sockets", meta: "Bright Spark Electrical · Finished Mon 2 Nov", money: "₦14,500 paid",
    pill: { text: "Done", tone: "done" }, faces: face("chinedu"),
    text: "You rated this job 5 stars.",
    actions: [{ text: "View receipt", href: "/contractors/booking.html?job=sockets&receipt", kind: "link" }, { text: "Book again", href: "/contractors/results.html?add=chinedu", kind: "outline" }],
  },
  {
    id: "pump", ref: "HB-2610-0349", paid: "Sun 25 Oct, 4:30pm", pics: [],
    ask: "The pump runs but the tank fills slowly. Please service it and check the pressure switch.",
    who: "abubakar", date: "Tue 27 Oct", area: "Yaba", state: "done-auto", title: "Service water pump", meta: "AquaFix Plumbing · Released Thu 29 Oct", money: "₦18,000 paid",
    pill: { text: "Done", tone: "done" }, faces: face("abubakar"),
    text: "Payment was released automatically 48 hours after AquaFix marked it done.",
    actions: [{ text: "View receipt", href: "/contractors/booking.html?job=pump&receipt", kind: "link" }, { text: "Leave a review", href: "/contractors/booking.html?job=pump", kind: "outline" }],
  },
  {
    id: "rewire2", ref: "HB-2610-0355", paid: "Fri 30 Oct, 2:15pm", amount: 185000, refund: 25000, pics: [4],
    ask: "Full rewire of my mother’s 2-bedroom flat, with a new board and about 18 points.",
    who: "kunle", date: "Mon 2 to Wed 4 Nov", area: "Surulere", state: "resolved", title: "Full rewire, 2-bedroom flat", meta: "VoltPro Electrical · Decided Tue 10 Nov", money: "₦25,000 refunded",
    pill: { text: "Partly refunded", tone: "warn" }, faces: face("kunle"),
    text: "Hilora refunded ₦25,000 to your Visa ending 4417 and released ₦160,000 to VoltPro.",
    actions: [{ text: "View decision", href: "/contractors/booking.html?job=rewire2", kind: "outline" }],
  },
  {
    id: "gate", ref: "HB-2611-0372", paid: "Thu 5 Nov, 10:10am", pics: [],
    ask: "Sand and repaint the front gate, both sides, in black. It’s about 3 metres wide.",
    who: "ibrahim", date: "Tue 10 Nov, 9am", area: "Yaba", state: "cancelled", title: "Paint front gate", meta: "Cancelled Fri 6 Nov", money: "₦30,000 refunded",
    pill: { text: "Cancelled", tone: "muted" }, faces: face("ibrahim"),
    text: "You cancelled before work started. Refund sent to your card, usually 5 to 10 working days.",
    actions: [{ text: "View refund", href: "/contractors/booking.html?job=gate", kind: "outline" }],
  },
  {
    id: "leak", ref: "HB-2611-0368", paid: "Mon 2 Nov, 6:25pm", amount: 38500, pics: [],
    ask: "Water comes through the bathroom ceiling when it rains. It looks like it’s near the tank pipe.",
    who: "uche", date: "Wed 4 Nov, 10am", area: "Yaba", state: "not-confirmed", title: "Fix ceiling leak", meta: "Cancelled Tue 3 Nov", money: "₦40,000 refunded",
    pill: { text: "Cancelled", tone: "muted" }, faces: face("uche"),
    text: "The contractor didn’t accept in time, so we cancelled and refunded you in full.",
    actions: [{ text: "View booking", href: "/contractors/booking.html?job=leak", kind: "link" }, { text: "Find another contractor", href: "/contractors/results.html?trade=plumber", kind: "outline" }],
  },
  {
    id: "cctv", request: true, meta: "Request expired Sat 31 Oct", money: "Nothing paid", tab: "past", stage: undefined,
    pill: { text: "Expired", tone: "muted" }, text: "This request expired without a booking. You can send it again in one tap.",
    actions: [{ text: "Request again", href: "/contractors/results.html?trade=electrician", kind: "outline" }],
  },
];
