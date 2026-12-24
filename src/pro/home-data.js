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
 * and from F7 (contact requests, messages, interviews):
 *   answers  { [request id]: { status "Accepted"|"Declined", on "17 Dec", reason } }
 *   slot     the Lagos Free Zone interview time picked (index into SLOTS);
 *            missing = the first one, as in P6-01, P7-01a, P7-06 and P7-07;
 *            null = not picked yet (P7-05)
 *   msgs     { [conversation id]: [{ text, at }] } what Amaka sent
 * and from F8 (edit the profile): pending, renewal, paused, proof (edit-data.js)
 * and from F9 (boost): boost { state "on"|"ended", start } where start is
 *   when it began, as MMDD.HHMM like a request's `sent` (BOOST_FRAMES below)
 * Closing the P5-05 "You're live" modal starts a live account at "new".
 * Employers asking happens elsewhere, so the preview picker switches
 * between the stages.
 *
 * Weekdays: the professional side's "today" is Tue 17 Dec 2024, so 18 Dec
 * is a Wednesday (Figma's F7 copy says Thu 18, Fri 19 and Sun 21 Dec).
 */
import { SAMPLE_PROFILE, headlineRole, yearsOfExperience } from "./profile.js";
import { firstName, loadPro } from "./account.js";
import { SKILLS, groupOf as skillGroup } from "./dash-data.js";
import { lowerTitle as singular } from "./disciplines.js";

export const TODAY = { y: 2024, m: 12, d: 17 };

/* the picker's F6 frames: [value, label, home record] */
export const HOME_FRAMES = [
  ["home-new", "P6-03 Live, no requests yet", { stage: "new", open: true }],
  ["home-requests", "P6-01 Live with requests", { stage: "requests", open: true }],
  ["home-off", "P6-02 Not available", { stage: "past", open: false }],
];
/* F7 frames live on other pages: [value, label, home record, page] */
const LIVE = { stage: "requests", open: true };
export const TALK_FRAMES = [
  ["req-new", "P7-01 Contact requests", LIVE, "/professional/requests.html"],
  ["req-detail", "P7-02 Request · Okafor Logistics", LIVE, "/professional/request.html?id=okafor"],
  ["req-accept", "P7-03 Accept the request", LIVE, "/professional/request.html?id=okafor&ask=accept"],
  ["req-decline", "P7-04 Decline the request", LIVE, "/professional/request.html?id=okafor&ask=decline"],
  ["msg-pick", "P7-05 Messages · pick a time", { ...LIVE, slot: null }, "/professional/messages.html?c=lagos"],
  ["msg-booked", "P7-06 Messages · interview confirmed", LIVE, "/professional/messages.html?c=lagos"],
  ["interviews", "P7-07 Interviews", LIVE, "/professional/interviews.html"],
  ["req-accepted", "P7-01a Contact requests · accepted", LIVE, "/professional/requests.html?tab=accepted"],
  ["req-declined", "P7-01b Contact requests · declined", LIVE, "/professional/requests.html?tab=declined"],
];
export const NEW_HOME = { stage: "new", open: true };

/* F9 boost frames (professional/boost.html). P9-02 started on Mon 16 Dec,
   so it's on day 2; P9-03 is a week on, after it ran out. */
const BOOSTED = { start: 1216.08 };
export const BOOST_FRAMES = [
  ["boost", "P9-01 Boost", LIVE, "/professional/boost.html"],
  ["boost-on", "P9-02 Boost · active", { ...LIVE, boost: { state: "on", ...BOOSTED } }, "/professional/boost.html"],
  ["boost-ended", "P9-03 Boost · ended", { ...LIVE, boost: { state: "ended", ...BOOSTED } }, "/professional/boost.html"],
  ["boost-paused", "P9-04 Boost · not available", { ...LIVE, paused: true }, "/professional/boost.html"],
];
/* F10 settings frames (professional/settings.html, goodbye.html) */
export const SETTINGS_FRAMES = [
  ["settings", "P10-01 Settings", LIVE, "/professional/settings.html"],
  ["settings-download", "P10-02 Settings · download requested", LIVE, "/professional/settings.html?toast=download"],
  ["settings-delete", "P10-03 Delete your account", LIVE, "/professional/settings.html?ask=delete"],
  ["bye", "P10-04 Account deleted · feedback", LIVE, "/professional/goodbye.html"],
  ["bye-sent", "P10-05 Feedback sent", LIVE, "/professional/goodbye.html?sent"],
];
/* paying now starts it at 3pm today, after Okafor Logistics' 9:14am request */
export const BOOST_NOW = 1217.15;
export const BOOST_PRICE = "₦5,000";
export const BOOST_DAYS = 7;

/* new contact requests, waiting for Amaka's answer (P6-01, P7-01, P7-02).
   closes: the reply-by day; sent: when it came in (the "Closing soonest"
   and "Newest first" sorts) */
export const PENDING = [
  {
    id: "okafor", logo: "OL", company: "Okafor Logistics", role: "Financial Controller", where: "Apapa, Lagos", when: "Today",
    note: "We’re building out our finance team in Apapa and your reporting background stood out, especially the work on month-end close.",
    from: "Folake Adeyemi, Head of HR", contact: "Folake", sentAt: "Today, 9:14am", sent: 1217.0914, closes: 21, closesLabel: "Sat 21 Dec",
    about: "Verified employer · Logistics · 200 to 500 staff",
    terms: ["Financial Controller", "Apapa, Lagos", "On-site", "Full-time"],
    letter: [
      "We’re building out our finance team in Apapa and your reporting background stood out, especially the work on month-end close. We’re hiring a Financial Controller to own reporting for our three depots.",
      "Would you be open to a 30-minute call this week?",
    ],
  },
  {
    id: "dangote", logo: "DS", company: "Dangote Sugar", role: "Finance Manager", where: "Lagos head office", when: "16 Dec",
    note: "Hi Amaka, we have a Finance Manager opening at our Lagos head office and would love to tell you more.",
    from: "Chidi Eze, Talent Partner", contact: "Chidi", sentAt: "16 Dec, 4:30pm", sent: 1216.1630, closes: 19, closesLabel: "Thu 19 Dec",
    about: "Verified employer · Manufacturing · 1,000+ staff",
    terms: ["Finance Manager", "Lagos head office", "Hybrid", "Full-time"],
    letter: [
      "We have a Finance Manager opening at our Lagos head office and would love to tell you more. The role leads budgeting and monthly reporting for our refinery and sales teams, and your IFRS work is exactly what we need.",
      "Could we have a short call before Thursday?",
    ],
  },
];
/* requests already answered. note: the line under the role on P7-01a/b */
export const EARLIER = [
  { id: "lagos", logo: "LF", company: "Lagos Free Zone", role: "Head of Reporting", when: "12 Dec", status: "Accepted" },
  { id: "paystack", logo: "PS", company: "Paystack", role: "Senior Accountant", when: "8 Dec", status: "Declined" },
];
export const ANSWER_DAY = "17 Dec";

export const pendingFor = (home) => (home?.stage === "requests" ? PENDING.filter((r) => !home.answers?.[r.id]) : []);
/* answered here first (newest), then the sample ones */
export function earlierFor(home) {
  if (!home || home.stage === "new") return [];
  const mine = home.stage === "requests" ? PENDING.filter((r) => home.answers?.[r.id]).reverse().map((r) => ({ ...r, when: home.answers[r.id].on, status: home.answers[r.id].status })) : [];
  return [...mine, ...EARLIER];
}

/* F9: the boost's days in December, and the requests that came in while it ran */
export function boostDays(boost) {
  const from = Math.floor(boost.start) % 100;
  const to = from + BOOST_DAYS - 1;
  return { from, to, day: Math.min(TODAY.d - from + 1, BOOST_DAYS) };
}
export const boostOn = (home) => home?.boost?.state === "on" && !home.paused;
export function boostRequests(home) {
  if (!home?.boost || home.stage !== "requests") return [];
  return PENDING.filter((r) => r.sent >= home.boost.start).sort((a, b) => b.sent - a.sent);
}
export const dayName = (d) => new Date(Date.UTC(TODAY.y, TODAY.m - 1, d)).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

/* the Lagos Free Zone interview (P7-05 to P7-07) */
export const SLOTS = [
  { day: "Wed 18 Dec", long: "Wednesday 18 December", d: 18, time: "10:00 to 10:45am", start: "10:00am" },
  { day: "Wed 18 Dec", long: "Wednesday 18 December", d: 18, time: "2:00 to 2:45pm", start: "2:00pm" },
  { day: "Thu 19 Dec", long: "Thursday 19 December", d: 19, time: "11:00 to 11:45am", start: "11:00am" },
];
/* the picked slot, or null while Amaka hasn't chosen */
export const slotOf = (home) => (home?.slot === null ? null : SLOTS[home?.slot ?? 0]);
export const lagosAccepted = (home) => earlierFor(home).some((r) => r.id === "lagos");

/**
 * Coming up: everything with a date, soonest first. What's there follows the
 * requests: the interview and the start date belong to the accepted Lagos
 * Free Zone request, the reply reminder to Dangote Sugar's open one.
 * urgent: amber date block (a request closing, a credential expiring).
 */
export function comingUp(home) {
  const accepted = lagosAccepted(home);
  const slot = slotOf(home);
  /* while paused (F8 P8-05) requests are on hold, so no reply reminder */
  const waiting = !home?.paused && pendingFor(home).some((r) => r.id === "dangote");
  const items = [
    accepted && slot && { date: { y: 2024, m: 12, d: slot.d }, title: "Interview, Lagos Free Zone", text: `${slot.start} · video call` },
    accepted && !slot && { date: { ...TODAY }, title: "Pick an interview time", text: "Lagos Free Zone sent three times that work for them", urgent: true },
    waiting && { date: { y: 2024, m: 12, d: 19 }, title: "Reply to Dangote Sugar", text: "The request closes on Thu if you don’t answer", urgent: true },
    icanEnds({ ...loadPro(), home }) && { date: { y: 2024, m: 12, d: 31 }, title: "ICAN certificate expires", text: "Upload the renewal to keep your badge", urgent: true },
    boostOn(home) && { date: { y: 2024, m: 12, d: boostDays(home.boost).to }, title: "Boost ends", text: "You’ll stop showing first in searches" },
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

/* résumé sample text where F2 wasn't filled in this browser: F8's P8-06
   version, so the résumé and "Edit summary" agree (P6-04 had a shorter one) */
export const SAMPLE_SUMMARY = [
  "I’m a chartered accountant with five years in audit and corporate finance, most recently at Flour Mills of Nigeria, where I lead monthly reporting for three business units. Before that I spent three years at KPMG auditing manufacturing and consumer goods clients.",
  "My strengths are IFRS reporting, building clean month-end processes and explaining numbers to people who aren’t accountants. At Flour Mills I cut our close from nine working days to five by redesigning reconciliations in SAP and training a team of four.",
  "I’m a member of ICAN and working towards ACCA. I enjoy work that sits between finance and operations, and I’m happiest in teams that care about getting the detail right.",
  "I’m looking for a financial controller or finance manager role in Lagos, in manufacturing, FMCG or logistics, where I can own reporting end to end and grow a small team.",
].join("\n\n");
export const SAMPLE_SKILLS = ["IFRS reporting", "Month-end close", "Financial modelling", "SAP FICO", "Tax compliance", "Budgeting"];
export const SAMPLE_CREDS = { ICAN: { number: "ICAN/2019/045812", date: "2019" } };

/* the same for other roles, so nobody else reads as an accountant */
const OTHER_SUMMARY = (job, years) => [
  `I’m ${job} with ${years} of experience, working with teams of different sizes across Nigeria. I plan the work, keep people informed and make sure what we promised is what gets delivered. I’m used to busy sites and offices, tight deadlines and more than one project at a time.`,
  "My strengths are clear reporting, solving problems early and getting on with people at every level. I set simple targets, check progress every week and fix small issues before they grow. Colleagues usually come to me when something needs sorting out quickly and calmly.",
  "I keep learning on the job and through short courses, and I enjoy helping newer team members find their feet. Good records and good habits matter to me, because they make the next project easier for everyone.",
  "I’m looking for my next role in Lagos, with an employer who values careful work, gives people room to improve how things are done and plans for the long term.",
].join("\n\n");
const accounts = (pro) => !pro.sector || pro.sector === "Accounting and finance";
export function sampleSummary(pro) {
  if (accounts(pro)) return SAMPLE_SUMMARY;
  const years = yearsOfExperience(pro.profile?.roles);
  const job = singular(pro.title || "professional");
  return OTHER_SUMMARY(`${/^[aeiou]/i.test(job) || /^(HR|HSE|SOC)\b/.test(job) ? "an" : "a"} ${job}`, years > 1 ? `${years} years` : "a year");
}
export const sampleSkills = (pro) => (accounts(pro) ? SAMPLE_SKILLS : (SKILLS[skillGroup(pro.sector)] || SKILLS.General).slice(0, 6));

/* the sidebar while live: the request count, no fee card, the Résumé link */
export function liveSidebar(pro, current) {
  const count = pro.home?.paused ? 0 : pendingFor(pro.home).length;
  const badge = document.querySelector("[data-req-count]");
  if (badge) {
    badge.hidden = !count;
    badge.querySelector("[data-req-n]").textContent = count;
  }
  const plan = document.querySelector(".pd-side__plan");
  if (plan) plan.hidden = true;
  wireSidebar(current);
}

/* every sidebar link goes to its page, live or not (before going live the
   pages show what's coming: see preLivePage) */
export function wireSidebar(current) {
  for (const [nav, href] of [["resume", "resume"], ["requests", "requests"], ["interviews", "interviews"], ["messages", "messages"], ["profile", "profile"], ["boost", "boost"], ["settings", "settings"], ["me", "settings"]]) {
    const a = document.querySelector(`.pd-side [data-nav="${nav}"]`);
    if (!a) continue;
    a.href = `/professional/${href}.html`;
    a.removeAttribute("data-parked");
  }
  if (current) {
    document.querySelectorAll(".pd-side [aria-current]").forEach((a) => a.removeAttribute("aria-current"));
    document.querySelector(`.pd-side [data-nav="${current}"]`)?.setAttribute("aria-current", "page");
  }
}

/* Not in Figma (filled in): the sidebar pages before the profile is live.
   Figma's F3 frames show the full sidebar; until going live these pages have
   nothing in them yet, so each says what will appear and when. */
const PRE_LIVE = {
  requests: ["inbox-empty", "No contact requests yet", "Once your profile is live, employers can ask to contact you. Their requests show up here."],
  interviews: ["inbox-empty", "No interviews yet", "When you accept a contact request and the employer books a time, the interview shows up here."],
  messages: ["inbox-empty", "No messages yet", "Once you accept a contact request, you and the employer can message each other here."],
  profile: ["inbox-empty", "You can edit your profile once it’s live", "Until then, your dashboard shows where your profile is and anything we need from you."],
  resume: ["inbox-empty", "Your résumé goes up when you’re live", "Employers see your résumé once your profile is live. It’s built from the profile you sent us."],
  boost: ["inbox-empty", "Boost opens once you’re live", "A boost puts your profile near the top of employers’ searches for 7 days. You can boost once your profile is live."],
};
export function preLivePage(current) {
  const pro = loadPro();
  meSidebar(pro);
  wireSidebar(current);
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());
  const main = document.querySelector(".pd-main");
  const [icon, title, text] = PRE_LIVE[current] || PRE_LIVE.requests;
  [...main.children].forEach((el) => el.matches(".pd-top") || el.remove());
  main.insertAdjacentHTML("beforeend", `<div class="pd-prelive"><section class="ph-empty" aria-labelledby="pd-prelive-title">
      <div class="ph-empty__body"><span class="ph-empty__icon"><img src="/assets/pro/home/${icon}.svg" width="28" height="28" alt="" /></span><h2 class="ph-empty__title" id="pd-prelive-title">${title}</h2><p class="ph-empty__text">${text}</p><a class="pb-btn pb-btn--ghost pd-prelive__btn" href="/professional/dashboard.html">Go to your dashboard</a></div>
    </section></div>`);
  main.querySelector(".bz-top__sub")?.remove();
}

/* the account row at the foot of the sidebar */
export function meSidebar(pro) {
  const me = person(pro);
  const last = me.P.last || "";
  document.querySelector("[data-me-initials]").textContent = `${me.first[0]}${last[0] || ""}`.toUpperCase();
  document.querySelector("[data-me-name]").textContent = last ? `${me.first} ${last[0]}.` : me.first;
  document.querySelector("[data-me-title]").textContent = pro.title || "Accountant";
  return me;
}

/* the membership our team asks about. null: this role needs no licence, or
   nothing's been added (nobody filled F2 in here: Amaka's ICAN) */
export function mainCred(pro) {
  const [id] = Object.keys(pro.profile?.creds || {});
  if (id) return id;
  return !pro.sector || pro.sector === "Accounting and finance" ? "ICAN" : null;
}
/* ICAN runs out on 31 December (P8-04) until it's renewed */
export const icanEnds = (pro) => !pro.home?.renewal && (Object.keys(pro.profile?.creds || {}).length ? !!pro.profile.creds.ICAN : mainCred(pro) === "ICAN");

/* what an employer sees once Amaka accepts (P7-02 side card, P7-03) */
export function sharedDetails(pro) {
  const salary = Number(pro.prefs?.salary) || 10800000;
  const [label, per] = { day: ["Day rate", "a day"], project: ["Project fee", "a project"] }[pro.prefs?.pay] || ["Salary expectation", "a year"];
  return [
    ["Phone", pro.phone || "0803 555 0117"],
    ["Email", pro.email || "amaka.obi@gmail.com"],
    [label, `₦${salary.toLocaleString("en-NG")} ${per}`],
  ];
}
