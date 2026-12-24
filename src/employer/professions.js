/**
 * Professions in employer search (E1-01, E1-01a): the same 24 disciplines and
 * job titles professionals pick from (src/pro/disciplines.js).
 *
 * The four professions the sample was drawn with keep their short keys; every
 * other title's value is the title in lower case. Counts are sample numbers:
 * Figma's where it draws them, made up (but always the same) elsewhere.
 * Titles outside the sample get six made-up people, so a count never opens on
 * an empty page: peopleFor(value), and madePerson(id) for their profiles.
 */
import { DISCIPLINES, findTitle } from "../pro/disciplines.js";

export const BASE = {
  accountant: { title: "Accountant", n: 148 },
  auditor: { title: "Auditor", n: 62 },
  analyst: { title: "Financial analyst", n: 41 },
  tax: { title: "Tax adviser", n: 23 },
};
const DRAWN = { "accounts officer": 36, "chartered accountant": 85, "cost accountant": 12, "financial controller": 27, "internal auditor": 19, "treasury analyst": 9 };

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h ^ (h >>> 13)) >>> 0;
}
const baseKey = new Map(Object.entries(BASE).map(([k, b]) => [b.title.toLowerCase(), k]));
export const valueOf = (title) => baseKey.get(title.toLowerCase()) || title.toLowerCase();

const ALL = new Map(); /* value -> { v, label, n, discipline } */
for (const { name, titles } of DISCIPLINES)
  for (const title of titles) {
    const v = valueOf(title);
    if (!ALL.has(v)) ALL.set(v, { v, label: title, chip: title, n: BASE[v]?.n ?? DRAWN[v] ?? 6 + (hash(v) % 54), discipline: name });
  }
export const profession = (v) => ALL.get(v);

/* the disciplines for E1-01a. Ten titles show first: Figma's for finance, the
   first ten of the list elsewhere; both A to Z */
const FIRST = { "Finance, banking and insurance": ["accountant", "accounts officer", "auditor", "chartered accountant", "cost accountant", "analyst", "financial controller", "internal auditor", "tax", "treasury analyst"] };
const az = (list) => [...list].sort((a, b) => a.label.localeCompare(b.label));
export const GROUPS = DISCIPLINES.map(({ name, titles }) => {
  const all = [...new Set(titles.map(valueOf))].map(profession);
  return { name, all: az(all), first: az(FIRST[name]?.map(profession) || all.slice(0, 10)) };
});

/* "accountants" or "Finance manager" typed in the search bar -> its value */
export function valueFromText(text) {
  const t = text.trim();
  for (const q of [t, t.replace(/ies$/i, "y"), t.replace(/s$/i, "")]) {
    const hit = findTitle(q);
    if (hit && !hit.graduate) return valueOf(hit.title);
  }
  return null;
}

/* ---------- made-up people ---------- */
const FIRSTS = [["Adaora", "she"], ["Uche", "he"], ["Simi", "she"], ["Gbenga", "he"], ["Hadiza", "she"], ["Nonso", "he"], ["Yetunde", "she"], ["Bashir", "he"], ["Ini", "she"], ["Tari", "he"], ["Amina", "she"], ["Kola", "he"], ["Nkechi", "she"], ["Suleiman", "he"], ["Ronke", "she"], ["Ebuka", "he"], ["Maryam", "she"], ["Dayo", "he"], ["Osas", "she"], ["Chike", "he"]];
const LASTS = ["Okeke", "Adeleke", "Ibrahim", "Etim", "Ogunleye", "Aliyu", "Nwachukwu", "Oladipo", "Briggs", "Abubakar", "Olawale", "Ekanem", "Shehu", "Ojo", "Anyanwu", "Ajibola", "Idris", "Ikenna", "Osagie", "Akinola", "Dike", "Yakubu", "Ogbonna"];
const FIRMS = {
  "Administration and office": ["Marlow Shipping", "Coral Retail", "Pryor Audit Services"],
  "Aviation, shipping and logistics": ["Kestrel Logistics", "Northern Cargo", "Marlow Shipping"],
  "Education and research": ["Greenfield Schools", "Ikoyi Learning Centre", "Unity College"],
  "Engineering and construction": ["Harbour Civil Works", "Northgate Builders", "Lekki Homes"],
  "Executive leadership": ["Bazaar Retail Group", "Westgate Freight", "Delta Agro Foods"],
  "Finance, banking and insurance": ["Crestline Bank", "Pryor Audit Services", "Anchor Insurance"],
  "Forensics and investigation": ["Clearview Forensics", "Bello and Partners", "Crestline Bank"],
  "Healthcare and life sciences": ["Marina Clinics", "Bright Pharma", "St Anne’s Hospital"],
  "Hospitality, travel and food": ["Palmgrove Hotels", "Lekki Foods", "Harmattan Travel"],
  "Household and estate management": ["Banana Island Estates", "Palmgrove Residences", "Ikoyi Homes"],
  "Human resources": ["Coral Retail", "Kestrel Logistics", "Bright Pharma"],
  "International development": ["Savannah Relief", "Bridge Health Fund", "Water for All"],
  "Legal and consulting": ["Adewale and Co", "Bello and Partners", "Meridian Advisory"],
  "Manufacturing, mining and farming": ["Delta Agro Foods", "Plateau Mining", "Lekki Foods"],
  "Media, film and creative": ["Eko Studios", "Coral Media", "Sankofa Films"],
  "Offshore, marine and energy": ["Harbour Energy", "Delta Marine", "Bonny Offshore"],
  "Oil and gas": ["Harbour Energy", "Warri Refining", "Delta Marine"],
  "Real estate and property": ["Lekki Homes", "Ikoyi Homes", "Northgate Builders"],
  "Sports": ["Eko United", "Lagos Athletics Club", "Unity College"],
  "Technology and data": ["Paylane", "Crestline Bank", "Kestrel Logistics"],
};
const NOTES = ["Used to tight deadlines.", "Trains and supports newer colleagues.", "Known for clear handovers.", "Open to travel within Nigeria.", "Keeps careful records.", "Looking for a bigger role.", "Works well with clients.", "Comfortable leading small teams."];
const SKILLS = ["Stakeholder management", "Report writing", "Data analysis", "Team leadership", "Process improvement", "Budgeting", "Planning", "Negotiation", "Record keeping", "Vendor management"];
const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen"];
const cased = (t) => t.replace(/(^|[ (/-])([a-z]+)/g, (m, a, w) => (/^(of|and|to|in|for|the)$/.test(w) ? m : a + w[0].toUpperCase() + w.slice(1)));
const levelOf = (y) => (y <= 2 ? "entry" : y <= 5 ? "mid" : y <= 9 ? "senior" : "exec");
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const bySlug = new Map([...ALL.values()].map((o) => [slug(o.label), o]));
const made = new Map();

export function peopleFor(v) {
  const o = ALL.get(v);
  if (!o || BASE[v]) return [];
  if (made.has(v)) return made.get(v);
  const h = hash(v);
  const top = /\b(chief|head|director|principal|dean|provost|professor|captain|partner|president|commissioner)\b/i.test(o.label);
  const lead = /\b(manager|senior|consultant|controller|surgeon|specialist|supervisor|superintendent)\b/i.test(o.label);
  const years = top ? [9, 12, 8, 14, 10, 16] : lead ? [4, 7, 5, 9, 11, 3] : [2, 4, 1, 7, 5, 11];
  const south = /offshore|oil and gas/i.test(o.discipline);
  const cities = south ? ["Port Harcourt", "Port Harcourt", "Lagos", "Port Harcourt", "Warri", "Lagos"] : ["Lagos", "Lagos", "Lagos", "Lagos", "Abuja", "Ibadan"];
  const firms = FIRMS[o.discipline] || ["Meridian Advisory", "Coral Retail", "Kestrel Logistics"];
  const list = years.map((y, i) => {
    const [first, pron] = FIRSTS[(h + i * 7) % FIRSTS.length];
    const name = `${first} ${LASTS[((h >>> 5) + i * 5) % LASTS.length]}`;
    const firm = firms[(h + i) % firms.length];
    return {
      id: `pro-${slug(o.label)}-${i + 1}`, made: true, name, pron, title: `${cased(o.label)} at ${firm}`, years: y, place: cities[i], city: cities[i],
      blurb: `${WORDS[y]} ${y === 1 ? "year" : "years"} in ${o.discipline.toLowerCase()}, now with ${firm}. ${NOTES[(h + i * 3) % NOTES.length]}`,
      prof: v, level: levelOf(y), avail: i === 4 ? "month" : i === 5 ? "offers" : "now", langs: ["english"], creds: [], auth: "citizen", offshore: south ? "yes" : "no",
      skills: [0, 3, 7].map((k) => SKILLS[(h + i + k) % SKILLS.length]), line: 20 + ((h + i * 11) % 79),
    };
  });
  made.set(v, list);
  return list;
}
export function madePerson(id) {
  const m = /^pro-(.+)-(\d)$/.exec(id || "");
  const o = m && bySlug.get(m[1]);
  return o ? peopleFor(o.v)[m[2] - 1] : undefined;
}
