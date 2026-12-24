/**
 * F2 "Build your profile": the profile data, Amaka's sample answers and the
 * pick lists. Saved in sessionStorage "hilora:pro" under `profile`.
 *
 * Dates: the Figma copy is written for "this month" = November 2024
 * ("March 2022 to now · 2 years 9 months", "5 years' experience", and the
 * registration fee in F5 is "based on your 5 years' experience"), so time
 * spent in a role is counted up to NOW below. Months count both ends.
 */
export const NOW = { y: 2024, m: 11 };

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* the step labels shown as "Step 2 of 8 · Work history" */
export const STEP_LABELS = ["About you", "Work history", "Profession and credentials", "References", "Summary", "Skills", "Preferences", "Review and submit"];
export const STEPS = STEP_LABELS.length;

/* steps 1 and 2 as Amaka saved them, for someone who signs back in part-way (P1-05) */
export const SAMPLE_PROFILE = {
  first: "Amaka",
  last: "Obi",
  photo: "/assets/pro/amaka.webp",
  photoName: "amaka-obi-headshot.jpg",
  city: "Lagos",
  country: "Nigeria",
  nationality: "Nigerian",
  langs: ["English", "Igbo"],
  dob: { d: 14, m: 3, y: 1994 },
  citizen: "yes",
  offshore: "no",
  roles: [
    {
      id: "r1", title: "Senior Accountant", company: "Flour Mills of Nigeria", start: { y: 2022, m: 3 }, end: null,
      type: "Full-time", industry: "Manufacturing",
      resp: "Leads month-end reporting for three business units. Cut the close from 9 to 5 working days.", ach: "",
    },
    {
      id: "r2", title: "Accountant", company: "KPMG Nigeria", start: { y: 2019, m: 9 }, end: { y: 2022, m: 2 },
      type: "Full-time", industry: "Professional services",
      resp: "Audited manufacturing and consumer goods clients. Led fieldwork for teams of three.",
      ach: "Led the audit of a ₦40bn turnover client two years running with no late adjustments.",
    },
  ],
  quals: [{ id: "q1", name: "BSc Accounting", school: "University of Nigeria, Nsukka", year: 2018, cls: "Second class upper" }],
  files: { "qual-q1": { name: "unn-bsc-certificate.pdf", size: 1258291 } },
};

/* the same person as an offshore engineer, for the oil and gas frames (P2-03a, P8-06d) */
export const OFFSHORE = {
  roles: [
    { ...SAMPLE_PROFILE.roles[0], title: "Offshore Engineer", company: "Seplat Energy", industry: "Oil and gas", resp: "Plans maintenance on two production platforms. Cut unplanned downtime by a fifth in a year." },
    { ...SAMPLE_PROFILE.roles[1], title: "Graduate Engineer", company: "Oando", industry: "Oil and gas", resp: "Inspected topside equipment. Wrote shutdown reports for the maintenance team.", ach: "" },
  ],
  quals: [{ ...SAMPLE_PROFILE.quals[0], name: "BEng Mechanical Engineering" }],
  offshore: "yes",
};

export const COUNTRIES = {
  Nigeria: ["Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Benin City", "Enugu", "Kaduna", "Warri", "Calabar", "Uyo", "Owerri", "Abeokuta", "Ilorin", "Jos", "Asaba"],
  Ghana: ["Accra", "Kumasi", "Takoradi", "Tema"],
  "United Kingdom": ["London", "Manchester", "Birmingham", "Aberdeen"],
  "United States": ["Houston", "New York", "Atlanta", "Washington, D.C."],
  Canada: ["Toronto", "Calgary", "Montreal"],
  "South Africa": ["Johannesburg", "Cape Town", "Durban"],
  Kenya: ["Nairobi", "Mombasa"],
  "United Arab Emirates": ["Dubai", "Abu Dhabi"],
};

export const NATIONALITIES = ["Nigerian", "Ghanaian", "Cameroonian", "Beninese", "Togolese", "South African", "Kenyan", "British", "American", "Canadian", "Indian", "Other"];

export const LANGUAGES = ["English", "Igbo", "Yoruba", "Hausa", "French"];

export const INDUSTRIES = [
  "Manufacturing", "Professional services", "Banking and finance", "Insurance", "Oil and gas", "FMCG", "Logistics",
  "Telecoms", "Technology", "Healthcare", "Construction", "Real estate", "Retail", "Media", "Education",
  "Government", "Agriculture", "Hospitality", "Non-profit",
];

export const EMPLOYMENT_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];

export const DEGREE_CLASSES = ["First class", "Second class upper", "Second class lower", "Third class", "Pass"];

export const UNIVERSITIES = [
  "University of Lagos", "University of Nigeria, Nsukka", "University of Ibadan", "Obafemi Awolowo University",
  "Ahmadu Bello University", "University of Benin", "Covenant University", "Lagos State University",
  "University of Port Harcourt", "Nnamdi Azikiwe University", "Pan-Atlantic University", "Babcock University", "Other",
];

export const START_AREAS = ["Financial analysis", "Data analysis", "Banking operations", "Research", "Audit", "Tax"];

export const KNOW_HOW = ["Direct manager", "Senior manager", "Senior colleague", "Colleague", "Client", "Lecturer or supervisor"];

/* ---------- dates ---------- */
export const monthLabel = (d) => (d ? `${MONTHS[d.m - 1]} ${d.y}` : "");
export const dateLabel = (d) => (d && d.d && d.m && d.y ? `${d.d} ${MONTHS[d.m - 1]} ${d.y}` : "");
export const monthKey = (d) => (d ? `${d.y}-${String(d.m).padStart(2, "0")}` : "");
export const parseMonth = (v) => (v ? { y: +v.slice(0, 4), m: +v.slice(5, 7) } : null);
const index = (d) => d.y * 12 + d.m - 1;

/* months in a role, counting the first and last month */
export function spanMonths(start, end) {
  return index(end || NOW) - index(start) + 1;
}

/* 33 -> "2 years 9 months" */
export function spanText(n) {
  const y = Math.floor(n / 12);
  const m = n % 12;
  const parts = [];
  if (y) parts.push(`${y} ${y === 1 ? "year" : "years"}`);
  if (m) parts.push(`${m} ${m === 1 ? "month" : "months"}`);
  return parts.join(" ") || "Less than a month";
}

/* whole years across all roles, overlaps counted once */
export function yearsOfExperience(roles) {
  const months = new Set();
  for (const r of roles || []) {
    if (!r.start) continue;
    for (let i = index(r.start); i <= index(r.end || NOW); i += 1) months.add(i);
  }
  return Math.floor(months.size / 12);
}

/* the role shown under the name: the one you're in now, else the latest */
export function headlineRole(roles) {
  const list = [...(roles || [])];
  return list.find((r) => !r.end) || list.sort((a, b) => index(b.end) - index(a.end))[0] || null;
}

/* newest roles first */
export function sortRoles(roles) {
  return [...(roles || [])].sort((a, b) => index(b.end || NOW) - index(a.end || NOW) || index(b.start) - index(a.start));
}

export const wordCount = (text) => (text || "").trim().split(/\s+/).filter(Boolean).length;

export function fileSize(bytes) {
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
