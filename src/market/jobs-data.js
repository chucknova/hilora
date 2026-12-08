/**
 * MY JOB BOOKINGS (J12-13) — sample jobs, one per card state on the spec board.
 *
 * stage: where the 4-part bar is — 0 Getting quotes · 1 Booked · 2 Check the
 *        work · 3 Done (ongoing jobs only; past jobs have no bar).
 * pill:  { text, tone }  tone = needs | done | warn | muted
 * faces: avatar images (one, or several while quotes are being collected)
 * actions: [{ text, href | act, kind: "primary" | "outline" | "danger" | "link" }]
 *
 * The first job ("Full rewire of a 3-bedroom flat") isn't listed here: it's the
 * live booking from the booking page, built in jobs.js from its current state.
 * state: which booking-page state the job is in; its links open
 * /contractors/booking.html?job=<id> (job-other.js), which reads this file.
 */
const A = (n) => `/assets/hero-v2/avatar-${n}.jpg`;

export const ONGOING = [
  {
    id: "repaint", title: "Repaint living room and hallway", meta: "Painter · Requested today, 9:20am · Lekki", money: "Not paid yet",
    stage: 0, faces: [A("tunde"), A("ibrahim"), A("daniel")],
    text: "Sent to 3 painters. Most reply within a few hours. We’ll text you when a quote comes in.",
    actions: [{ text: "Cancel request", act: "cancel-request", kind: "danger" }],
  },
  {
    id: "sink", title: "Fix leaking kitchen sink", meta: "Plumber · Requested Mon 16 Nov · Yaba", money: "Not paid yet",
    stage: 0, pill: { text: "Needs you", tone: "needs" }, faces: [A("abubakar"), A("zainab")],
    text: "2 quotes in, from ₦18,000. Compare and pick one by Friday 20 November.",
    actions: [{ text: "Compare quotes", href: "/contractors/quotes.html?quotes=2", kind: "primary" }],
  },
  {
    id: "generator", state: "waiting", title: "Generator servicing, 7.5kVA", meta: "PowerFix Mechanics · Paid today, 10:05am · Ikeja", money: "₦32,000 held",
    stage: 1, faces: [A("daniel")],
    text: "Waiting for PowerFix to confirm, by 10:05am tomorrow. If they don’t, you get a full refund.",
    actions: [{ text: "Cancel booking", href: "/contractors/booking.html?job=generator", kind: "link-danger" }, { text: "View booking", href: "/contractors/booking.html?job=generator", kind: "outline" }],
  },
  {
    id: "fans", state: "booked", title: "Install 4 ceiling fans", meta: "Bright Spark Electrical · Starts Tue 24 Nov, 9am · Yaba", money: "₦48,000 held",
    stage: 1, faces: ["/assets/market/contractor-1.webp"],
    text: "Confirmed. Bright Spark arrives Tuesday at 9am. You can call or message them.",
    actions: [{ text: "View booking", href: "/contractors/booking.html?job=fans", kind: "outline" }],
  },
  {
    id: "ac", state: "check", title: "AC servicing, 2 split units", meta: "CoolBreeze Services · Booked Sat 14 Nov · Surulere", money: "₦45,000 held · releases in 47h",
    stage: 2, pill: { text: "Needs you", tone: "needs" }, faces: [A("kemi")],
    text: "CoolBreeze marked the job done today at 2:15pm. Check it and confirm, or report a problem.",
    actions: [{ text: "Report a problem", href: "/contractors/booking.html?job=ac", kind: "link-danger" }, { text: "Confirm job is done", act: "confirm-done", kind: "primary" }],
  },
  {
    id: "tiles", state: "problem", title: "Retile bathroom floor", meta: "TileWorks Lagos · Reported Wed 18 Nov · Ikeja", money: "₦120,000 held",
    stage: 2, alert: true, pill: { text: "Under review", tone: "warn" }, faces: [A("ifeoma")],
    text: "Hilora is reviewing both sides. We’ll reply within 2 working days.",
    actions: [{ text: "View report", href: "/contractors/booking.html?job=tiles", kind: "outline" }],
  },
];

export const PAST = [
  {
    id: "pipe", state: "done-review", title: "Fix burst pipe under sink", meta: "AquaFix Plumbing · Finished Sun 15 Nov", money: "₦22,000 paid",
    pill: { text: "Done", tone: "done" }, faces: [A("abubakar")],
    text: "You confirmed the job. How did AquaFix do?",
    actions: [{ text: "Leave a review", href: "/contractors/booking.html?job=pipe", kind: "primary" }],
  },
  {
    id: "sockets", state: "done-reviewed", title: "Replace kitchen sockets", meta: "Bright Spark Electrical · Finished Mon 2 Nov", money: "₦14,500 paid",
    pill: { text: "Done", tone: "done" }, faces: ["/assets/market/contractor-1.webp"],
    text: "You rated this job 5 stars.",
    actions: [{ text: "View receipt", href: "#", kind: "link" }, { text: "Book again", href: "/contractors/results.html?add=chinedu", kind: "outline" }],
  },
  {
    id: "pump", state: "done-auto", title: "Service water pump", meta: "AquaFix Plumbing · Released Thu 29 Oct", money: "₦18,000 paid",
    pill: { text: "Done", tone: "done" }, faces: [A("abubakar")],
    text: "Payment was released automatically 48 hours after AquaFix marked it done.",
    actions: [{ text: "View receipt", href: "#", kind: "link" }, { text: "Leave a review", href: "/contractors/booking.html?job=pump", kind: "outline" }],
  },
  {
    id: "rewire2", state: "resolved", title: "Full rewire, 2-bedroom flat", meta: "VoltPro Electrical · Decided Tue 10 Nov", money: "₦25,000 refunded",
    pill: { text: "Partly refunded", tone: "warn" }, faces: [A("tunde")],
    text: "Hilora refunded ₦25,000 to your Visa ending 4417 and released ₦160,000 to VoltPro.",
    actions: [{ text: "View decision", href: "/contractors/booking.html?job=rewire2", kind: "outline" }],
  },
  {
    id: "gate", state: "cancelled", title: "Paint front gate", meta: "Cancelled Fri 6 Nov", money: "₦30,000 refunded",
    pill: { text: "Cancelled", tone: "muted" }, faces: [A("ibrahim")],
    text: "You cancelled before work started. Refund sent to your card, usually 3–5 working days.",
    actions: [{ text: "View refund", href: "/contractors/booking.html?job=gate", kind: "outline" }],
  },
  {
    id: "leak", state: "not-confirmed", title: "Fix ceiling leak", meta: "Cancelled Tue 3 Nov", money: "₦40,000 refunded",
    pill: { text: "Cancelled", tone: "muted" }, faces: [A("daniel")],
    text: "The contractor didn’t confirm in time, so we cancelled and refunded you in full.",
    actions: [{ text: "View booking", href: "/contractors/booking.html?job=leak", kind: "link" }, { text: "Find another contractor", href: "/contractors/results.html?trade=plumber", kind: "outline" }],
  },
  {
    id: "cctv", title: "Install CCTV, 4 cameras", meta: "Request expired Sat 31 Oct", money: "Nothing paid",
    pill: { text: "Expired", tone: "muted" }, faces: [A("zainab"), A("adaeze"), A("kemi")],
    text: "This request expired without a booking. You can send it again in one tap.",
    actions: [{ text: "Request again", href: "/contractors/results.html?trade=electrician", kind: "outline" }],
  },
];
