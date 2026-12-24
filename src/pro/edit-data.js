/**
 * F8 EDIT THE PROFILE AND STAY VERIFIED: the sections, their current values
 * and what's waiting for our team (Figma "Professional · F8", 4628:12843).
 *
 * In `home` (sessionStorage "hilora:pro"), next to F6 and F7's fields:
 *   pending  { [section]: { on: "17 Dec", data } } a change sent for checking;
 *            employers keep seeing the current version until it's approved
 *   renewal  missing = the ICAN membership runs out on 31 Dec (P8-04, and the
 *            "ICAN certificate expires" date in Coming up since F6)
 *            "sent" = the renewal is with our team; "done" = renewed (P8-01)
 *   paused   true: an employer reported something and the profile is
 *            hidden while we check (P8-05); proof = the day proof was sent
 * Approving a change, and pausing, happen on Hilora's side, so the picker
 * frames below stand in for them.
 */
import { SAMPLE_PROFILE, OFFSHORE } from "./profile.js";
import { SAMPLE_REFS } from "./dash-data.js";
import { sampleSkills, SAMPLE_CREDS, sampleSummary, person, mainCred, icanEnds } from "./home-data.js";
import { certsOf, certWords, noLicence } from "./credentials.js";
import { findTitle, titleRecord } from "./disciplines.js";

/* what two frames borrow while they're open; dashboard.js gives the account back on the next frame */
const alsoAnalyst = (pro) => {
  const P = current(pro);
  return P.sector === "Accounting and finance" && !P.also?.length ? { profile: { ...P, also: ["Financial analyst"] } } : {};
};
const oilAndGas = (pro) => ({
  ...titleRecord(findTitle("Offshore engineer")),
  skills: [],
  profile: { ...current(pro), ...structuredClone(OFFSHORE), summary: "", also: ["Subsea engineer"], creds: { BOSIET: { number: "OPITO 7782-114", date: "2027-08" } }, files: { ...SAMPLE_PROFILE.files, "cred-BOSIET": { name: "bosiet-2023.pdf", size: 1258291 } } },
  prefs: { pay: "year", salary: 18000000, start: "Immediately", modes: ["On-site"], travel: "yes", move: "Within Nigeria", offshore: "yes", rotation: "28 days on, 28 days off" },
});

/* [value, label, home record, page, borrow]; the record is LIVE plus these */
const LIVE = { stage: "requests", open: true };
const DONE = { ...LIVE, renewal: "done" };
const CHECKING = { ...DONE, pending: { experience: { on: "15 Dec" } } };
const P = "/professional/profile.html";
export const EDIT_FRAMES = [
  ["edit", "P8-01 Edit profile", DONE, P],
  ["edit-experience", "P8-02 Edit experience", DONE, `${P}?edit=experience`],
  ["edit-personal", "P8-02b Edit personal details", DONE, `${P}?edit=personal`],
  ["edit-education", "P8-02c Edit education", DONE, `${P}?edit=education`],
  ["edit-credentials", "P8-02d Edit credentials", DONE, `${P}?edit=credentials`, alsoAnalyst],
  ["edit-auth", "P8-02e Edit work authorisation", DONE, `${P}?edit=auth`],
  ["edit-references", "P8-02f Edit references", DONE, `${P}?edit=references`],
  ["edit-checking", "P8-03 A change being checked", CHECKING, P],
  ["edit-checking-open", "P8-03a Experience · being checked", CHECKING, `${P}?edit=experience`],
  ["edit-expiring", "P8-04 Credential expiring", LIVE, P],
  ["paused", "P8-05 Profile paused", { ...LIVE, paused: true }, null],
  ["edit-summary", "P8-06 Edit summary", DONE, `${P}?edit=summary`],
  ["edit-skills", "P8-06a Edit skills", DONE, `${P}?edit=skills`],
  ["edit-prefs", "P8-06b Edit preferences", DONE, `${P}?edit=prefs`],
  ["edit-prefs-oil", "P8-06d Edit preferences · oil and gas", DONE, `${P}?edit=prefs`, oilAndGas],
];

/* the rows on P8-01; verified ones are checked again before they show */
export const VERIFIED = [
  ["personal", "Personal details"],
  ["experience", "Experience"],
  ["education", "Education"],
  ["credentials", "Credentials"],
  ["auth", "Work authorisation"],
  ["references", "References"],
];
export const INSTANT = [
  ["summary", "Summary", "Your professional summary"],
  ["skills", "Skills"],
  ["prefs", "Preferences", "Salary, availability, work setting"],
];
export const TITLES = Object.fromEntries([...VERIFIED, ...INSTANT].map(([k, t]) => [k, t]));

/* what each verified section keeps in the profile */
export const FIELDS = {
  personal: ["first", "last", "photo", "photoName", "city", "country", "nationality", "langs", "dob"],
  experience: ["roles"],
  education: ["quals", "grad", "files"],
  credentials: ["creds", "certs", "also", "files", "title", "discipline", "sector"],
  auth: ["citizen", "citizenship", "permit", "offshore"],
  references: ["refs"],
};

/* the certificates Amaka uploaded in F2, where this browser has none */
const SAMPLE_FILES = { ...SAMPLE_PROFILE.files, "cred-ICAN": { name: "ican-certificate-2019.pdf", size: 1258291 } };
export const SAMPLE_PREFS = { pay: "year", salary: 10800000, start: "After 1 month’s notice", modes: ["Hybrid"], travel: "yes", move: "No, Lagos only" };

/* the profile employers see now: F2's answers, else Amaka's sample */
export function current(pro) {
  const P = structuredClone(person(pro).P);
  P.files = { ...SAMPLE_FILES, ...(P.files || {}) };
  if (!Object.keys(P.creds || {}).length && mainCred(pro) === "ICAN") P.creds = structuredClone(SAMPLE_CREDS);
  if (!(P.refs || []).filter((r) => r?.name).length) P.refs = structuredClone(SAMPLE_REFS);
  /* a summary saved here without an F2 profile is kept beside it (edit.js) */
  P.summary = P.summary || pro.summary || sampleSummary(pro);
  P.citizen ||= "yes";
  P.offshore ||= "no";
  P.langs ||= ["English"];
  P.title = pro.title || "Accountant";
  P.discipline = pro.discipline || findTitle(P.title)?.discipline;
  P.sector = pro.sector || "Accounting and finance";
  return P;
}

/* the version sent for checking, laid over the current one */
export function pendingVersion(pro, section) {
  const P = current(pro);
  const sent = pro.home?.pending?.[section];
  return sent ? { ...P, ...(sent.data || {}) } : P;
}

export const skillsOf = (pro) => (pro.skills?.length ? pro.skills : sampleSkills(pro));

/* the line under each row's title */
export function rowSub(pro, key) {
  const P = pendingVersion(pro, key);
  if (key === "personal") return "Name, headshot, city";
  if (key === "experience") return `${P.roles.length} ${P.roles.length === 1 ? "role" : "roles"}`;
  if (key === "education") return pro.graduate && P.grad?.course ? P.grad.course : (P.quals || []).map((q) => q.name).join(", ") || "Add a qualification";
  if (key === "credentials") return [...Object.keys(P.creds || {}), ...certsOf(P, P.sector).map((c) => certWords(c).name)].join(", ") || (noLicence(P.sector) ? "No licence needed" : "None added");
  if (key === "auth") return P.citizen === "no" ? `${P.citizenship || "Not a Nigerian"} citizen` : "Nigerian citizen";
  if (key === "references") return "2 of 2 passed";
  if (key === "skills") return `${skillsOf(pro).length} skills`;
  return "";
}

/* "Verified", "Being checked" or the expiry, with its look */
export function rowStatus(pro, key) {
  const home = pro.home;
  if (home?.pending?.[key]) return ["Being checked", "checking"];
  if (key === "credentials" && icanEnds(pro)) return ["Expires 31 Dec", "expiring"];
  return ["Verified", "ok"];
}

/* "experience" -> "experience", ["experience", "education"] -> "experience and education" */
export function pendingWords(home) {
  const names = VERIFIED.filter(([k]) => home?.pending?.[k]).map(([, t]) => t.toLowerCase());
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0] || "";
}
