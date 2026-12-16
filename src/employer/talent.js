/**
 * E1 search talent: sample people and filters.
 *
 * Amaka Obi is the same Amaka as the professional side (5 years, Senior
 * Accountant at Flour Mills of Nigeria, her own headshot). The first five
 * people are E1-01's cards; the others are filled in so the filters have
 * something to change. Graduates are E1-03's (Tobi uses Figma's photo).
 *
 * Counts beside each filter are Figma's. The results total is the sum of the
 * checked Profession (or Degree class) counts, which gives Figma's 148 and 85;
 * when no sample person matches, it's 0 (E1-02).
 */

export const PROS = [
  { id: "amaka", name: "Amaka Obi", title: "Senior Accountant at Flour Mills of Nigeria", years: 5, place: "Ikoyi, Lagos", city: "Lagos", photo: "/assets/pro/amaka.webp",
    blurb: "Chartered accountant with five years in audit and corporate finance. Led the year-end close for a ₦4bn manufacturer.",
    prof: "accountant", level: "mid", avail: "now", industry: "manufacturing", langs: ["english", "igbo"], creds: ["ican"], auth: "citizen", offshore: "no", boosted: true },
  { id: "ngozi", name: "Ngozi Adeyemi", title: "Finance Manager at Kestrel Logistics", years: 5, place: "Lagos", city: "Lagos",
    blurb: "Runs month-end reporting, budgets and payroll for a 300-person logistics group. Cut the close from 12 days to 6.",
    prof: "accountant", level: "mid", avail: "now", industry: "logistics", langs: ["english", "yoruba"], creds: ["ican"], auth: "citizen", offshore: "no", demand: true },
  { id: "ibrahim", name: "Ibrahim Sule", title: "Tax Accountant at Adewale and Co", years: 4, place: "Ikeja, Lagos", city: "Lagos",
    blurb: "Handles VAT, company income tax and FIRS filings for mid-size firms. Calm under deadline.",
    prof: "accountant", level: "mid", avail: "now", industry: "services", langs: ["english", "hausa"], creds: ["ican", "citn"], auth: "citizen", offshore: "no" },
  { id: "chidinma", name: "Chidinma Eze", title: "Audit Associate at Pryor Audit Services", years: 3, place: "Victoria Island, Lagos", city: "Lagos",
    blurb: "Three years in external audit across banking and retail, now looking for an in-house finance role.",
    prof: "accountant", level: "mid", avail: "now", industry: "banking", langs: ["english", "igbo"], creds: ["acca"], auth: "citizen", offshore: "no" },
  { id: "yinka", name: "Yinka Balogun", title: "Financial Controller at Lekki Foods", years: 11, place: "Lagos", city: "Lagos",
    blurb: "Hired through Hilora this month.",
    prof: "accountant", level: "mid", avail: "now", industry: "manufacturing", langs: ["english", "yoruba"], creds: ["ican"], auth: "citizen", offshore: "no", placed: true },
  /* filled in */
  { id: "tunde", name: "Tunde Bakare", title: "Head of Finance at Coral Retail", years: 12, place: "Lekki, Lagos", city: "Lagos",
    blurb: "Twelve years leading finance teams in retail. Took a 40-store chain through its first external audit.",
    prof: "accountant", level: "exec", avail: "month", industry: "retail", langs: ["english", "yoruba"], creds: ["ican", "acca"], auth: "citizen", offshore: "no" },
  { id: "funmi", name: "Funmilayo Ade", title: "Senior Auditor at Pryor Audit Services", years: 7, place: "Yaba, Lagos", city: "Lagos",
    blurb: "Leads audit fieldwork for banks and insurers. Trains new associates on sampling and working papers.",
    prof: "auditor", level: "senior", avail: "offers", industry: "banking", langs: ["english", "yoruba"], creds: ["ican"], auth: "citizen", offshore: "no" },
  { id: "emeka", name: "Emeka Nwosu", title: "Financial Analyst at Harbour Energy", years: 4, place: "Port Harcourt", city: "Port Harcourt",
    blurb: "Builds cost models for offshore projects. Has done two-week rotations on platform during audits.",
    prof: "analyst", level: "mid", avail: "month", industry: "energy", langs: ["english", "igbo"], creds: ["acca"], auth: "citizen", offshore: "yes" },
  { id: "aisha", name: "Aisha Bello", title: "Tax Adviser at Bello and Partners", years: 2, place: "Abuja", city: "Abuja",
    blurb: "Advises small firms on PAYE, VAT and tax incentives. Two years with a mid-size Abuja practice.",
    prof: "tax", level: "entry", avail: "now", industry: "services", langs: ["english", "hausa"], creds: ["citn"], auth: "citizen", offshore: "no" },
  { id: "kunle", name: "Kunle Adebayo", title: "Accountant at Kestrel Logistics", years: 8, place: "Apapa, Lagos", city: "Lagos",
    blurb: "Looks after accounts payable and fleet costs for a busy port business. Moved the team onto cloud accounting.",
    prof: "accountant", level: "senior", avail: "now", industry: "logistics", langs: ["english", "yoruba"], creds: ["ican"], auth: "work-permit", offshore: "no" },
  { id: "bayo", name: "Bayo Ibe", title: "Petroleum Engineer at Harbour Energy", years: 6, place: "Port Harcourt", city: "Port Harcourt",
    blurb: "Six years in well operations on offshore platforms. Comfortable on 28-day rotations.",
    prof: "engineer", level: "senior", avail: "month", industry: "energy", langs: ["english", "igbo"], creds: [], auth: "citizen", offshore: "yes" },
];

export const GRADS = [
  { id: "tobi", name: "Tobi Fashola", title: "Accounting graduate", year: 2025, place: "Lagos", city: "Lagos", photo: "/assets/employer/s/tobi.jpg",
    blurb: "BSc Accounting, University of Lagos. First Class. Served NYSC at a Lagos audit firm and kept the placement’s filing system.",
    cls: "first", nysc: "done", grad: "2025", course: "accounting", school: "unilag", langs: ["english", "yoruba"] },
  { id: "hauwa-d", name: "Hauwa Danjuma", title: "Finance graduate", year: 2025, place: "Abuja", city: "Abuja",
    blurb: "BSc Banking and Finance, Ahmadu Bello University. Second Class Upper. Interned in treasury at a commercial bank.",
    cls: "upper", nysc: "done", grad: "2025", course: "finance", school: "abu", langs: ["english", "hausa"] },
  { id: "kelechi", name: "Kelechi Obi", title: "Accounting graduate", year: 2025, place: "Lagos", city: "Lagos",
    blurb: "BSc Accounting, Covenant University. Second Class Upper. Ran the books for a family retail business through university.",
    cls: "upper", nysc: "done", grad: "2025", course: "accounting", school: "covenant", langs: ["english", "igbo"] },
  /* filled in */
  { id: "sade", name: "Sade Ogun", title: "Economics graduate", year: 2026, place: "Ibadan", city: "Ibadan",
    blurb: "BSc Economics, University of Ibadan. Second Class Lower. Serving NYSC with a state revenue office.",
    cls: "lower", nysc: "serving", grad: "2026", course: "economics", school: "ui", langs: ["english", "yoruba"] },
];

const opt = (v, label, n, chip = label) => ({ v, label, n, chip });

export const PRO_FILTERS = [
  { key: "prof", label: "Profession", open: true, options: [opt("accountant", "Accountant", 148), opt("auditor", "Auditor", 62), opt("analyst", "Financial analyst", 41), opt("tax", "Tax adviser", 23)] },
  { key: "level", label: "Experience level", open: true, options: [opt("entry", "Entry · 0 to 2 years", 34, "Entry level"), opt("mid", "Mid · 3 to 5 years", 57, "Mid level"), opt("senior", "Senior · 6 to 9 years", 38, "Senior"), opt("exec", "Executive · 10+ years", 19, "Executive")] },
  { key: "avail", label: "Availability", open: true, options: [opt("now", "Available now", 71), opt("month", "Within a month", 44), opt("offers", "Open to offers", 33)] },
  { key: "industry", label: "Industry", options: [opt("banking", "Banking", 36), opt("energy", "Energy", 21), opt("logistics", "Logistics", 28), opt("manufacturing", "Manufacturing", 33), opt("retail", "Retail", 17), opt("services", "Professional services", 40)] },
  { key: "city", label: "Location", options: [opt("Lagos", "Lagos", 148), opt("Abuja", "Abuja", 52), opt("Port Harcourt", "Port Harcourt", 31), opt("Ibadan", "Ibadan", 12)] },
  { key: "langs", label: "Languages", options: [opt("english", "English", 274), opt("yoruba", "Yoruba", 118), opt("igbo", "Igbo", 74), opt("hausa", "Hausa", 49)] },
  { key: "creds", label: "Credentials held", options: [opt("ican", "ICAN", 162), opt("acca", "ACCA", 58), opt("citn", "CITN", 27)] },
  { key: "auth", label: "Work authorisation", options: [opt("citizen", "Nigerian citizen", 251), opt("work-permit", "Work permit", 23)] },
  { key: "offshore", label: "Offshore willingness", options: [opt("yes", "Willing to work offshore", 18, "Offshore willing")] },
];

export const GRAD_FILTERS = [
  { key: "cls", label: "Degree class", open: true, options: [opt("first", "First Class", 24), opt("upper", "Second Class Upper", 61, "2:1"), opt("lower", "Second Class Lower", 38, "2:2"), opt("third", "Third Class", 6)] },
  { key: "nysc", label: "NYSC status", open: true, options: [opt("done", "Completed", 98, "NYSC completed"), opt("serving", "Serving", 29, "Serving NYSC"), opt("not", "Not yet", 4, "NYSC not yet")] },
  { key: "grad", label: "Graduation year", open: true, options: [opt("2026", "2026", 31, "Class of 2026"), opt("2025", "2025", 74, "Class of 2025"), opt("2024", "2024", 52, "Class of 2024")] },
  { key: "course", label: "Course", options: [opt("accounting", "Accounting", 58), opt("finance", "Banking and finance", 33), opt("economics", "Economics", 41)] },
  { key: "school", label: "Institution", options: [opt("unilag", "University of Lagos", 22), opt("abu", "Ahmadu Bello University", 14), opt("covenant", "Covenant University", 11), opt("ui", "University of Ibadan", 17)] },
  { key: "city", label: "Location", options: [opt("Lagos", "Lagos", 85), opt("Abuja", "Abuja", 29), opt("Ibadan", "Ibadan", 18)] },
  { key: "langs", label: "Languages", options: [opt("english", "English", 132), opt("yoruba", "Yoruba", 57), opt("igbo", "Igbo", 38), opt("hausa", "Hausa", 30)] },
];

/* what each mode searches for by default (E1-01, E1-03) */
export const DEFAULTS = {
  pros: { q: "Accountant", where: "Lagos", prof: ["accountant"], level: ["mid"], avail: ["now"] },
  grads: { q: "Accountant", where: "", cls: ["first", "upper"], nysc: ["done"], grad: ["2025"] },
};

/* E1-06: the saved searches Folake already has */
export const SAVED = [
  { id: "s1", name: "Mid-level accountants in Lagos", fresh: 4, alerts: "Daily", summary: "Accountant · Mid level · Available now · Lagos", url: "/employer/search.html" },
  { id: "s2", name: "Offshore engineers", fresh: 1, alerts: "Weekly", summary: "Petroleum engineer · Offshore willing · Port Harcourt", url: "/employer/search.html?q=Petroleum+engineer&where=Port+Harcourt&offshore=yes" },
  { id: "s3", name: "Graduate analysts", fresh: 0, alerts: "Off", summary: "First Class or 2:1 · NYSC completed · Lagos", url: "/employer/search.html?for=graduates&cls=first,upper&nysc=done" },
];

/* E1 frames for the preview picker: [key, label, url] */
/* E2 profile view: the full profiles drawn in Figma (Amaka matches the
   professional side's SAMPLE_PROFILE in src/pro/profile.js; Yinka is E2-01b).
   Everyone else gets a lighter profile built from their card (profileOf). */
const SKILLS = ["IFRS reporting", "Month-end close", "Financial modelling", "SAP FICO", "Tax compliance", "Budgeting"];
export const PROFILES = {
  amaka: {
    demand: true, note: "Viewed often this week",
    summary: "Chartered accountant with five years in audit and corporate finance, most recently leading monthly reporting for three business units at Flour Mills of Nigeria. Strong in IFRS reporting and month-end close; cut the close from nine working days to five.",
    roles: [
      { title: "Senior Accountant", company: "Flour Mills of Nigeria", industry: "Manufacturing", dates: "March 2022 to now", points: ["Leads month-end reporting for three business units.", "Cut the close from 9 to 5 working days."] },
      { title: "Accountant", company: "KPMG Nigeria", industry: "Professional services", dates: "September 2019 to February 2022", points: ["Audited manufacturing and consumer goods clients.", "Led fieldwork for teams of three."] },
    ],
    quals: [{ name: "BSc Accounting, second class upper", school: "University of Nigeria, Nsukka", year: 2018 }],
    creds: [{ name: "ICAN, member since 2019", body: "Institute of Chartered Accountants of Nigeria" }],
    skills: SKILLS,
    contact: { phone: "0803 555 0117", email: "amaka.obi@gmail.com", salary: "₦450,000 a month" },
  },
  yinka: {
    summary: "Financial controller with eleven years in FMCG and logistics finance. Runs group reporting, treasury and the annual audit for a 1,200-person food distributor.",
    roles: [
      { title: "Financial Controller", company: "Lekki Foods", industry: "FMCG", dates: "June 2019 to now", points: ["Owns group reporting, treasury and the audit timetable."] },
      { title: "Senior Accountant", company: "KPMG Nigeria", industry: "Professional services", dates: "March 2014 to May 2019", points: ["Audited manufacturing and consumer goods clients.", "Led fieldwork for teams of three."] },
    ],
    quals: [{ name: "BSc Accounting, second class upper", school: "University of Nigeria, Nsukka", year: 2013 }],
    creds: [{ name: "ICAN, member since 2015", body: "Institute of Chartered Accountants of Nigeria" }],
    skills: SKILLS,
  },
};

const CRED_NAMES = {
  ican: ["ICAN", "Institute of Chartered Accountants of Nigeria"],
  acca: ["ACCA", "Association of Chartered Certified Accountants"],
  citn: ["CITN", "Chartered Institute of Taxation of Nigeria"],
};
const PROF_SKILLS = {
  accountant: ["Month-end close", "IFRS reporting", "Budgeting"],
  auditor: ["External audit", "IFRS reporting", "Risk assessment"],
  analyst: ["Financial modelling", "Cost analysis", "Excel"],
  tax: ["Tax compliance", "VAT", "PAYE"],
  engineer: ["Well operations", "Offshore safety", "Production reporting"],
};
const TODAY_YEAR = 2026;

/* the profile for E2: the drawn one, or one built from the person's card */
export function profileOf(p) {
  if (PROFILES[p.id]) return PROFILES[p.id];
  const [role, company] = p.title.split(" at ");
  const industry = PRO_FILTERS.find((g) => g.key === "industry").options.find((o) => o.v === p.industry)?.label;
  const n = PROS.indexOf(p);
  const [first, last] = p.name.toLowerCase().split(" ");
  return {
    demand: p.demand,
    summary: p.blurb,
    roles: [{ title: role, company, industry, dates: `${TODAY_YEAR - Math.min(p.years, 3)} to now`, points: [] }],
    quals: [],
    creds: p.creds.map((c) => ({ name: `${CRED_NAMES[c][0]} member`, body: CRED_NAMES[c][1] })),
    skills: PROF_SKILLS[p.prof] || [],
    contact: { phone: `0803 555 01${String(20 + n).padStart(2, "0")}`, email: `${first}.${last}@gmail.com`, salary: `₦${(150000 + p.years * 50000).toLocaleString("en-NG")} a month` },
  };
}

export const SEARCH_FRAMES = [
  ["e1-01", "E1-01 Search talent", "/employer/search.html"],
  ["e1-02", "E1-02 No results", "/employer/search.html?prof=accountant&level=exec&avail=now&offshore=yes"],
  ["e1-03", "E1-03 Search graduates", "/employer/search.html?for=graduates"],
  ["e1-04", "E1-04 Signed out", "/employer/search.html?as=guest"],
  ["e1-05", "E1-05 Save this search", "/employer/search.html?ask=save"],
  ["e1-06", "E1-06 Saved searches", "/employer/saved-searches.html"],
];

/* E2 frames for the preview picker */
export const PROFILE_FRAMES = [
  ["e2-01", "E2-01 Profile view", "/employer/profile.html?id=amaka"],
  ["e2-01a", "E2-01a Contact released", "/employer/profile.html?id=amaka&state=released"],
  ["e2-01b", "E2-01b Recently placed", "/employer/profile.html?id=yinka"],
];
