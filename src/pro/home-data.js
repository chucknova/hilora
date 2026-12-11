/**
 * F6 LIVE DASHBOARD AND RÉSUMÉ: the sample data (Figma "Professional · F6
 * Live dashboard (P0)", P6-01 to P6-04). "Today" is Tue 17 Dec 2024, the day
 * after Amaka paid (F5).
 *
 * sessionStorage "hilora:pro" gets `home`: { stage, open }
 *   stage  "new"       just went live, nobody has asked yet (P6-03)
 *          "requests"  two new contact requests and two earlier ones (P6-01)
 *          "past"      only the earlier ones (P6-02)
 *   open   true: "Open to offers", shown in employer search
 *          false: "Not available", hidden, new requests paused (P6-02)
 * Closing the P5-05 "You're live" modal starts a live account at "new".
 * Employers asking, accepting and declining happen elsewhere (F7), so the
 * preview picker switches between the stages.
 */
import { SAMPLE_PROFILE, headlineRole, yearsOfExperience } from "./profile.js";
import { firstName } from "./account.js";

export const TODAY = { y: 2024, m: 12, d: 17 };

/* the picker's F6 frames: [value, label, home record] */
export const HOME_FRAMES = [
  ["home-new", "P6-03 Live, no requests yet", { stage: "new", open: true }],
  ["home-requests", "P6-01 Live with requests", { stage: "requests", open: true }],
  ["home-off", "P6-02 Not available", { stage: "past", open: false }],
];
export const NEW_HOME = { stage: "new", open: true };

/* new contact requests, waiting for Amaka's answer (Accept and Decline come in F7) */
export const PENDING = [
  {
    id: "okafor", logo: "OL", company: "Okafor Logistics", role: "Financial Controller", where: "Apapa, Lagos", when: "Today",
    note: "We’re building out our finance team in Apapa and your reporting background stood out, especially the work on month-end close.",
    from: "Folake Adeyemi, Head of HR",
  },
  {
    id: "dangote", logo: "DS", company: "Dangote Sugar", role: "Finance Manager", where: "Lagos head office", when: "16 Dec",
    note: "Hi Amaka, we have a Finance Manager opening at our Lagos head office and would love to tell you more.",
    from: "Chidi Eze, Talent Partner",
  },
];
/* requests already answered */
export const EARLIER = [
  { logo: "LF", company: "Lagos Free Zone", role: "Head of Reporting", when: "12 Dec", status: "Accepted" },
  { logo: "PS", company: "Paystack", role: "Senior Accountant", when: "8 Dec", status: "Declined" },
];

export const pendingFor = (home) => (home?.stage === "requests" ? PENDING : []);
export const earlierFor = (home) => (home && home.stage !== "new" ? EARLIER : []);

/**
 * Coming up: everything with a date, soonest first. What's there follows the
 * requests: the interview and the start date belong to the accepted Lagos
 * Free Zone request, the reply reminder to Dangote Sugar's open one.
 * urgent: amber date block (a request closing, a credential expiring).
 */
export function comingUp(home) {
  const accepted = earlierFor(home).some((r) => r.status === "Accepted");
  const waiting = pendingFor(home).some((r) => r.id === "dangote");
  const items = [
    accepted && { date: { y: 2024, m: 12, d: 18 }, title: "Interview, Lagos Free Zone", text: "10:00am · video call" },
    waiting && { date: { y: 2024, m: 12, d: 19 }, title: "Reply to Dangote Sugar", text: "The request closes on Fri if you don’t answer", urgent: true },
    { date: { y: 2024, m: 12, d: 31 }, title: "ICAN certificate expires", text: "Upload the renewal to keep your badge", urgent: true },
    accepted && { date: { y: 2025, m: 2, d: 1 }, title: "You said you can start", text: "Still right? Update your availability" },
  ].filter(Boolean);
  return items.sort((a, b) => key(a.date) - key(b.date));
}
const key = (d) => d.y * 10000 + d.m * 100 + d.d;
const MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
export const monthShort = (d) => MON[d.m - 1];

/* the side panel's groups: this week (to Sun 22 Dec), this month, later */
export function groupOf(date) {
  const days = (Date.UTC(date.y, date.m - 1, date.d) - Date.UTC(TODAY.y, TODAY.m - 1, TODAY.d)) / 864e5;
  if (days <= 5) return "This week";
  if (date.y === TODAY.y && date.m === TODAY.m) return "This month";
  return "Later";
}

/* who's signed in: F2's profile, else Amaka's sample (shown with initials, as in Figma) */
export function person(pro) {
  const saved = pro.profile?.first ? pro.profile : null;
  const P = saved || { ...SAMPLE_PROFILE, photo: "" };
  const first = P.first || firstName(pro.email) || "Amaka";
  const role = headlineRole(P.roles);
  const years = yearsOfExperience(P.roles);
  const exp = role ? (years >= 1 ? `${years} ${years === 1 ? "year’s" : "years’"} experience` : "Less than a year’s experience") : "";
  return {
    P,
    first,
    name: `${first} ${P.last || ""}`.trim(),
    line: [role?.title || pro.title || "", P.city, exp].filter(Boolean).join(" · "),
  };
}

/* résumé sample text where F2 wasn't filled in this browser (P6-04) */
export const SAMPLE_SUMMARY = "Chartered accountant with five years in audit and corporate finance, most recently leading monthly reporting for three business units at Flour Mills of Nigeria. Strong in IFRS reporting and month-end close; cut the close from nine working days to five.";
export const SAMPLE_SKILLS = ["IFRS reporting", "Month-end close", "Financial modelling", "SAP FICO", "Tax compliance", "Budgeting"];
export const SAMPLE_CREDS = { ICAN: { number: "ICAN/2019/045812", date: "2019" } };

/* the sidebar while live: the request count, no fee card, the Résumé link */
export function liveSidebar(pro, current) {
  const count = pendingFor(pro.home).length;
  const badge = document.querySelector("[data-req-count]");
  if (badge) {
    badge.hidden = !count;
    badge.querySelector("[data-req-n]").textContent = count;
  }
  const plan = document.querySelector(".pd-side__plan");
  if (plan) plan.hidden = true;
  const resume = document.querySelector('.pd-side [data-nav="resume"]');
  resume.href = "/professional/resume.html";
  resume.removeAttribute("data-parked");
  if (current) {
    document.querySelectorAll(".pd-side [aria-current]").forEach((a) => a.removeAttribute("aria-current"));
    document.querySelector(`.pd-side [data-nav="${current}"]`)?.setAttribute("aria-current", "page");
  }
}
