/**
 * THE APPLICATION, as the rest of the contractor side needs it.
 *
 *   SERVICES        every service on "What do you do?" and what it asks for:
 *                     care     a person, not a business (nannies): J13-02b/03a/04a
 *                     licence  regulated work: J13-04 asks for that document.
 *                              Without one, step 3 asks for ID and two references
 *                              (designed for nannies; the other services with no
 *                              licence follow it until Hilora decides)
 *                     picks    the "Which services do you offer?" chips
 *   SAMPLES         the two filled-in applications in the Figma frames, used only
 *                   by the "Preview state" picker. Real fields start empty.
 *   whoApplied()    the name, areas, photo and wording for the dashboard, from the
 *                   saved application, or Adekunle's when there is none
 */
import { store } from "./store.js";

export const DRAFT = "hilora:biz-draft";
export const DRAFT_VERSION = 3;
export const PHOTO = "hilora:biz-photo";
export const AREAS = ["Yaba", "Surulere", "Ebute-Metta", "Lagos Island", "Ikoyi", "Victoria Island", "Lekki", "Ikeja", "Maryland", "Gbagada"];

export const SERVICES = {
  "AC repair": { picks: ["AC servicing", "Gas refill", "Installation", "Fault finding", "Fridges and freezers"] },
  Carpenter: { picks: ["Wardrobes and cabinets", "Doors and frames", "Furniture repair", "Roofing", "Shelving"] },
  Electrician: { licence: { name: "COREN licence", why: "Electrical work is a regulated trade" }, picks: ["Rewiring", "Fault finding", "Distribution boards", "Sockets and lighting", "Inverter installation", "CCTV"] },
  "Generator repair": { picks: ["Servicing", "Fault finding", "Installation", "Changeover switches", "Soundproofing"] },
  Mechanic: { picks: ["Full service", "Brakes", "Engine repair", "Car AC", "Breakdown call-out"] },
  Nanny: { care: true, picks: ["Newborn care", "Children’s meals", "Bath and bedtime", "School runs", "Homework help", "Night care"] },
  Painter: { picks: ["Interior painting", "Exterior painting", "Screeding", "Wallpaper", "Damp treatment"] },
  Plumber: { picks: ["Leak repair", "Bathroom fitting", "Water pumps", "Water heaters", "Drains"] },
  "Private doctor": { licence: { name: "MDCN licence", why: "Medicine is a regulated profession" }, picks: ["Home visits", "Child health", "Older people", "Blood pressure and diabetes", "Vaccinations"] },
  "QHSE inspector": { licence: { name: "HSE certificate", why: "Safety inspections need a recognised certificate" }, picks: ["Site inspections", "Risk assessments", "Fire safety", "Safety training", "Audits"] },
  Surveyor: { licence: { name: "SURCON licence", why: "Surveying is a regulated profession" }, picks: ["Survey plans", "Boundary surveys", "Beacon placement", "Site layout", "Building surveys"] },
  Tiler: { picks: ["Floor tiles", "Wall tiles", "Bathrooms", "Swimming pools", "Repairs"] },
};

const file = (name) => ({ name, size: "1.2 MB", sample: true });
const SHARED = { areas: AREAS.slice(0, 4), days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] };
export const SAMPLES = {
  electrician: {
    fields: { trade: "Electrician", fullName: "Adekunle Ojo", phone: "0803 412 7781", bizName: "Bright Spark Electrical", cac: "BN 3418827", title: "Licensed electrician, Yaba", fee: "₦10,000", opens: "8:00am", closes: "6:00pm", licNo: "2019/E/11872", licDate: "December 2027" },
    checks: ["terms", "badges:home", "badges:urgent"],
    chips: { ...SHARED, services: ["Rewiring", "Fault finding", "Distribution boards", "Sockets and lighting"] },
    files: { licence: file("coren-licence-ojo-2026.pdf") },
  },
  nanny: {
    fields: { trade: "Nanny", fullName: "Blessing Etim", phone: "0806 555 0118", title: "Nanny for babies and toddlers", dayRate: "₦12,000", liveRate: "₦150,000", opens: "8:00am", closes: "6:00pm", idType: "NIN slip", idNo: "7012 345 6789", ref1Name: "Adaeze Nwankwo", ref1Phone: "0803 555 0142", ref2Name: "Tobi Adewale", ref2Phone: "0805 555 0177" },
    checks: ["terms", "living:out", "living:in"],
    chips: { ...SHARED, services: ["Newborn care", "Children’s meals", "Bath and bedtime", "School runs"], ages: ["Under 1", "1 to 2 years", "3 to 5 years"] },
    files: { id: file("nin-slip-blessing.pdf"), cert: file("paediatric-first-aid.pdf") },
  },
};

export function savedDraft() {
  const d = store.getJSON(DRAFT);
  return d?.v === DRAFT_VERSION ? d : null;
}

/** What staff wrote when it wasn't approved (A5-03), for a licence or an ID. */
export function decision(service) {
  const doc = SERVICES[service]?.licence?.name;
  return doc
    ? { title: `Fix your ${doc.endsWith("licence") ? "licence" : "certificate"} details`, problem: `Your ${doc} number doesn’t match your document.`, message: `Check the number on your ${doc.split(" ").pop()} and upload a clear copy of the full document.` }
    : { title: "Fix your ID details", problem: "Your ID number doesn’t match your document.", message: "Check the number on your ID and upload a clear copy of the full document." };
}

export const emailOf = (service) => (SERVICES[service]?.care ? "blessing.etim@example.com" : "adekunle@brightspark.ng");

export function whoApplied() {
  const saved = savedDraft();
  const d = saved?.fields?.trade && saved.fields.fullName ? saved : SAMPLES.electrician;
  const { trade, fullName, bizName } = d.fields;
  const [first, ...rest] = fullName.trim().split(/\s+/);
  const last = rest[rest.length - 1] || "";
  const areas = [...(d.chips?.areas || []), ...(d.custom?.areas || [])];
  const care = !!SERVICES[trade]?.care;
  return {
    first, care, areas, trade,
    name: fullName.trim(),
    phone: d.fields.phone || "",
    title: d.fields.title || "",
    business: bizName || "",
    services: d.chips?.services || [],
    short: last ? `${first} ${last[0].toUpperCase()}.` : first,
    initials: (first[0] + (last[0] || "")).toUpperCase(),
    line: care ? trade : bizName || trade,
    where: areas.length > 1 ? `${areas.slice(0, -1).join(", ")} and ${areas[areas.length - 1]}` : areas[0] || "Lagos",
    checking: SERVICES[trade]?.licence?.name || "ID and references",
    photo: d === saved ? store.get(PHOTO) : null,
  };
}
