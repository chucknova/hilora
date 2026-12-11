/**
 * The 42 accredited disciplines (sectors) we verify, grouped by the filter chips
 * on P0-05, with the bodies we check against and the job titles in each.
 * Accounting and finance, Actuarial science, Banking, Insurance and Investment
 * follow the Figma panel (24, 6, 19, 9 and 7 titles); the rest are sample data.
 */
export const GROUPS = ["Finance", "Health", "Engineering and building", "Law", "Tech", "Oil and gas"];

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
];

/* the graduate track: open to any discipline, checked with a degree and NYSC */
export const GRADUATE = {
  name: "Graduate track",
  titles: ["Graduate trainee", "Graduate intern", "NYSC corps member", "Fresh graduate"],
};

const flat = [
  ...SECTORS.flatMap((s) => s.titles.map((t) => ({ title: t, sector: s.name, bodies: s.bodies, graduate: false }))),
  ...GRADUATE.titles.map((t) => ({ title: t, sector: GRADUATE.name, bodies: "", graduate: true })),
];

/**
 * Titles matching `text`: ones that start with it first, then ones with a word
 * that starts with it, each in list order.
 */
export function matchTitles(text, limit = 4) {
  const q = text.trim().toLowerCase();
  if (q.length < 2) return [];
  const starts = [];
  const words = [];
  for (const t of flat) {
    const lower = t.title.toLowerCase();
    if (lower.startsWith(q)) starts.push(t);
    else if (lower.split(/[\s-]+/).some((w) => w.startsWith(q))) words.push(t);
  }
  return [...starts, ...words].slice(0, limit);
}

/* an exact title (any case), or null */
export function findTitle(text) {
  const q = text.trim().toLowerCase();
  return flat.find((t) => t.title.toLowerCase() === q) || null;
}

/* "driver" -> "drivers", "secretary" -> "secretaries", "boss" -> "bosses" */
export function plural(text) {
  const w = text.trim().toLowerCase();
  if (/(s|sh|ch|x|z)$/.test(w)) return `${w}es`;
  if (/[^aeiou]y$/.test(w)) return `${w.slice(0, -1)}ies`;
  return `${w}s`;
}
