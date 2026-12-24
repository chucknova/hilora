/**
 * The "Preview state" picker for sign-up and "Build your profile" (Figma F0 to
 * F2): start, verify, sign-in, welcome-back and build pages. Reviewers only.
 * Each frame opens its page with ?state=<frame>; startState() loads the sample
 * that frame needs (nothing is filled in outside the picker) and the page
 * then puts itself in that state.
 */
import { savePro, SAMPLE } from "./account.js";
import { SAMPLE_PROFILE } from "./profile.js";
import { SAMPLE_REFS } from "./dash-data.js";
import { SAMPLE_SUMMARY, SAMPLE_SKILLS, SAMPLE_CREDS } from "./home-data.js";
import { findTitle, titleRecord } from "./disciplines.js";
import { previewPicker } from "../market/preview.js";

const START = "/professional/start.html";
const VERIFY = "/professional/verify.html";
const BUILD = "/professional/build.html";

const GROUPS = [
  ["F0 Check your discipline", START, [
    ["P0-02s", "P0-02 Nothing typed yet"], ["P0-02", "P0-02 Suggestions"], ["P0-04", "P0-04 Not covered"], ["P0-04a", "P0-04a Nanny, joins as a contractor"],
    ["P0-05", "P0-05 All disciplines"], ["P0-05a", "P0-05a One discipline open"], ["P0-05b", "P0-05b Search results"],
  ]],
  ["F1 Create an account", START, [["P1-01", "P1-01 Covered"], ["P1-01a", "P1-01a Form errors"], ["P1-01b", "P1-01b Graduate track"], ["P1-01c", "P1-01c No licence needed"]]],
  ["F1 Verify and sign in", VERIFY, [["P1-02", "P1-02 Verify your phone"], ["P1-02a", "P1-02a Wrong code"], ["P1-02b", "P1-02b Too many tries"], ["P1-03", "P1-03 Sign in", "/professional/sign-in.html"], ["P1-05", "P1-05 Welcome back", "/professional/welcome-back.html"]]],
  ["F2 Build your profile", BUILD, [
    ["P2-01", "P2-01 About you"], ["P2-01a", "P2-01a Crop your headshot"], ["P2-01b", "P2-01b Missing info"], ["P2-01c", "P2-01c Not a citizen"],
    ["P2-02", "P2-02 Work history"], ["P2-02a", "P2-02a Add a role"], ["P2-02b", "P2-02b Graduate track"],
    ["P2-03", "P2-03 Credentials, accountant"], ["P2-03a", "P2-03a Credentials, offshore engineer"], ["P2-03b", "P2-03b File too big"], ["P2-03c", "P2-03c No licence needed"],
    ["P2-04", "P2-04 References"], ["P2-04a", "P2-04a Same email twice"], ["P2-05", "P2-05 Summary"], ["P2-05a", "P2-05a Summary too short"],
    ["P2-07", "P2-07 Skills"], ["P2-08", "P2-08 Preferences, yearly salary"], ["P2-08a", "P2-08a Preferences, day rate"], ["P2-06", "P2-06 Review and submit"], ["P2-06a", "P2-06a Submitted"],
  ]],
];
const PAGE = Object.fromEntries(GROUPS.flatMap(([, page, list]) => list.map(([id, , own]) => [id, own || page])));

/* ---------- the samples ---------- */
const OPERATIONS = {
  roles: [
    { ...SAMPLE_PROFILE.roles[0], title: "Business Operations Manager", resp: "Runs daily operations for three business units. Cut order turnaround from 9 to 5 working days." },
    { ...SAMPLE_PROFILE.roles[1], title: "Operations Analyst", resp: "Reviewed processes for manufacturing clients. Led site reviews for teams of three.", ach: "" },
  ],
  quals: [{ ...SAMPLE_PROFILE.quals[0], name: "BSc Business Administration" }],
};
const OFFSHORE = {
  roles: [
    { ...SAMPLE_PROFILE.roles[0], title: "Offshore Engineer", company: "Seplat Energy", industry: "Oil and gas", resp: "Plans maintenance on two production platforms. Cut unplanned downtime by a fifth in a year." },
    { ...SAMPLE_PROFILE.roles[1], title: "Graduate Engineer", company: "Oando", industry: "Oil and gas", resp: "Inspected topside equipment. Wrote shutdown reports for the maintenance team.", ach: "" },
  ],
  quals: [{ ...SAMPLE_PROFILE.quals[0], name: "BEng Mechanical Engineering" }],
  offshore: "yes",
};
const file = (name) => ({ name, size: 1258291 });
const PREFS = { pay: "year", salary: 10800000, start: "After 1 month’s notice", modes: ["Hybrid"], travel: "yes", move: "No, Lagos only" };

/* what's in the account when a frame opens */
function sample(id) {
  const role = { "P2-03a": "Offshore engineer", "P2-03c": "Business operations manager", "P2-02b": "Graduate trainee" }[id] || "Accountant";
  const step = +{ "06": 8, "07": 6, "08": 7 }[id.slice(3, 5)] || +id.slice(3, 5);
  const base = structuredClone(SAMPLE_PROFILE);
  const P = { ...base };
  if (step >= 3) {
    P.creds = structuredClone(SAMPLE_CREDS);
    P.also = ["Financial analyst"];
    P.files["cred-ICAN"] = file("ican-certificate-2019.pdf");
  }
  if (id === "P2-03a") Object.assign(P, structuredClone(OFFSHORE), { also: ["Subsea engineer"], creds: { BOSIET: { number: "OPITO 7782-114", date: "2027-08" } }, files: { ...base.files, "cred-BOSIET": file("bosiet-2023.pdf") } });
  if (id === "P2-03c") Object.assign(P, structuredClone(OPERATIONS), { also: ["Service delivery manager"], creds: {}, certs: [{ id: "pmp", name: "Project Management Professional (PMP)", year: "2021" }], files: { ...base.files, "cert-pmp": file("pmp-certificate-2021.pdf") } });
  if (id === "P2-02b") Object.assign(P, { roles: [], quals: [], files: { nysc: file("nysc-call-up-letter.pdf") }, grad: { school: "University of Lagos", course: "Economics", year: 2024, cls: "Second class upper", nysc: "serving", areas: ["Financial analysis", "Data analysis"] } });
  if (step === 1) Object.assign(P, { roles: [], quals: [], files: {} }); /* work history comes in step 2 */
  if (id === "P2-02a") P.roles = [P.roles[0]];
  if (id === "P2-01a") Object.assign(P, { photo: "", photoName: "" });
  if (id === "P2-01b") Object.assign(P, { photo: "", photoName: "", city: "" });
  if (id === "P2-01c") Object.assign(P, { nationality: "Ghanaian", citizen: "no", citizenship: "Ghanaian", permit: "sponsor", offshore: "yes" });
  if (step >= 4) P.refs = structuredClone(SAMPLE_REFS);
  if (id === "P2-04a") P.refs[1].email = P.refs[0].email;
  if (step >= 5) P.summary = SAMPLE_SUMMARY;
  if (id === "P2-05a") P.summary = "I’m a chartered accountant with five years in audit and corporate finance, most recently at Flour Mills of Nigeria. Before that I was at KPMG.\n\nI’m good at IFRS reporting and month-end close. I’m looking for a financial controller role in Lagos.";
  if (id === "P2-06a") P.declared = true;
  return {
    ...titleRecord(findTitle(role)),
    profile: P,
    stepsDone: step - 1,
    skills: step >= 6 ? [...SAMPLE_SKILLS] : [],
    prefs: id === "P2-08a" ? { ...PREFS, pay: "day", salary: 85000 } : step >= 7 ? { ...PREFS } : {},
    submitted: false,
    review: null,
    home: null,
  };
}

/* the frame this page was opened in (once), with its sample loaded */
let frame;
export function startState() {
  if (frame !== undefined) return frame;
  const url = new URL(location.href);
  const id = url.searchParams.get("state");
  frame = PAGE[id] === url.pathname ? id : null;
  if (!frame) return frame;
  url.searchParams.delete("state");
  history.replaceState(null, "", url);
  const who = { email: SAMPLE.email, phone: SAMPLE.phone };
  if (PAGE[id] === START) savePro({ title: null, typed: null, email: null });
  else if (PAGE[id] === BUILD) savePro({ ...who, phoneOk: true, signedIn: true, ...sample(id) });
  else savePro({ ...who, stepsDone: 2, tries: 0, lockedUntil: id === "P1-02b" ? Date.now() + 30 * 60 * 1000 : null });
  return frame;
}

export function signupPicker(now) {
  const picker = previewPicker(
    GROUPS.map(([name, , list]) => [name, list.map(([id, label]) => [id, label])]),
    now,
    (id) => location.assign(`${PAGE[id]}?state=${id}`),
    "bz-picker",
  );
  return picker;
}
