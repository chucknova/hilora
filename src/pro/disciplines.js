/**
 * What we verify. The 24 disciplines people see (P0-05, F2 step 3, F8) and
 * their job titles are in discipline-list.js; this file says how each title is
 * checked, and finds titles.
 *
 * SECTORS are the checks behind the scenes: which bodies a title is checked
 * with (credentials.js) and the skill group it gets (dash-data.js). A title no
 * sector covers needs no licence (P1-01c, P2-03c). Which roles need one is our
 * assumption until the client's list says.
 */
import { LIST } from "./discipline-list.js";

export const SECTORS = [
  {
    name: "Accounting and finance", group: "Finance", bodies: "ICAN, ACCA, ANAN, CITN or CPA",
    titles: ["Accountant", "Auditor", "Chartered accountant", "Financial controller", "Tax consultant", "Treasury analyst",
      "Accounts officer", "Forensic accountant", "Finance manager", "Management accountant", "Budget analyst", "Cost accountant",
      "Payroll accountant", "Internal auditor", "External auditor", "Audit associate", "Tax accountant", "Tax adviser",
      "Financial analyst", "Payables officer", "Receivables officer", "Chief financial officer", "Finance director", "Credit controller"],
  },
  { name: "Actuarial science", group: "Finance", bodies: "the IFoA, SOA or the Nigerian Actuarial Society",
    titles: ["Actuary", "Actuarial analyst", "Pricing actuary", "Pensions actuary", "Reserving actuary", "Chief actuary"] },
  {
    name: "Banking", group: "Finance", bodies: "the CIBN",
    titles: ["Relationship manager", "Credit analyst", "Branch manager", "Loan officer", "Compliance officer", "Risk analyst",
      "Treasury dealer", "Trade finance officer", "Operations officer", "Customer service officer", "Bank teller", "Corporate banker",
      "Retail banker", "Anti-money laundering analyst", "Credit risk manager", "Head of operations", "Fixed income dealer",
      "Foreign exchange dealer", "Internal control officer"],
  },
  { name: "Insurance", group: "Finance", bodies: "the CIIN",
    titles: ["Underwriter", "Claims adjuster", "Insurance broker", "Loss adjuster", "Risk surveyor", "Claims officer",
      "Reinsurance analyst", "Insurance agent", "Bancassurance officer"] },
  { name: "Investment and stockbroking", group: "Finance", bodies: "the CIS or SEC registration",
    titles: ["Stockbroker", "Investment analyst", "Portfolio manager", "Fund manager", "Equity research analyst", "Wealth manager", "Investment banker"] },

  { name: "Nursing and midwifery", group: "Health", bodies: "the NMCN",
    titles: ["Registered nurse", "Midwife", "Nurse manager", "Theatre nurse", "ICU nurse", "Public health nurse", "Paediatric nurse"] },
  { name: "Medicine and dentistry", group: "Health", bodies: "the MDCN",
    titles: ["Medical doctor", "General practitioner", "Surgeon", "Paediatrician", "Dentist", "Medical officer", "Resident doctor"] },
  { name: "Pharmacy", group: "Health", bodies: "the PCN",
    titles: ["Pharmacist", "Clinical pharmacist", "Hospital pharmacist", "Community pharmacist", "Regulatory affairs pharmacist"] },
  { name: "Medical laboratory science", group: "Health", bodies: "the MLSCN",
    titles: ["Medical laboratory scientist", "Laboratory manager", "Haematologist", "Microbiologist", "Histopathology scientist"] },
  { name: "Physiotherapy", group: "Health", bodies: "the MRTB",
    titles: ["Physiotherapist", "Sports physiotherapist", "Occupational therapist", "Rehabilitation therapist"] },
  { name: "Radiography", group: "Health", bodies: "the RRBN",
    titles: ["Radiographer", "Sonographer", "Radiation therapist", "CT radiographer"] },
  { name: "Optometry", group: "Health", bodies: "the ODORBN",
    titles: ["Optometrist", "Dispensing optician", "Ophthalmic technician"] },
  { name: "Nutrition and dietetics", group: "Health", bodies: "the IDN",
    titles: ["Dietitian", "Clinical nutritionist", "Public health nutritionist"] },

  { name: "Civil and structural engineering", group: "Engineering and building", bodies: "COREN",
    titles: ["Civil engineer", "Structural engineer", "Site engineer", "Geotechnical engineer", "Highway engineer", "Water resources engineer"] },
  { name: "Mechanical engineering", group: "Engineering and building", bodies: "COREN",
    titles: ["Mechanical engineer", "Maintenance engineer", "HVAC engineer", "Plant engineer", "Design engineer"] },
  { name: "Electrical engineering", group: "Engineering and building", bodies: "COREN",
    titles: ["Electrical engineer", "Power systems engineer", "Instrumentation engineer", "Control engineer", "Substation engineer"] },
  { name: "Chemical engineering", group: "Engineering and building", bodies: "COREN",
    titles: ["Chemical engineer", "Process engineer", "Production engineer", "Quality control engineer"] },
  { name: "Architecture", group: "Engineering and building", bodies: "ARCON",
    titles: ["Architect", "Project architect", "Landscape architect", "Interior architect"] },
  { name: "Quantity surveying", group: "Engineering and building", bodies: "the QSRBN",
    titles: ["Quantity surveyor", "Cost manager", "Contracts manager", "Estimator"] },
  { name: "Estate surveying and valuation", group: "Engineering and building", bodies: "ESVARBON",
    titles: ["Estate surveyor", "Valuer", "Property manager", "Facility manager"] },
  { name: "Town planning", group: "Engineering and building", bodies: "TOPREC",
    titles: ["Town planner", "Urban planner", "Transport planner"] },
  { name: "Building", group: "Engineering and building", bodies: "CORBON",
    titles: ["Builder", "Construction manager", "Building services manager", "Site manager"] },
  { name: "Surveying and geoinformatics", group: "Engineering and building", bodies: "SURCON",
    titles: ["Land surveyor", "GIS analyst", "Hydrographic surveyor"] },

  { name: "Legal practice", group: "Law", bodies: "the NBA and your Call to Bar",
    titles: ["Lawyer", "Solicitor", "Legal adviser", "In-house counsel", "Litigation associate", "Head of legal", "Barrister"] },
  { name: "Company secretarial", group: "Law", bodies: "ICSAN",
    titles: ["Company secretary", "Corporate governance officer", "Board secretary"] },

  { name: "Software engineering", group: "Tech", bodies: "CPN",
    titles: ["Software engineer", "Backend engineer", "Frontend engineer", "Mobile developer", "DevOps engineer", "QA engineer"] },
  { name: "Data and analytics", group: "Tech", bodies: "CPN",
    titles: ["Data analyst", "Data scientist", "Data engineer", "Business intelligence analyst"] },
  { name: "Cybersecurity", group: "Tech", bodies: "CPN, CISSP or CISM",
    titles: ["Security analyst", "Penetration tester", "Information security manager", "SOC analyst"] },
  { name: "IT infrastructure", group: "Tech", bodies: "CPN",
    titles: ["Network engineer", "Systems administrator", "Cloud engineer", "IT support engineer"] },

  { name: "Petroleum engineering", group: "Oil and gas", bodies: "COREN or the SPE",
    titles: ["Petroleum engineer", "Reservoir engineer", "Drilling engineer", "Production technologist", "Completions engineer"] },
  { name: "Geoscience", group: "Oil and gas", bodies: "COMEG",
    titles: ["Geologist", "Geophysicist", "Petrophysicist", "Mud logger"] },
  { name: "Health, safety and environment", group: "Oil and gas", bodies: "ISPON, NEBOSH or IOSH",
    titles: ["HSE officer", "HSE manager", "Safety engineer", "Environmental officer"] },
  { name: "Offshore operations", group: "Oil and gas", bodies: "OPITO and COREN",
    titles: ["Offshore engineer", "Offshore installation manager", "Marine engineer", "Subsea engineer", "Rig supervisor"] },

  { name: "Human resources", group: null, bodies: "the CIPM",
    titles: ["HR manager", "HR business partner", "Recruiter", "Talent acquisition lead", "Learning and development manager"] },
  { name: "Procurement and supply chain", group: null, bodies: "the CIPSMN or CIPS",
    titles: ["Procurement officer", "Buyer", "Supply chain manager", "Category manager"] },
  { name: "Logistics and transport", group: null, bodies: "the CILT",
    titles: ["Logistics manager", "Fleet manager", "Warehouse manager", "Freight coordinator"] },
  { name: "Marketing", group: null, bodies: "the NIMN",
    titles: ["Marketing manager", "Brand manager", "Product marketing manager", "Digital marketing manager"] },
  { name: "Public relations", group: null, bodies: "the NIPR",
    titles: ["PR manager", "Communications officer", "Corporate communications lead"] },
  { name: "Teaching", group: null, bodies: "the TRCN",
    titles: ["Teacher", "Head teacher", "Lecturer", "Curriculum developer"] },
  { name: "Management consulting", group: null, bodies: "the IMC",
    titles: ["Management consultant", "Strategy analyst", "Business analyst"] },
  { name: "Veterinary medicine", group: null, bodies: "the VCN",
    titles: ["Veterinary doctor", "Veterinary surgeon"] },
  { name: "Statistics", group: null, bodies: "the NSS",
    titles: ["Statistician", "Biostatistician", "Survey statistician"] },
  { name: "Aviation", group: null, bodies: "the NCAA",
    titles: ["Airline pilot", "Captain (aviation)", "First officer", "Aircraft maintenance engineer"] },
  { name: "Mining", group: "Engineering and building", bodies: "COMEG",
    titles: ["Mining engineer", "Mineral processing engineer"] },
];

/* titles from the client's longer list that are checked like a sector above */
const ALSO_CHECKED = {
  "Accounting and finance": ["Group finance director", "Finance controller", "Financial accountant", "Group accountant", "Tax manager", "Internal audit manager", "Head of internal audit", "Chief financial officer (CFO)"],
  Banking: ["Head of retail banking", "Corporate banking manager"],
  Insurance: ["Underwriting manager", "Claims director", "Reinsurance specialist", "Insurance operations manager"],
  "Investment and stockbroking": ["Investment banking associate", "Investment banking director"],
  "Nursing and midwifery": ["Director of nursing", "Clinical nurse specialist", "Neonatal nurse"],
  "Medicine and dentistry": ["Consultant physician", "Cardiologist", "Radiologist", "Anaesthetist", "Medical director", "Clinical director"],
  Pharmacy: ["Pharmaceutical director"],
  Physiotherapy: ["Speech therapist", "Audiologist", "Paediatric occupational therapist", "Paediatric speech therapist"],
  "Civil and structural engineering": ["Engineering manager", "Engineering director", "Principal engineer", "Project engineer", "Environmental engineer"],
  "Mechanical engineering": ["Building services engineer", "Aerospace engineer", "Manufacturing engineer", "Industrial engineer"],
  "Electrical engineering": ["Instrumentation & control engineer", "Industrial automation engineer", "Renewable energy engineer", "Grid engineer", "Telecommunications engineer"],
  Architecture: ["Principal architect"],
  "Quantity surveying": ["Construction cost manager", "Cost consultant"],
  "Estate surveying and valuation": ["Valuation surveyor"],
  "Legal practice": ["General counsel", "Chief legal officer", "Legal director", "Senior corporate counsel", "Corporate lawyer", "Litigation counsel", "Commercial counsel", "Regulatory counsel"],
  "Company secretarial": ["Corporate secretary"],
  "Petroleum engineering": ["Well engineer", "Pipeline engineer", "Well intervention engineer", "Completion engineer", "Drilling fluids engineer", "Cementing engineer", "Flow assurance engineer", "Pipeline integrity engineer", "Drilling manager", "Drilling superintendent"],
  Geoscience: ["Exploration geologist"],
  "Health, safety and environment": ["HSE director", "HSE advisor", "Safety superintendent", "QHSE manager", "Process safety manager", "Occupational hygienist"],
  "Offshore operations": ["Reliability engineer", "Naval architect", "Rotating equipment engineer", "Offshore project engineer", "Offshore construction manager", "Offshore maintenance manager", "Subsea project manager", "Marine superintendent", "ROV supervisor", "ROV pilot technician"],
  "Procurement and supply chain": ["Procurement director", "Procurement manager", "Sourcing manager"],
  Teaching: ["Primary school teacher", "Secondary school teacher", "Subject teacher", "Special education teacher", "School principal", "Vice principal"],
  "Veterinary medicine": ["Veterinary specialist"],
};

/* the graduate track: open to any discipline, checked with a degree and NYSC */
export const GRADUATE = {
  name: "Graduate track",
  titles: ["Graduate trainee", "Graduate intern", "NYSC corps member", "Fresh graduate"],
};

const checks = new Map();
for (const s of SECTORS) for (const t of [...s.titles, ...(ALSO_CHECKED[s.name] || [])]) if (!checks.has(t.toLowerCase())) checks.set(t.toLowerCase(), s);
const HR = SECTORS.find((s) => s.name === "Human resources");

/* the 24 disciplines, A to Z: [{ name, titles }] */
export const DISCIPLINES = LIST.map(([name, titles]) => ({ name, titles }));

/**
 * Every title: { title, discipline, sector, bodies, graduate }. `sector` is the
 * check; without one it's the discipline's name and `bodies` is empty.
 */
const flat = [
  ...DISCIPLINES.flatMap(({ name, titles }) =>
    titles.map((title) => {
      const s = name === HR.name ? HR : checks.get(title.toLowerCase());
      return { title, discipline: name, sector: s?.name || name, bodies: s?.bodies || "", graduate: false };
    }),
  ),
  ...GRADUATE.titles.map((title) => ({ title, discipline: GRADUATE.name, sector: GRADUATE.name, bodies: "", graduate: true })),
];

/**
 * Titles with a word that starts with `text`: a whole word first ("coo" finds
 * Chief operating officer (COO)), then titles that start with it, then the
 * rest, each in list order.
 */
export function searchTitles(text) {
  const q = text.trim().toLowerCase();
  if (!q) return [];
  const ranks = [[], [], []];
  for (const t of flat) {
    const lower = t.title.toLowerCase();
    const words = lower.split(/[^a-z0-9&]+/);
    if (q.length < 5 && words.includes(q) && !lower.startsWith(q)) ranks[0].push(t);
    else if (lower.startsWith(q)) ranks[1].push(t);
    else if (words.some((w) => w.startsWith(q)) || ` ${lower}`.includes(` ${q}`)) ranks[2].push(t);
  }
  return ranks.flat();
}

/* the suggestions under the job title box. If they'd all be from one
   discipline, the last one comes from another (P0-02, "Key account manager") */
export function matchTitles(text, limit = 4) {
  if (text.trim().length < 2) return [];
  const all = searchTitles(text);
  const top = all.slice(0, limit);
  if (all.length > limit && top.every((t) => t.discipline === top[0].discipline)) {
    const known = new Set(all.filter((t) => t.discipline === top[0].discipline).map((t) => t.title));
    const other = all.filter((t) => !known.has(t.title));
    const next = other.filter((t) => t.discipline === other[0].discipline).sort((a, b) => a.title.length - b.title.length)[0];
    if (next) top[limit - 1] = next;
  }
  return top;
}

/* an exact title (any case, with or without its "(COO)"), or null. Some titles
   are in two disciplines: `discipline` says which one is meant */
export function findTitle(text, discipline) {
  const q = (text || "").trim().toLowerCase();
  if (!q) return null;
  const same = flat.filter((t) => t.title.toLowerCase() === q);
  const hits = same.length ? same : flat.filter((t) => t.title.toLowerCase().replace(/\s*\([^)]*\)$/, "") === q);
  return hits.find((t) => t.discipline === discipline) || hits[0] || null;
}

/* what the account keeps for a picked title */
export const titleRecord = (t) => ({ title: t.title, discipline: t.discipline, sector: t.sector, bodies: t.bodies, graduate: t.graduate });

/* nannies and the like join as contractors (P0-04a) */
export const isChildcare = (text) => /^(live-?in |live-?out |night |part-?time |full-?time )?(nann(y|ies)|child ?minders?|child ?carers?|baby ?-?sitters?|au ?-?pairs?|childcare (worker|provider|assistant)s?)$/i.test(text.trim());

/* the select with every title, grouped by discipline (F2 step 3, F8) */
const twice = new Set(flat.map((t) => t.title).filter((t, i, all) => all.indexOf(t) !== i));
const valueOf = (title, discipline) => (twice.has(title) ? `${title}|${discipline}` : title);
const safe = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
export function titleOptions(value, discipline, { graduate = true, skip = [] } = {}) {
  const now = value ? findTitle(value, discipline) : null;
  return `<option value=""></option>${[...DISCIPLINES, ...(graduate ? [GRADUATE] : [])]
    .map((d) => `<optgroup label="${safe(d.name)}">${d.titles
      .filter((t) => !skip.includes(t))
      .map((t) => `<option value="${safe(valueOf(t, d.name))}"${now?.title === t && now.discipline === d.name ? " selected" : ""}>${safe(t)}</option>`)
      .join("")}</optgroup>`)
    .join("")}`;
}
export const titleFromOption = (v) => findTitle(...String(v).split("|"));

/* "Do you also work as any of these?": the Figma lists, else the nearest
   titles in the same discipline, ones with the same check first */
const ALSO = {
  Accountant: ["Auditor", "Financial analyst", "Tax adviser", "Financial controller"],
  "Offshore engineer": ["Subsea engineer", "Reliability engineer", "Marine engineer", "Naval architect"],
  "Business operations manager": ["Operations manager", "Service delivery manager", "Process improvement manager", "Shared services manager"],
};
export function alsoFor(title, discipline) {
  if (ALSO[title]) return ALSO[title];
  const me = findTitle(title, discipline);
  if (!me || me.graduate) return [];
  const mates = flat.filter((t) => t.discipline === me.discipline);
  const at = mates.indexOf(me);
  return mates
    .map((t, i) => ({ t, far: Math.abs(i - at) + (t.sector === me.sector ? 0 : 100) }))
    .filter(({ t }) => t !== me)
    .sort((a, b) => a.far - b.far)
    .slice(0, 4)
    .map(({ t }) => t.title);
}

/* "HR manager" -> "HR manager", "Chief operating officer (COO)" -> "chief operating officer" */
export function lowerTitle(text) {
  const shout = text === text.toUpperCase();
  return text
    .trim()
    .replace(/\s*\([^)]*\)$/, "")
    .split(" ")
    .map((w) => (/[A-Z].*[A-Z]/.test(w) && !(shout && w.length > 3) ? w : w === "Montessori" ? w : w.toLowerCase()))
    .join(" ");
}

/* "Driver" -> "drivers", "HR manager" -> "HR managers", "Head of strategy" ->
   "heads of strategy", "Chief operating officer (COO)" -> "chief operating officers" */
export function plural(text) {
  const t = lowerTitle(text);
  const [, w, rest] = /^(.+?)((?: (?:of|to|in) |-in-).*)?$/.exec(t) || [null, t, ""];
  const many = /(s|sh|ch|x|z)$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? `${w.slice(0, -1)}ies` : `${w}s`;
  return many + (rest || "");
}
