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

import { madePerson } from "./professions.js";

export const PROS = [
  { id: "amaka", pron: "she", name: "Amaka Obi", title: "Senior Accountant at Flour Mills of Nigeria", years: 5, place: "Ikoyi, Lagos", city: "Lagos", photo: "/assets/pro/amaka.webp", blur: "/assets/employer/s/blur-1.webp",
    blurb: "Chartered accountant with five years in audit and corporate finance. Led the year-end close for a ₦4bn manufacturer.",
    prof: "accountant", level: "mid", avail: "now", industry: "manufacturing", langs: ["english", "igbo"], creds: ["ican"], auth: "citizen", offshore: "no", boosted: true },
  { id: "ngozi", pron: "she", name: "Ngozi Adeyemi", title: "Finance Manager at Kestrel Logistics", years: 5, place: "Lagos", city: "Lagos",
    blurb: "Runs month-end reporting, budgets and payroll for a 300-person logistics group. Cut the close from 12 days to 6.",
    prof: "accountant", level: "mid", avail: "now", industry: "logistics", langs: ["english", "yoruba"], creds: ["ican"], auth: "citizen", offshore: "no", demand: true },
  { id: "ibrahim", pron: "he", name: "Ibrahim Sule", title: "Tax Accountant at Adewale and Co", years: 4, place: "Ikeja, Lagos", city: "Lagos", photo: "/assets/employer/s/ibrahim.webp", blur: "/assets/employer/s/blur-2.webp",
    blurb: "Handles VAT, company income tax and FIRS filings for mid-size firms. Calm under deadline.",
    prof: "accountant", level: "mid", avail: "now", industry: "services", langs: ["english", "hausa"], creds: ["ican", "citn"], auth: "citizen", offshore: "no" },
  { id: "chidinma", pron: "she", name: "Chidinma Eze", title: "Audit Associate at Pryor Audit Services", years: 3, place: "Victoria Island, Lagos", city: "Lagos",
    blurb: "Three years in external audit across banking and retail, now looking for an in-house finance role.",
    prof: "accountant", level: "mid", avail: "now", industry: "banking", langs: ["english", "igbo"], creds: ["acca"], auth: "citizen", offshore: "no" },
  { id: "yinka", pron: "he", name: "Yinka Balogun", title: "Financial Controller at Lekki Foods", years: 11, place: "Lagos", city: "Lagos",
    blurb: "Hired through Hilora this month.",
    prof: "accountant", level: "mid", avail: "now", industry: "manufacturing", langs: ["english", "yoruba"], creds: ["ican"], auth: "citizen", offshore: "no", placed: true },
  /* filled in */
  { id: "tunde", pron: "he", name: "Tunde Bakare", title: "Head of Finance at Coral Retail", years: 12, place: "Lekki, Lagos", city: "Lagos",
    blurb: "Twelve years leading finance teams in retail. Took a 40-store chain through its first external audit.",
    prof: "accountant", level: "exec", avail: "month", industry: "retail", langs: ["english", "yoruba"], creds: ["ican", "acca"], auth: "citizen", offshore: "no" },
  { id: "funmi", pron: "she", name: "Funmilayo Ade", title: "Senior Auditor at Pryor Audit Services", years: 7, place: "Yaba, Lagos", city: "Lagos",
    blurb: "Leads audit fieldwork for banks and insurers. Trains new associates on sampling and working papers.",
    prof: "auditor", level: "senior", avail: "offers", industry: "banking", langs: ["english", "yoruba"], creds: ["ican"], auth: "citizen", offshore: "no" },
  { id: "emeka", pron: "he", name: "Emeka Nwosu", title: "Financial Analyst at Harbour Energy", years: 4, place: "Port Harcourt", city: "Port Harcourt",
    blurb: "Builds cost models for offshore projects. Has done two-week rotations on platform during audits.",
    prof: "analyst", level: "mid", avail: "month", industry: "energy", langs: ["english", "igbo"], creds: ["acca"], auth: "citizen", offshore: "yes" },
  { id: "aisha", pron: "she", name: "Aisha Bello", title: "Tax Adviser at Bello and Partners", years: 2, place: "Abuja", city: "Abuja",
    blurb: "Advises small firms on PAYE, VAT and tax incentives. Two years with a mid-size Abuja practice.",
    prof: "tax", level: "entry", avail: "now", industry: "services", langs: ["english", "hausa"], creds: ["citn"], auth: "citizen", offshore: "no" },
  { id: "kunle", pron: "he", name: "Kunle Adebayo", title: "Accountant at Kestrel Logistics", years: 8, place: "Apapa, Lagos", city: "Lagos",
    blurb: "Looks after accounts payable and fleet costs for a busy port business. Moved the team onto cloud accounting.",
    prof: "accountant", level: "senior", avail: "now", industry: "logistics", langs: ["english", "yoruba"], creds: ["ican"], auth: "work-permit", offshore: "no" },
  { id: "bayo", pron: "he", name: "Bayo Ibe", title: "Petroleum Engineer at Harbour Energy", years: 6, place: "Port Harcourt", city: "Port Harcourt",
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
  { id: "s1", name: "Mid-level accountants in Lagos", fresh: 4, alerts: "Daily", summary: "Accountant · Mid level · Available now · Lagos", url: "/employer/search.html?q=Accountant&where=Lagos&prof=accountant&level=mid&avail=now" },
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
  site: ["Site records", "Health and safety", "Material counts"],
  tax: ["Tax compliance", "VAT", "PAYE"],
  engineer: ["Well operations", "Offshore safety", "Production reporting"],
};
const TODAY_YEAR = 2026;

/* graduates: their degree and NYSC certificate stand in for work history */
function gradProfile(p) {
  const [degree, school] = p.blurb.split(". ")[0].split(", ");
  const cls = GRAD_FILTERS[0].options.find((o) => o.v === p.cls).label;
  const [first, last] = p.name.toLowerCase().split(" ");
  return {
    summary: p.blurb, roles: [], skills: ["Microsoft Excel", "Report writing", "Data analysis"],
    quals: [{ name: `${degree}, ${cls}`, school, year: p.year }],
    creds: [{ name: `${degree} certificate`, body: school }, ...(p.nysc === "done" ? [{ name: "NYSC discharge certificate", body: "National Youth Service Corps" }] : [])],
    contact: { phone: `0803 555 01${10 + GRADS.indexOf(p)}`, email: `${first}.${last}@gmail.com`, salary: "₦180,000 a month" },
  };
}

/* the profile for E2: the drawn one, or one built from the person's card */
export function profileOf(p) {
  if (PROFILES[p.id]) return PROFILES[p.id];
  if (p.cls) return gradProfile(p);
  const [role, company] = p.title.split(" at ");
  const industry = PRO_FILTERS.find((g) => g.key === "industry").options.find((o) => o.v === p.industry)?.label || (p.industry === "construction" ? "Construction" : undefined);
  const n = PEOPLE.indexOf(p);
  const [first, last] = p.name.toLowerCase().split(" ");
  return {
    demand: p.demand,
    summary: p.blurb,
    roles: [{ title: role, company, industry, dates: `${TODAY_YEAR - Math.min(p.years, 3)} to now`, points: [] }],
    quals: [],
    creds: p.creds.map((c) => ({ name: `${CRED_NAMES[c][0]} member`, body: CRED_NAMES[c][1] })),
    skills: p.skills || PROF_SKILLS[p.prof] || [],
    contact: { phone: `0803 555 01${String(p.line ?? (20 + n) % 100).padStart(2, "0")}`, email: `${first}.${last}@gmail.com`, salary: `₦${(150000 + p.years * 50000).toLocaleString("en-NG")} a month` },
  };
}

export const SEARCH_FRAMES = [
  ["e1-01", "E1-01 Search talent", "/employer/search.html?plan=sample"],
  ["e1-01a", "E1-01a Choose professions", "/employer/search.html?plan=sample&ask=professions"],
  ["e1-01b", "E1-01b On Starter", "/employer/search.html?plan=starter"],
  ["e1-01c", "E1-01c Upgrade to Growth", "/employer/search.html?plan=starter&ask=growth"],
  ["e1-01d", "E1-01d Upgrade to Enterprise", "/employer/search.html?plan=starter&ask=enterprise"],
  ["e1-02", "E1-02 No results", "/employer/search.html?plan=sample&prof=accountant&level=exec&avail=now&offshore=yes"],
  ["e1-03", "E1-03 Search graduates", "/employer/search.html?for=graduates"],
  ["e1-04", "E1-04 Signed out", "/employer/search.html?as=guest"],
  ["e1-05", "E1-05 Save this search", "/employer/search.html?plan=sample&ask=save"],
  ["e1-06", "E1-06 Saved searches", "/employer/saved-searches.html?plan=sample"],
];

/* E2 frames for the preview picker */
export const PROFILE_FRAMES = [
  ["e2-01", "E2-01 Profile view", "/employer/profile.html?plan=sample&id=amaka"],
  ["e2-01a", "E2-01a Contact released", "/employer/profile.html?plan=sample&id=amaka&state=released"],
  ["e2-01b", "E2-01b Recently placed", "/employer/profile.html?id=yinka"],
];

/* E4 shortlists: people who are on Okafor Logistics' shortlists but aren't
   among the search sample (so E1's results stay as drawn). Names and roles
   are Figma's (E4-01a, E4-05, E4-07); "role" is the short line under the
   name in the pipeline when it differs from the job title. Offshore
   engineers are filled in to make up that list's 9. */
const x = (id, name, title, years, city, prof, level, industry, creds, pron, blurb, more = {}) =>
  ({ id, name, title, years, place: city, city, prof, level, avail: "now", industry, langs: ["english"], creds, auth: "citizen", offshore: prof === "engineer" ? "yes" : "no", pron, blurb, ...more });
export const SHORTLISTED = [
  x("kunle-a", "Kunle Ajayi", "Head of Finance at Marlow Shipping", 10, "Lagos", "accountant", "exec", "logistics", ["ican"], "he", "Ten years in shipping finance. Runs treasury, budgeting and the group audit for a port operator."),
  x("zainab", "Zainab Bello", "Financial Controller at Coral Retail", 8, "Lagos", "accountant", "senior", "retail", ["ican", "acca"], "she", "Eight years in retail and audit. Owns the monthly close and the external audit for a 40-store chain."),
  x("femi", "Femi Otun", "Finance Manager at Kestrel Logistics", 6, "Lagos", "accountant", "senior", "logistics", ["ican"], "he", "Runs management accounts and fleet costing for a haulage business with 200 trucks."),
  x("ada", "Ada Nwosu", "Head of Finance at Bright Pharma", 11, "Lagos", "accountant", "exec", "manufacturing", ["acca"], "she", "Eleven years in manufacturing finance. Took a drug maker through its first IFRS 16 adoption."),
  x("tunde-o", "Tunde Okoro", "Chief Financial Officer at Bazaar Retail Group", 15, "Lagos", "accountant", "exec", "retail", ["ican", "acca"], "he", "Fifteen years in retail finance, the last five as CFO of a 60-store group.", { role: "CFO, retail group" }),
  x("ola", "Ola Hassan", "Finance Director at Westgate Freight", 13, "Lagos", "accountant", "exec", "logistics", ["ican"], "he", "Finance director for a freight forwarder with offices in Lagos, Accra and Abidjan."),
  x("ifeoma", "Ifeoma Obi", "Financial Controller at Delta Agro Foods", 9, "Lagos", "accountant", "senior", "manufacturing", ["ican"], "she", "Nine years in FMCG. Leads reporting, tax and the audit timetable for a food processor."),
  x("segun", "Segun Adebayo", "Group Finance Manager at Atlas Haulage", 8, "Lagos", "accountant", "senior", "logistics", ["ican"], "he", "Consolidates five subsidiaries every month and runs the group budget for a haulage group."),
  x("hauwa-m", "Hauwa Musa", "Finance Director at Northern Cargo", 14, "Abuja", "accountant", "exec", "logistics", ["ican", "citn"], "she", "Fourteen years in logistics and tax. Finance director of a cargo airline's ground business."),
  x("bola", "Bola Fashola", "Financial Controller at Flour Mills of Nigeria", 5, "Lagos", "accountant", "mid", "manufacturing", ["ican"], "he", "Five years in manufacturing finance and audit. Runs the monthly close for two mills.", { photo: "/assets/employer/sl/bola.jpg", blur: "/assets/employer/s/blur-4.webp" }),
  x("ifeanyi", "Ifeanyi Eze", "Offshore Production Engineer at Harbour Energy", 7, "Port Harcourt", "engineer", "senior", "energy", [], "he", "Seven years on production platforms. Leads shift handovers on 28-day rotations."),
  x("dapo", "Dapo Ogundipe", "Drilling Engineer at Delta Marine", 9, "Port Harcourt", "engineer", "senior", "energy", [], "he", "Plans and supervises offshore wells. Nine years across shallow and deep water."),
  x("musa", "Musa Abdullahi", "Subsea Engineer at Harbour Energy", 6, "Port Harcourt", "engineer", "senior", "energy", [], "he", "Six years on subsea installation and inspection campaigns."),
  x("efe", "Efe Omoregie", "Process Engineer at Warri Refining", 5, "Warri", "engineer", "mid", "energy", [], "she", "Five years in process safety and plant optimisation. Open to offshore rotations."),
  x("nnamdi", "Nnamdi Uche", "Petroleum Engineer at Delta Marine", 4, "Port Harcourt", "engineer", "mid", "energy", [], "he", "Four years in well testing and production reporting offshore."),
  x("rotimi", "Rotimi Alade", "Instrumentation Engineer at Harbour Energy", 8, "Port Harcourt", "engineer", "senior", "energy", [], "he", "Eight years maintaining control systems on offshore platforms."),
  x("sani", "Sani Garba", "Reservoir Engineer at Delta Marine", 10, "Port Harcourt", "engineer", "exec", "energy", [], "he", "Ten years in reservoir modelling and field development plans."),
  x("ebere", "Ebere Nnaji", "HSE Engineer at Harbour Energy", 6, "Port Harcourt", "engineer", "senior", "energy", [], "she", "Six years running offshore safety audits and permit-to-work systems."),
  /* E11: referred by a scout for the Finance Director mandate. Not on Hilora,
     so no profile; "referred" is the mandate id (mandates.js has the rest) */
  x("halima", "Halima Yusuf", "Finance Director, FMCG group", 12, "Lagos", "accountant", "exec", "manufacturing", ["acca"], "she", "Twelve years in finance, six as FD of a listed FMCG group.", { referred: "finance-director" }),
  x("tolu", "Tolu Adeniran", "Group Financial Controller", 10, "Lagos", "accountant", "senior", "logistics", ["ican"], "they", "Ten years in group reporting for a logistics holding company.", { referred: "finance-director" }),
];

/* The free month sample's shortlists (free-month.js): up to 2 years' experience,
   which is what Starter covers. */
const JUNIORS = [
  x("hauwa-b", "Hauwa Bala", "Junior Accountant at Northern Cargo", 2, "Abuja", "accountant", "entry", "logistics", [], "she", "Two years posting ledgers and reconciling accounts for a cargo business."),
  x("kunle-j", "Kunle Arowolo", "Accounts Assistant at Marlow Shipping", 1, "Lagos", "accountant", "entry", "logistics", [], "he", "One year in accounts payable at a port operator. Studying for ICAN."),
  x("amara", "Amarachi Obi", "Junior Accountant at Lekki Foods", 2, "Lagos", "accountant", "entry", "manufacturing", [], "she", "Two years in stock and cost accounting. Passed the ICAN Skills level."),
  x("segun-a", "Segun Afolabi", "Accounts Assistant at Atlas Haulage", 1, "Lagos", "accountant", "entry", "logistics", [], "he", "One year on fleet costing and fuel reconciliations for a haulage group."),
  x("bolaji", "Bolaji Fasasi", "Junior Accountant at Delta Agro Foods", 2, "Lagos", "accountant", "entry", "manufacturing", [], "he", "Two years helping run month-end at a food distributor."),
  x("chioma-n", "Chioma Nwankwo", "Accounts Assistant at Coral Retail", 1, "Lagos", "accountant", "entry", "retail", [], "she", "One year on daily sales reconciliations for 12 shops."),
  x("yusuf", "Yusuf Lawal", "Junior Accountant at Kestrel Logistics", 2, "Lagos", "accountant", "entry", "logistics", [], "he", "Two years in accounts receivable and customer statements."),
  x("temi-o", "Temi Olatunji", "Payroll Assistant at Bright Pharma", 2, "Lagos", "accountant", "entry", "manufacturing", [], "they", "Two years running payroll and PAYE for 300 staff."),
  x("david-e", "David Effiong", "Accounts Assistant at Westgate Freight", 1, "Lagos", "accountant", "entry", "logistics", [], "he", "One year processing supplier invoices and customs payments."),
  x("aminat", "Aminat Salami", "Junior Accountant at Bazaar Retail Group", 2, "Ibadan", "accountant", "entry", "retail", [], "she", "Two years on bank reconciliations and petty cash for eight branches."),
  x("obinna", "Obinna Agu", "Tax Assistant at Adewale and Co", 2, "Lagos", "tax", "entry", "services", [], "he", "Two years preparing VAT and withholding tax returns."),
  x("grace", "Grace Udoh", "Accounts Assistant at Flour Mills of Nigeria", 1, "Lagos", "accountant", "entry", "manufacturing", [], "she", "One year in stock counts and cost reports."),
  x("ngozi-u", "Ngozi Umeh", "Audit Trainee at Pryor Audit Services", 1, "Lagos", "auditor", "entry", "services", [], "she", "One year on fieldwork for retail and manufacturing audits."),
  x("samuel", "Samuel Oyedele", "Audit Trainee at Adewale and Co", 1, "Lagos", "auditor", "entry", "services", [], "he", "One year testing controls and writing up working papers."),
  x("farida", "Farida Mohammed", "Audit Assistant at Bello and Partners", 2, "Abuja", "auditor", "entry", "services", [], "she", "Two years on public sector and charity audits."),
  x("emmanuel", "Emmanuel Okon", "Site Assistant at Harbour Civil Works", 2, "Lagos", "site", "entry", "construction", [], "he", "Two years supporting site engineers on warehouse builds."),
  x("sadiq", "Sadiq Umar", "Site Assistant at Northgate Builders", 1, "Abuja", "site", "entry", "construction", [], "he", "One year keeping daily site records and material counts."),
  x("blessing", "Blessing Akpan", "Site Clerk at Harbour Civil Works", 2, "Lagos", "site", "entry", "construction", [], "she", "Two years on deliveries, timesheets and site registers."),
  x("kelvin", "Kelvin Osagie", "Site Assistant at Benin Road Works", 1, "Benin City", "site", "entry", "construction", [], "he", "One year setting out and checking levels on road jobs."),
  x("ruth", "Ruth Danladi", "Safety Assistant at Northgate Builders", 2, "Abuja", "site", "entry", "construction", [], "she", "Two years running toolbox talks and safety checks."),
  x("ismail", "Ismail Bakare", "Site Assistant at Lekki Homes", 2, "Lagos", "site", "entry", "construction", [], "he", "Two years on housing sites, from foundations to handover."),
  x("chuka", "Chuka Nwosu", "Store Assistant at Harbour Civil Works", 1, "Lagos", "site", "entry", "construction", [], "he", "One year managing a site store and issuing tools."),
  x("peace", "Peace Ibekwe", "Site Clerk at Lekki Homes", 1, "Lagos", "site", "entry", "construction", [], "she", "One year on site registers and progress photos."),
  x("wale", "Wale Adigun", "Site Assistant at Ibadan Structures", 2, "Ibadan", "site", "entry", "construction", [], "he", "Two years on concrete works and quality checks."),
];

/* E1-01b's and E1-04's cards: juniors, and two people only Enterprise opens */
const MORE = [
  x("dele", "Dele Adeyinka", "Junior Accountant at Zenith Foods", 2, "Lagos", "accountant", "entry", "manufacturing", [], "he", "Handles supplier invoices and bank reconciliations for a food maker. Studying for ICAN.", { place: "Surulere, Lagos", photo: "/assets/employer/s/dele.webp", boosted: true, demand: true }),
  x("halima-b", "Halima Bello", "Accounts Assistant at Marina Clinics", 1, "Lagos", "accountant", "entry", "services", [], "she", "Runs petty cash, receipts and weekly reports for three clinics.", { place: "Victoria Island, Lagos" }),
  x("funmi-a", "Funmi Adeoye", "Audit Trainee at Pryor Audit Services", 1, "Lagos", "accountant", "entry", "services", [], "she", "Joins field audits for retail clients. Strong in Excel and stock counts.", { place: "Ikeja, Lagos" }),
  x("bisi", "Bisi Alabi", "Finance Manager at Coral Retail", 8, "Lagos", "accountant", "senior", "retail", ["ican"], "she", "Runs reporting and cash flow for a 40-store retailer. Eight years in retail finance.", { photo: "/assets/employer/s/bisi.webp", blur: "/assets/employer/s/blur-3.webp" }),
  x("deji", "Deji Salako", "Senior Accountant at Westgate Freight", 7, "Lagos", "accountant", "senior", "logistics", ["ican"], "he", "Looks after group accounts and tax for a freight forwarder.", { place: "Ikoyi, Lagos" }),
];

/* everyone an employer can meet: the search sample, the shortlisted, juniors, graduates */
export const PEOPLE = [...PROS, ...SHORTLISTED, ...JUNIORS, ...MORE];
export const personOf = (id) => PEOPLE.find((p) => p.id === id) || GRADS.find((p) => p.id === id) || madePerson(id);
/* who search looks through. The shortlisted only come up for their exact job
   title (search.js), so E1-01 stays as drawn */
export const SEARCHABLE = [...PROS, ...MORE, ...JUNIORS];
/* the order Figma draws people above the plan in (E1-01b); the rest follow */
export const LOCKED_FIRST = ["ibrahim", "bisi", "deji"];
/* the short line under a name in the pipeline: "Finance Manager" */
export const roleOf = (p) => p.role || p.title.split(" at ")[0];

/* E4-01 Okafor Logistics' shortlists, as drawn. Each person has a stage:
   shortlisted | requested | conversation | interviewing | hired | notfit,
   added (when they were saved; after 5 days with no contact the dashboard
   says so), and dates as "YYYY-MM-DD": sent (contact requested), reminder,
   interview, starts (hired). "note" is the employer's private note (E4-05). */
export const SHORTLISTS = [
  { id: "finance-director", name: "Finance Director", people: [
    { id: "halima", stage: "shortlisted" }, /* E11-06: referred by a scout */
    { id: "tolu", stage: "shortlisted" },
    { id: "ngozi", stage: "shortlisted", reminder: "2026-12-18" },
    { id: "kunle-a", stage: "shortlisted", reminder: "2026-12-08" },
    { id: "zainab", stage: "shortlisted" },
    { id: "femi", stage: "shortlisted" },
    { id: "ada", stage: "shortlisted" },
    { id: "tunde-o", stage: "requested", sent: "2026-12-09" },
    { id: "ola", stage: "requested", sent: "2026-12-08" },
    { id: "ifeoma", stage: "requested", sent: "2026-12-05" },
    { id: "segun", stage: "conversation", reminder: "2026-12-12" },
    { id: "hauwa-m", stage: "conversation" },
    { id: "bola", stage: "interviewing", interview: "2026-12-18", note: "Strong on audit. Asked about relocation support. Second round with the CFO." },
    { id: "emeka", stage: "hired", starts: "2027-01-05" },
    { id: "ibrahim", stage: "notfit" },
  ] },
  { id: "audit-seniors", name: "Audit seniors", people: [
    { id: "amaka", stage: "shortlisted" },
    { id: "zainab", stage: "shortlisted" },
    { id: "funmi", stage: "shortlisted" },
  ] },
  { id: "offshore-engineers", name: "Offshore engineers", people: ["bayo", "ifeanyi", "dapo", "musa", "efe", "nnamdi", "rotimi", "sani", "ebere"].map((id) => ({ id, stage: "shortlisted" })) },
  { id: "graduates", name: "Graduates to watch", people: ["tobi", "kelechi", "hauwa-d"].map((id) => ({ id, stage: "shortlisted" })) },
];
