/**
 * The credentials each discipline can add in step 3 (P2-03, 03a, 03b).
 * kind "member": a membership number and the year you joined (ICAN).
 * kind "expiry": a certificate number and the date it runs out (BOSIET).
 * The card names follow the bodies on the F0 "covered" note.
 */
const C = {
  ICAN: ["Institute of Chartered Accountants of Nigeria"],
  ACCA: ["Association of Chartered Certified Accountants"],
  ANAN: ["Association of National Accountants of Nigeria"],
  CITN: ["Chartered Institute of Taxation of Nigeria"],
  CPA: ["Certified Public Accountant (US state board)"],
  IFoA: ["Institute and Faculty of Actuaries"],
  SOA: ["Society of Actuaries"],
  NAS: ["Nigerian Actuarial Society"],
  CIBN: ["Chartered Institute of Bankers of Nigeria"],
  CIIN: ["Chartered Insurance Institute of Nigeria"],
  CIS: ["Chartered Institute of Stockbrokers"],
  SEC: ["Securities and Exchange Commission registration"],
  NMCN: ["Nursing and Midwifery Council of Nigeria", "expiry", "Licence number"],
  MDCN: ["Medical and Dental Council of Nigeria", "expiry", "Licence number"],
  PCN: ["Pharmacists Council of Nigeria", "expiry", "Licence number"],
  MLSCN: ["Medical Laboratory Science Council of Nigeria", "expiry", "Licence number"],
  MRTB: ["Medical Rehabilitation Therapists Board", "expiry", "Licence number"],
  RRBN: ["Radiographers Registration Board of Nigeria", "expiry", "Licence number"],
  ODORBN: ["Optometrists and Dispensing Opticians Registration Board of Nigeria", "expiry", "Licence number"],
  IDN: ["Institute of Dietetics in Nigeria"],
  COREN: ["Council for the Regulation of Engineering in Nigeria", "member", "Registration number"],
  ARCON: ["Architects Registration Council of Nigeria", "member", "Registration number"],
  QSRBN: ["Quantity Surveyors Registration Board of Nigeria", "member", "Registration number"],
  ESVARBON: ["Estate Surveyors and Valuers Registration Board of Nigeria", "member", "Registration number"],
  TOPREC: ["Town Planners Registration Council of Nigeria", "member", "Registration number"],
  CORBON: ["Council of Registered Builders of Nigeria", "member", "Registration number"],
  SURCON: ["Surveyors Council of Nigeria", "member", "Registration number"],
  NBA: ["Nigerian Bar Association, with your Call to Bar certificate", "member", "Supreme Court enrolment number"],
  ICSAN: ["Institute of Chartered Secretaries and Administrators of Nigeria"],
  CPN: ["Computer Professionals Registration Council of Nigeria", "member", "Registration number"],
  CISSP: ["Certified Information Systems Security Professional", "expiry", "Certification number"],
  CISM: ["Certified Information Security Manager", "expiry", "Certification number"],
  SPE: ["Society of Petroleum Engineers"],
  COMEG: ["Council of Nigerian Mining Engineers and Geoscientists", "member", "Registration number"],
  ISPON: ["Institute of Safety Professionals of Nigeria"],
  NEBOSH: ["National Examination Board in Occupational Safety and Health", "member", "Certificate number", "Year passed"],
  IOSH: ["Institution of Occupational Safety and Health"],
  BOSIET: ["Basic offshore safety induction and emergency training", "expiry", "Certificate number"],
  HUET: ["Helicopter underwater escape training", "expiry", "Certificate number"],
  "CA-EBS": ["Compressed air emergency breathing system", "expiry", "Certificate number"],
  "Offshore medical": ["For example OGUK", "expiry", "Certificate number"],
  "Yellow fever card": ["", "expiry", "Card number"],
  Passport: ["", "expiry", "Passport number"],
  "Seaman’s book": ["", "expiry", "Book number"],
  CIPM: ["Chartered Institute of Personnel Management of Nigeria"],
  CIPSMN: ["Chartered Institute of Purchasing and Supply Management of Nigeria"],
  CIPS: ["Chartered Institute of Procurement and Supply"],
  CILT: ["Chartered Institute of Logistics and Transport"],
  NIMN: ["National Institute of Marketing of Nigeria"],
  NIPR: ["Nigerian Institute of Public Relations"],
  TRCN: ["Teachers Registration Council of Nigeria", "member", "Registration number"],
  IMC: ["Institute of Management Consultants"],
  VCN: ["Veterinary Council of Nigeria", "expiry", "Licence number"],
  NSS: ["Nigerian Statistical Society"],
  NCAA: ["Nigerian Civil Aviation Authority", "expiry", "Licence number"],
  "NYSC certificate": ["Discharge or exemption certificate", "member", "Certificate number", "Year issued"],
  "Student membership": ["Of ICAN, ACCA, CIBN or another professional body", "member", "Student number", "Year joined"],
};

const OFFSHORE = ["BOSIET", "HUET", "CA-EBS", "Offshore medical", "Yellow fever card", "Passport", "Seaman’s book"];

const BY_SECTOR = {
  "Accounting and finance": ["ICAN", "ACCA", "ANAN", "CITN", "CPA"],
  "Actuarial science": ["IFoA", "SOA", "NAS"],
  Banking: ["CIBN"],
  Insurance: ["CIIN"],
  "Investment and stockbroking": ["CIS", "SEC"],
  "Nursing and midwifery": ["NMCN"],
  "Medicine and dentistry": ["MDCN"],
  Pharmacy: ["PCN"],
  "Medical laboratory science": ["MLSCN"],
  Physiotherapy: ["MRTB"],
  Radiography: ["RRBN"],
  Optometry: ["ODORBN"],
  "Nutrition and dietetics": ["IDN"],
  "Civil and structural engineering": ["COREN"],
  "Mechanical engineering": ["COREN"],
  "Electrical engineering": ["COREN"],
  "Chemical engineering": ["COREN"],
  Architecture: ["ARCON"],
  "Quantity surveying": ["QSRBN"],
  "Estate surveying and valuation": ["ESVARBON"],
  "Town planning": ["TOPREC"],
  Building: ["CORBON"],
  "Surveying and geoinformatics": ["SURCON"],
  "Legal practice": ["NBA"],
  "Company secretarial": ["ICSAN"],
  "Software engineering": ["CPN"],
  "Data and analytics": ["CPN"],
  Cybersecurity: ["CPN", "CISSP", "CISM"],
  "IT infrastructure": ["CPN"],
  "Petroleum engineering": ["COREN", "SPE", ...OFFSHORE],
  Geoscience: ["COMEG", ...OFFSHORE],
  "Health, safety and environment": ["ISPON", "NEBOSH", "IOSH", ...OFFSHORE],
  "Offshore operations": [...OFFSHORE, "COREN"],
  "Human resources": ["CIPM"],
  "Procurement and supply chain": ["CIPSMN", "CIPS"],
  "Logistics and transport": ["CILT"],
  Marketing: ["NIMN"],
  "Public relations": ["NIPR"],
  Teaching: ["TRCN"],
  "Management consulting": ["IMC"],
  "Veterinary medicine": ["VCN"],
  Statistics: ["NSS"],
  Aviation: ["NCAA"],
  Mining: ["COMEG"],
  "Graduate track": ["NYSC certificate", "Student membership"],
};

/* [{ id, full, kind, numLabel, dateLabel }] for a sector */
export function credentialsFor(sector) {
  return (BY_SECTOR[sector] || []).map((id) => {
    const [full, kind = "member", numLabel = "Member number", dateLabel] = C[id];
    return { id, full, kind, numLabel, dateLabel: dateLabel || (kind === "member" ? "Member since" : "Expires") };
  });
}

/* no body to check with: certificates are optional (P2-03c) */
export const noLicence = (sector) => !credentialsFor(sector || "Accounting and finance").length;

/* offshore roles hold several certificates that run out: "Add" cards (P2-03a) */
export const offshoreList = (list) => list.some((c) => c.id === "BOSIET");

/**
 * Optional certificates, P.certs [{ id, name, year }], shown while the role
 * needs no licence. "Project Management Professional (PMP)" reads "PMP" with
 * its issuer underneath.
 */
const ISSUERS = [
  [/\b(PMP|CAPM|PgMP|PMI-ACP)\b/i, "Project Management Institute"],
  [/\b(PRINCE2|ITIL)\b/i, "PeopleCert"],
  [/\b(CSM|CSPO)\b|certified scrum/i, "Scrum Alliance"],
  [/\bPSM\b|professional scrum/i, "Scrum.org"],
  [/\bAWS\b/i, "Amazon Web Services"],
  [/\bCBAP\b/i, "International Institute of Business Analysis"],
  [/\bAzure\b|\bPower BI\b/i, "Microsoft"],
];
export const certsOf = (P, sector) => (noLicence(sector) ? (P.certs || []).filter((c) => c.name) : []);
export function certWords(c) {
  const [, long, short] = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(c.name) || [];
  return { name: short || c.name, full: ISSUERS.find(([re]) => re.test(c.name))?.[1] || (short ? long : "") };
}

export const credential = (id) => credentialsFor(Object.keys(BY_SECTOR).find((s) => BY_SECTOR[s].includes(id))).find((c) => c.id === id);
