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

/**
 * Bisola's referrals (S4). Today is Wed 16 Dec 2026.
 *
 * status: consent (waiting for the candidate) | review (Hilora checks) | presented (with the client)
 *   | interviewing | hired | declined | expired | withdrawn | notselected (the client chose someone else)
 *   | notfit (Hilora didn't put them forward).
 * In progress = the first four; Hired = hired; Closed = the rest. See referral-model.js.
 *
 * Step dates are the day each step was reached: sent, consent (they agreed, declined or
 * withdrew), review (checks done), presented, interviewing (the interview), hired, closed.
 * `updated` is the last change (the "Latest" sort). `mandate` is set only when the referral is for a
 * mandate that is still on the Mandates page; the others were for earlier postings of the same
 * kind of role, so each keeps its own role and bounty (Figma's S4 frames).
 * Most of the names and numbers are Figma's S4; the Figma dates were moved where they would
 * contradict "today" (Adaeze's interview, Tunde's and Chinedu's send dates, Kelechi's start tense).
 * Halima and Tolu are the employer side's Finance Director referrals (src/employer/mandates.js).
 */
export const REFERRALS = [
  { id: "adaeze", name: "Adaeze Obi", pron: "she", role: "Clinical Nurse Manager, ICU", bounty: 280000, ref: "RF-2611-0322", status: "interviewing",
    sent: "2026-11-09", consent: "2026-11-10", review: "2026-11-13", presented: "2026-11-20", interviewing: "2026-12-17", updated: "2026-12-16",
    email: "adaeze.obi@gmail.com", phone: "0802 614 7730" },
  { id: "tunde", name: "Tunde Bello", pron: "he", role: "Plant Maintenance Manager", bounty: 500000, ref: "RF-2611-0360", status: "review",
    sent: "2026-12-11", consent: "2026-12-12", updated: "2026-12-15",
    email: "tunde.bello@gmail.com", phone: "0805 330 4182" },
  { id: "halima", mandate: "finance-director", name: "Halima Yusuf", pron: "she", role: "Finance Director", bounty: 600000, ref: "RF-2611-0398", status: "hired",
    sent: "2026-11-25", consent: "2026-11-26", review: "2026-11-27", presented: "2026-12-02", interviewing: "2026-12-08", hired: "2026-12-14", starts: "2027-01-05", due: "2027-02-04", updated: "2026-12-14",
    email: "halima.yusuf@gmail.com", phone: "0803 552 1904" },
  { id: "kelechi", name: "Kelechi Umeh", pron: "he", role: "Treasury Manager", bounty: 280000, ref: "RF-2610-0291", status: "hired",
    sent: "2026-10-19", consent: "2026-10-20", review: "2026-10-23", presented: "2026-10-28", interviewing: "2026-11-12", hired: "2026-12-10", starts: "2026-12-14", due: "2027-01-13", updated: "2026-12-10",
    email: "kelechi.umeh@gmail.com", phone: "0807 129 6603" },
  { id: "amaka", name: "Amaka Eze", pron: "she", role: "Head of Credit Risk", bounty: 600000, ref: "RF-2609-0114", status: "hired",
    sent: "2026-08-24", consent: "2026-08-25", review: "2026-08-28", presented: "2026-09-01", interviewing: "2026-09-08", hired: "2026-09-14", starts: "2026-09-14", due: "2026-10-14", paid: "2026-10-14", updated: "2026-10-14",
    email: "amaka.eze@gmail.com", phone: "0803 448 2059" },
  { id: "tolu", mandate: "finance-director", name: "Tolu Adeniran", pron: "they", role: "Finance Director", bounty: 600000, ref: "RF-2611-0402", status: "notselected",
    sent: "2026-11-26", consent: "2026-11-27", review: "2026-11-30", presented: "2026-12-04", interviewing: "2026-12-09", closed: "2026-12-14", updated: "2026-12-14",
    email: "tolu.adeniran@gmail.com", phone: "0803 552 2217" },
  { id: "ifeoma", name: "Ifeoma Chukwu", pron: "she", role: "Head of Internal Audit", bounty: 550000, ref: "RF-2611-0344", status: "notselected",
    sent: "2026-11-16", consent: "2026-11-17", review: "2026-11-19", presented: "2026-11-23", interviewing: "2026-12-02", closed: "2026-12-09", updated: "2026-12-09",
    email: "ifeoma.chukwu@gmail.com", phone: "0809 217 5546" },
  { id: "bayo", name: "Bayo Adewale", pron: "he", role: "Plant Maintenance Manager", bounty: 450000, ref: "RF-2611-0329", status: "notfit",
    sent: "2026-11-12", consent: "2026-11-13", review: "2026-11-17", closed: "2026-11-17", updated: "2026-11-17",
    email: "bayo.adewale@gmail.com", phone: "0806 903 2214" },
  { id: "ngozi", name: "Ngozi Eze", pron: "she", role: "Clinical Nurse Manager, ICU", bounty: 1500000, ref: "RF-2611-0315", status: "declined",
    sent: "2026-11-09", consent: "2026-11-10", closed: "2026-11-10", updated: "2026-11-10",
    email: "ngozi.eze@gmail.com", phone: "0802 771 4038" },
  { id: "femi", name: "Femi Adeyemi", pron: "he", role: "Senior Treasury Analyst", bounty: 350000, ref: "RF-2611-0302", status: "withdrawn",
    sent: "2026-11-04", consent: "2026-11-05", closed: "2026-11-05", updated: "2026-11-05",
    email: "femi.adeyemi@gmail.com", phone: "0805 664 1927" },
];
/* S2-01b / S0-04 / S4-01: Chinedu, referred to the Senior Treasury Analyst role on Mon 14 Dec (S3-01's sample) */
export const CHINEDU = {
  id: "chinedu", mandate: "treasury", name: "Chinedu Okafor", pron: "he", role: "Senior Treasury Analyst", bounty: 350000, ref: "RF-2611-0381", status: "consent",
  sent: "2026-12-14", updated: "2026-12-14",
  email: "chinedu.okafor@gmail.com", phone: "0806 225 4416", current: "Treasury Analyst, commercial bank", link: "linkedin.com/in/chinedu-okafor",
  note: "Seven years in treasury, ACI Dealing Certificate. Runs the daily liquidity report and presents at ALCO.",
};
/* where bounties are paid (S4-06) */
export const BANK = "Access Bank •••• 5432";
/* S6: people another scout referred first. Bisola can't see these anywhere; the refer form only
   checks new referrals against them (email or full name, same mandate). */
export const OTHER_SCOUTS_REFERRALS = [
  { mandate: "treasury", name: "Samuel Eke", pron: "he", email: "samuel.eke@yahoo.com" },
  { mandate: "nurse-icu", name: "Rita Okoye", pron: "she", email: "rita.okoye@gmail.com" },
];
