/**
 * F3 WAIT FOR VERIFICATION: the review states and the sample data around them.
 * Dates follow the Figma frames (Amaka submitted on Tue 10 Dec 2024).
 *
 *   asked     P3-01 referees asked, day 1 of 3
 *   one       P3-02 one referee replied, day 3 of 3
 *   expired   P3-03 a referee hasn't replied in 7 days (P3-03a replaces them)
 *   review    P3-04 in our review
 *   more      P3-05 more information needed (upload a clearer copy)
 *   closer    P3-06 taking a closer look
 *   declined  P3-07 not approved (fix and resubmit in F2)
 *
 * F5 PAY THE REGISTRATION FEE AND GO LIVE (dates: approved Sun 15 Dec, paid Mon 16 Dec)
 *   approved  P5-01 approved, pay to go live
 *   pending   transfer marked as sent, waiting for it to clear (filled in; P5-04 links here)
 *   live      P5-05 you're live (the modal shows once, after paying)
 */
import { SECTORS } from "./disciplines.js";
import { yearsOfExperience } from "./profile.js";

/* the referees Amaka added in F2 (P2-04), used when F2 wasn't filled in this browser */
export const SAMPLE_REFS = [
  { name: "Tunde Bakare", title: "Finance Manager", company: "Flour Mills of Nigeria", how: "Direct manager", email: "tunde.bakare@fmnplc.com", phone: "0802 555 0144" },
  { name: "Chioma Eze", title: "Audit Manager", company: "KPMG Nigeria", how: "Direct manager", email: "chioma.eze@kpmg.com", phone: "0809 555 0172" },
];
export const SENT = "10 Dec";

/* how each referee stands in each state: emailed (clock), replied (tick) */
export const REF_STATUS = {
  asked: ["emailed", "emailed"],
  one: ["replied", "emailed"],
  expired: ["replied", "emailed"],
  review: ["replied", "replied"],
  more: ["replied", "replied"],
  closer: ["replied", "replied"],
  declined: ["replied", "replied"],
  approved: ["replied", "replied"],
  pending: ["replied", "replied"],
  live: ["replied", "replied"],
};
/* when each referee replied (P5-05 shows the dates) */
export const REPLIED_ON = ["11 Dec", "12 Dec"];

/* tracker: Submitted, References, Review, Payment, Live */
export const STEPS = [
  ["Submitted", "t-check"],
  ["References", "t-person"],
  ["Review", "t-verified"],
  ["Payment", "t-card"],
  ["Live", "t-globe"],
];
/* which step is current, and whether it has a problem */
export const TRACK = {
  asked: [1],
  one: [1],
  expired: [1],
  review: [2],
  more: [2],
  closer: [2],
  declined: [2, "error"],
  approved: [3],
  pending: [3],
  live: [5],
};

/* the second line under each tracker label: [text, "alert"?] per step, up to the current one */
const SENT_D = ["10 Dec"];
const REFS_D = ["12 Dec"];
const REVIEW_D = ["15 Dec"];
export const TRACK_DATES = {
  asked: [SENT_D],
  one: [SENT_D],
  expired: [SENT_D, ["Expired 17 Dec", "alert"]],
  review: [SENT_D, REFS_D],
  more: [SENT_D, REFS_D, ["Paused", "alert"]],
  closer: [SENT_D, REFS_D],
  declined: [SENT_D, REFS_D, ["16 Dec"]],
  approved: [SENT_D, REFS_D, REVIEW_D, ["Due now", "alert"]],
  pending: [SENT_D, REFS_D, REVIEW_D, ["Confirming"]],
  live: [SENT_D, REFS_D, REVIEW_D, ["16 Dec"], ["16 Dec"]],
};

export const FRAMES = [
  ["asked", "P3-01 Referees asked"],
  ["one", "P3-02 One referee replied"],
  ["expired", "P3-03 Referee hasn’t replied"],
  ["expired-add", "P3-03a Add another referee (pop-up)"],
  ["review", "P3-04 In our review"],
  ["review-activity", "P3-04a Activity (side panel)"],
  ["more", "P3-05 More information needed"],
  ["closer", "P3-06 Taking a closer look"],
  ["declined", "P3-07 Not approved"],
  ["approved", "P5-01 Approved, pay to go live"],
  ["pending", "Transfer pending (filled in)"],
  ["live", "P5-05 You’re live"],
];

/* F5: the fee and the payment record (sessionStorage `pay`) */
export const FEE = "₦50,000";
export const APPROVED_AT = "Sun 15 Dec, 10:00am";
export const PAY_REF = "HIL-REG-2612-0418";
export const SENT_AT = "Mon 16 Dec, 9:40am";
export const PAID_AT = "Mon 16 Dec, 11:05am";
export const PAID_DAY = "Mon 16 Dec";
/* "Based on your 5 years’ experience": from the F2 work history, else Amaka's 5 */
export function feeBasis(profile) {
  const years = profile?.roles?.length ? yearsOfExperience(profile.roles) : 5;
  if (!years) return "For professionals starting out";
  return `Based on your ${years} ${years === 1 ? "year’s" : "years’"} experience`;
}

/* the pay record each F5 state starts with when picked from the preview picker */
export const PAY_FOR = {
  approved: null,
  pending: { state: "pending", method: "transfer", ref: PAY_REF, sentAt: SENT_AT },
  live: { state: "paid", method: "card", ref: PAY_REF, paidAt: PAID_AT, celebrate: true },
};

/* "Accounting and finance" -> "Finance"; the graduate track and the
   disciplines without a filter group use the general list */
export function groupOf(sector) {
  if (sector === "Graduate track") return "Graduate";
  return SECTORS.find((s) => s.name === sector)?.group || BY_DISCIPLINE[sector] || "General";
}
/* titles that need no licence keep their discipline's name as the sector */
const BY_DISCIPLINE = {
  "Finance, banking and insurance": "Finance", "Healthcare and life sciences": "Health", "Engineering and construction": "Engineering and building",
  "Legal and consulting": "Law", "Technology and data": "Tech", "Oil and gas": "Oil and gas", "Offshore, marine and energy": "Oil and gas",
};

/* P2-07: skills employers search by, per group. Finance is the Figma list. */
export const SKILLS = {
  Finance: ["IFRS reporting", "Month-end close", "Financial modelling", "SAP FICO", "Tax compliance", "Budgeting", "Audit", "Consolidation", "Payroll", "Treasury", "Power BI", "Internal controls", "Cost accounting", "Excel (advanced)"],
  Health: ["Patient assessment", "Clinical documentation", "Infection control", "Medication administration", "Emergency care", "Health education", "Electronic health records", "Triage", "Wound care", "Clinical audit", "Team leadership", "Quality improvement"],
  "Engineering and building": ["AutoCAD", "Revit", "Project management", "Site supervision", "Structural design", "Bill of quantities", "Health and safety", "Contract administration", "MS Project", "Quality control", "Cost estimating", "Technical reporting"],
  Law: ["Contract drafting", "Corporate governance", "Litigation", "Legal research", "Regulatory compliance", "Due diligence", "Company secretarial", "Employment law", "Negotiation", "Board minutes", "Intellectual property", "Dispute resolution"],
  Tech: ["JavaScript", "Python", "SQL", "Cloud (AWS)", "Data analysis", "Network security", "Agile delivery", "API design", "DevOps", "Power BI", "System administration", "Technical writing"],
  "Oil and gas": ["Well planning", "Reservoir engineering", "HSE management", "Permit to work", "Production operations", "Drilling operations", "Risk assessment", "Incident investigation", "Petrel", "Maintenance planning", "Offshore logistics", "Process safety"],
  Graduate: ["Microsoft Excel", "Data analysis", "Report writing", "Research", "Presentation skills", "Customer service", "Project coordination", "PowerPoint", "Teamwork", "Time management", "Social media", "Public speaking"],
  General: ["Microsoft Excel", "Project management", "Stakeholder management", "Report writing", "Data analysis", "Team leadership", "Customer service", "Negotiation", "Budgeting", "Presentation skills", "Process improvement", "Vendor management"],
};
export const ALL_SKILLS = [...new Set(Object.values(SKILLS).flat())].sort((a, b) => a.localeCompare(b));
export const MAX_SKILLS = 12;

/* P2-08 */
export const START_OPTIONS = ["Immediately", "After 1 week’s notice", "After 2 weeks’ notice", "After 1 month’s notice", "After 2 months’ notice", "After 3 months’ notice"];
export const WORK_MODES = ["On-site", "Hybrid", "Remote"];
export const ROTATIONS = ["14 days on, 14 days off", "21 days on, 21 days off", "28 days on, 28 days off", "28 days on, 14 days off"];
