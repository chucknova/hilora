/**
 * Scout side sample data (Figma file Hra6KtMeScsHpwKLPYlD3m, sections S0–S3).
 *
 * "Now" is Wed 16 Dec 2026, 10:00. The four open mandates and the Senior
 * Treasury Analyst brief are Figma's. The Finance Director mandate is the
 * employer side's (Okafor Logistics, src/employer/mandates.js), seen here
 * the way a scout sees it: no company name. Bisola Adebayo referred Halima
 * Yusuf and Tolu Adeniran to it; Halima was hired, so it is closed.
 */
export const NOW = new Date("2026-12-16T10:00:00");
export const TODAY = "2026-12-16";

export const MANDATES = [
  {
    id: "nurse-icu", role: "Clinical Nurse Manager, ICU", seenAs: "Private hospital", area: "Ikoyi", place: "Ikoyi, Lagos", salary: "₦14m to ₦18m a year",
    bounty: 1500000, top: true, posted: "2026-11-12T10:00", closes: "2026-12-19T00:00", referrals: 1,
    about: "A private hospital in Ikoyi is hiring a Clinical Nurse Manager to run its 12-bed intensive care unit. You’d lead the ICU nursing team across shifts, keep clinical standards and audits on track, and work with the medical director on staffing and training.",
    must: ["8 or more years in nursing, 3 in critical care", "Registered with the Nursing and Midwifery Council of Nigeria", "Has led a nursing team across day and night shifts", "Current BLS and ACLS certificates"],
  },
  {
    id: "treasury", role: "Senior Treasury Analyst", seenAs: "Tier-2 bank", area: "Victoria Island", place: "Victoria Island, Lagos", salary: "₦28m to ₦35m a year",
    bounty: 350000, posted: "2026-11-29T16:00", closes: "2026-12-24T16:00", referrals: 3,
    about: "A tier-2 commercial bank in Lagos is hiring a Senior Treasury Analyst for its Balance Sheet Management team. You’d run the bank’s daily liquidity position, support the money-market and FX desks, and prepare the papers that go to the Assets and Liabilities Committee (ALCO). The role reports to the Head of Balance Sheet Management and is office-based in Victoria Island.",
    must: ["5 or more years in treasury, ALM or market risk at a Nigerian commercial bank", "ACI Dealing Certificate, or working towards the ACI Diploma", "A strong grasp of money-market instruments, FX and CBN prudential guidelines", "Advanced Excel, and Bloomberg or Refinitiv Eikon", "A degree in Finance, Economics, Accounting or a related field"],
    more: [
      ["Nice to have", ["CFA at any level, ACA or ACCA", "Experience with Finacle or Flexcube treasury modules", "Python or VBA for automating reports", "Exposure to Basel III liquidity metrics such as LCR and NSFR"]],
      ["What you’ll do", ["Prepare the daily liquidity report and cash-flow forecast before the morning desk meeting", "Monitor the cash reserve ratio, liquidity ratio and net open position against CBN limits, and flag pressure early", "Price and book interbank placements, OMO and treasury bill trades with the dealing desk", "Build the monthly ALCO pack: gap analysis, rate sensitivity and funding mix", "Run liquidity stress tests and support the ICAAP and ILAAP submissions", "Reconcile treasury positions with Finance and Operations at month end"]],
      ["The package", ["₦28m to ₦35m a year, plus a performance bonus", "Medical cover for you and your dependants", "Pension, and access to staff loans", "Office-based in Victoria Island, Monday to Friday"]],
    ],
  },
  {
    id: "plant", role: "Plant Maintenance Manager", seenAs: "FMCG manufacturer", area: "Agbara", place: "Agbara, Ogun", salary: "₦20m to ₦26m a year",
    bounty: 450000, isNew: true, posted: "2026-12-07T10:00", closes: "2026-12-31T10:00", referrals: 0,
    about: "An FMCG manufacturer in Agbara is hiring a Plant Maintenance Manager for its beverages plant. You’d own planned maintenance across four production lines, cut unplanned downtime and lead a team of 30 technicians and engineers.",
    must: ["10 or more years in plant maintenance, 4 as a manager", "A degree in Mechanical or Electrical Engineering, COREN registered", "Has run TPM or a planned-maintenance system such as SAP PM", "Experience with high-speed filling and packing lines"],
  },
  {
    id: "audit", role: "Head of Internal Audit", seenAs: "Listed manufacturer", area: "Ikeja", place: "Ikeja, Lagos", salary: "₦32m to ₦40m a year",
    bounty: 550000, isNew: true, posted: "2026-12-11T10:00", closes: "2027-02-05T10:00", referrals: 0,
    about: "A listed manufacturer in Ikeja is hiring a Head of Internal Audit to lead a team of eight. You’d set the risk-based audit plan, report to the board audit committee and follow up on findings across the group’s three plants.",
    must: ["12 or more years in audit, 5 leading an internal audit team", "ACA or ACCA, and CIA", "Has reported to a board audit committee", "Knows SEC and FRC rules for listed companies"],
  },
  {
    id: "finance-director", role: "Finance Director", seenAs: "Listed logistics company", area: "Apapa", place: "Apapa, Lagos", salary: "₦45m to ₦60m a year",
    bounty: 600000, posted: "2026-11-20T10:00", closes: "2026-12-18T23:59", closed: "2026-12-14", referrals: 3,
    about: "A listed logistics company in Lagos is hiring a Finance Director to lead group finance across four subsidiaries. You’d own reporting, treasury and the audit relationship, and work with the CEO and board on a planned debt raise.",
    must: ["12 or more years in finance, 5 as a director or deputy", "ICAN or ACCA", "Has led a group audit and a debt raise", "IFRS group consolidation"],
  },
];

/* Bisola's referrals. status: consent (waiting for the candidate) | review | hired | notfit */
export const REFERRALS = [
  { id: "halima", mandate: "finance-director", name: "Halima Yusuf", pron: "she", sent: "2026-12-02", status: "hired", starts: "2027-01-05", due: "2027-02-04" },
  { id: "tolu", mandate: "finance-director", name: "Tolu Adeniran", pron: "they", sent: "2026-12-04", status: "notfit" },
];
/* S2-01b / S0-04: Chinedu, referred to the Senior Treasury Analyst role today (S3-01's sample) */
export const CHINEDU = {
  id: "chinedu", mandate: "treasury", name: "Chinedu Okafor", pron: "he", sent: TODAY, status: "consent",
  email: "chinedu.okafor@gmail.com", phone: "0806 225 4416", current: "Treasury Analyst, commercial bank", link: "linkedin.com/in/chinedu-okafor",
  note: "Seven years in treasury, ACI Dealing Certificate. Runs the daily liquidity report and presents at ALCO.",
};
