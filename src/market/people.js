/**
 * PROTOTYPE DATA — the rest of the contractors, made up so that lists, filters
 * and pages can be tested at a realistic size.
 *
 * contractors.js holds 39 people written by hand (they appear in the designs,
 * jobs, quotes and messages). This file fills each category up to the number on
 * the directory tile: 268 people in all. Everything is worked out from a fixed
 * seed, so the same person has the same details on every page and every visit.
 *
 * `fillUp(trade, rows)` returns extra rows in the same shape as ROWS there.
 * People with a photo come first; the rest show their initials.
 */
import { AREAS } from "./locate.js";
import { FACES } from "./photos.js";

/* ---------- seeded random numbers ---------- */
export const hash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
export function seeded(text) {
  let a = hash(text);
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- names, by first language (so names and languages agree) ---------- */
const NAMES = {
  Yoruba: {
    m: ["Adewale", "Ayodeji", "Babajide", "Gboyega", "Jide", "Kolawole", "Lanre", "Muyiwa", "Niyi", "Olamide", "Rotimi", "Sunday", "Taiwo", "Wasiu", "Kehinde", "Dare"],
    w: ["Abimbola", "Bukola", "Folake", "Ronke", "Simisola", "Titilayo", "Toyin", "Yewande", "Modupe", "Omotola", "Morenike", "Sade"],
    last: ["Adeyemi", "Akande", "Alabi", "Ogunbiyi", "Olatunji", "Oyelaran", "Shittu", "Sowande", "Balogun", "Adeleke", "Fagbemi", "Oshodi", "Akinola", "Durojaiye"],
  },
  Igbo: {
    m: ["Chibuzo", "Chinonso", "Ebuka", "Ikenna", "Kenechukwu", "Nnamdi", "Okechukwu", "Onyeka", "Somtochukwu", "Ugochukwu", "Arinze", "Obiora"],
    w: ["Amarachi", "Chiamaka", "Chioma", "Ebere", "Nkiru", "Nneka", "Oluchi", "Uju", "Adanna", "Ogechi"],
    last: ["Agu", "Anyanwu", "Azubuike", "Egwu", "Ibekwe", "Madu", "Nwachukwu", "Nwankwo", "Okafor", "Okpara", "Onuoha", "Umeh", "Ezeudu", "Ugwu"],
  },
  Hausa: {
    m: ["Aliyu", "Bashir", "Faruk", "Idris", "Kabiru", "Mustapha", "Nasir", "Sadiq", "Umar", "Yakubu"],
    w: ["Aisha", "Fatima", "Hadiza", "Hauwa", "Maryam", "Rahma", "Safiya", "Zara"],
    last: ["Abubakar", "Aminu", "Dankwa", "Ibrahim", "Lawan", "Mohammed", "Shehu", "Suleiman", "Tanko", "Usman"],
  },
  Efik: {
    m: ["Aniekan", "Bassey", "Ekong", "Emmanuel", "Itoro", "Otobong", "Ubong", "Uduak"],
    w: ["Arit", "Ekaette", "Idara", "Imaobong", "Mfon", "Nsikan"],
    last: ["Akpan", "Bassey", "Ekanem", "Essien", "Inyang", "Udoh", "Umoh", "Effiong"],
  },
  Edo: {
    m: ["Efosa", "Osagie", "Osaze", "Eghosa", "Nosa", "Uyi"],
    w: ["Adesuwa", "Eseosa", "Itohan", "Osarugue", "Isoken"],
    last: ["Aigbe", "Edokpolo", "Igbinedion", "Osunde", "Omoruyi", "Uwaifo"],
  },
};
const GROUPS = ["Yoruba", "Yoruba", "Yoruba", "Igbo", "Igbo", "Igbo", "Hausa", "Hausa", "Efik", "Edo"];
const BUSINESS = ["Prime", "Reliable", "Royal", "Crest", "Harbour", "Unity", "Summit", "Anchor", "Meridian", "Cornerstone", "Bluegate", "Evergreen"];

/* ---------- what each category's people do ----------
 * size: how many in all (the number on the directory tile)
 * fee: [lowest, highest] call-out, visit or day rate in naira
 * women: share of women; kinds: [role, services, work types] */
export const FILL = {
  electrician: { size: 48, fee: [5000, 20000], women: 0.12, firm: "Electrical", kinds: [
    ["Licensed Electrical Installer", "Conduit wiring, distribution boards and full house rewiring", [0, 2]],
    ["Electrician", "Tripping breakers, burnt sockets and fault finding", [1]],
    ["Solar & Electrical Installer", "Solar panels, inverters, lithium batteries and changeover", [3, 2]],
    ["Electrical Engineer", "Load calculation, three-phase supply and test certificates", [2, 0, 1]],
    ["Electrician", "Lighting, ceiling fans, water heaters and prepaid meter faults", [1, 2]],
    ["Licensed Electrical Installer", "Rewiring for older flats, earthing and surge protection", [0, 1]],
    ["Solar PV Installer", "Hybrid inverter upgrades and panel cleaning and checks", [3, 1]]] },
  plumber: { size: 36, fee: [4000, 14000], women: 0.1, firm: "Plumbing", kinds: [
    ["Plumber", "Burst pipes, leaking taps and running toilets", [0]],
    ["Plumber", "Full bathroom fit-outs, showers and water heaters", [1, 0]],
    ["Pump Technician", "Surface and submersible pumps, pressure tanks and boreholes", [2]],
    ["Plumber", "Blocked drains, soakaways and septic tank repairs", [3, 0]],
    ["Plumber & Pipefitter", "PPR re-piping, overhead tanks and kitchen sinks", [1, 2, 0]]] },
  ac: { size: 29, fee: [5000, 16000], women: 0.12, firm: "Cooling", kinds: [
    ["AC Technician", "Split unit washing, gas top-ups and leak repair", [0, 2]],
    ["AC Technician", "New split unit installs, tidy piping and relocation", [1, 0]],
    ["Refrigeration Technician", "Compressor faults, circuit board repair and fridges", [3, 2]],
    ["HVAC Engineer", "Ducted and cassette systems for homes and small offices", [1, 3, 0]]] },
  painter: { size: 22, fee: [3000, 12000], women: 0.2, firm: "Finishes", kinds: [
    ["Painter", "Room repaints, ceilings and woodwork", [0]],
    ["Painter & Decorator", "Feature walls, wallpaper and wall panels", [3, 0]],
    ["Painter & Decorator", "Screeding, POP ceilings and cornices", [2, 0]],
    ["Painter", "Exterior walls, fences and gates in weatherproof paint", [1]]] },
  carpenter: { size: 31, fee: [4000, 15000], women: 0.06, firm: "Woodworks", kinds: [
    ["Carpenter & Joiner", "Fitted wardrobes, shelving and storage beds", [0]],
    ["Carpenter", "Doors, frames, locks and burglary-proof fittings", [1]],
    ["Cabinet Maker", "Kitchen cabinets, worktops and pantry units", [2, 0]],
    ["Roofing Carpenter", "Roof timber, ceilings and leak repairs", [3]],
    ["Carpenter & Joiner", "Sofas, dining sets and furniture repair", [0, 1]]] },
  generator: { size: 18, fee: [5000, 14000], women: 0.05, firm: "Power", kinds: [
    ["Generator Mechanic", "Petrol generator servicing, plugs and carburettors", [0, 1]],
    ["Generator Engineer", "Diesel sets from 10 to 100kVA, injectors and load tests", [1, 0]],
    ["Generator Mechanic", "Manual and automatic changeover installs", [2, 0]],
    ["Generator Mechanic", "Soundproof canopies, exhausts and anti-vibration mounts", [3, 0]]] },
  tiler: { size: 14, fee: [3500, 10000], women: 0.08, firm: "Tiles", kinds: [
    ["Tiler", "Porcelain floors, skirting and stair nosing", [0]],
    ["Tiler", "Bathroom and kitchen walls, niches and splashbacks", [1, 2]],
    ["Tiler & Paver", "Interlocking for compounds, kerbs and drainage falls", [3, 0]]] },
  mechanic: { size: 27, fee: [5000, 18000], women: 0.1, firm: "Autos", kinds: [
    ["Auto Mechanic", "Engine servicing, belts and cooling system repairs", [0, 1]],
    ["Auto Electrician", "Diagnostics, batteries, alternators and wiring faults", [2]],
    ["Brake & Suspension Mechanic", "Brake pads, shock absorbers, bushings and wheel bearings", [3, 0]],
    ["Mobile Mechanic", "Breakdowns at home or by the road, jump starts and tyres", [1, 3]],
    ["Auto Mechanic", "Toyota, Honda and Lexus servicing and gearbox repairs", [0, 1]],
    ["Auto AC Technician", "Car AC gas, compressors and condenser repairs", [2, 1]]] },
  nanny: { size: 16, fee: [8000, 15000], edges: [[6000, 7500], [16000, 20000]], women: 1, firm: "", kinds: [
    ["Nanny for babies and toddlers", "Newborn care, feeding routines and nap times", [0, 2]],
    ["Nanny for school-age children", "School runs, homework help and children’s meals", [1, 0]],
    ["Nanny for toddlers", "Potty training, play and learning, and light cooking", [0, 1]],
    ["Night nanny", "Night feeds, sleep training and newborn care", [3, 0]],
    ["Weekend nanny", "Weekend care, outings and children’s parties", [4, 1]]] },
  surveyor: { size: 9, fee: [30000, 45000], edges: [[20000, 25000], [50000, 60000]], women: 0.15, firm: "Surveys", kinds: [
    ["Registered Land Surveyor", "Boundary surveys, beacons and survey plans", [0, 1]],
    ["Registered Land Surveyor", "Land title checks, charting and survey plans", [1, 0]],
    ["Building Surveyor", "Building condition reports, cracks and damp surveys", [2]],
    ["Quantity Surveyor", "Bills of quantities and cost checks for new homes", [3]]] },
  doctor: { size: 12, fee: [25000, 35000], edges: [[15000, 20000], [40000, 45000]], women: 0.5, firm: "Medical", kinds: [
    ["General Practitioner", "Home visits for fever, malaria, infections and check-ups", [0, 1]],
    ["Paediatrician", "Home visits for babies and children, and growth checks", [2, 0]],
    ["General Practitioner", "Blood pressure and diabetes reviews, and care for older adults", [3, 0]],
    ["Family Physician", "Family check-ups, minor wounds and referral letters", [1, 0, 3]]] },
  qhse: { size: 6, fee: [30000, 45000], edges: [[20000, 25000], [50000, 60000]], women: 0.3, firm: "Safety", kinds: [
    ["QHSE Inspector", "Site safety inspections, risk assessments and reports", [0, 1]],
    ["Fire Safety Inspector", "Fire risk checks, extinguishers and escape routes", [2, 0]],
    ["QHSE Inspector", "Lifting gear, scaffold and working-at-height inspections", [3, 0]]] },
};

/* first names or full names already used elsewhere in the prototype */
const TAKEN = new Set();
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, "-");
/* most people live near the middle of the city, fewer at the edges */
const HOMES = AREAS.map(([n]) => n).flatMap((n) => (["Yaba", "Surulere", "Ikeja", "Gbagada", "Maryland"].includes(n) ? [n, n, n] : ["Ajah", "Ikorodu", "Festac"].includes(n) ? [n] : [n, n]));

export function fillUp(trade, rows) {
  rows.forEach((r) => TAKEN.add(r[2]));
  const f = FILL[trade];
  const faces = FACES[trade] || [];
  return Array.from({ length: Math.max(0, f.size - rows.length) }, (_, i) => {
    const rnd = seeded(`${trade}-${i}`);
    const face = faces[i];
    const sex = face ? face.sex : rnd() < f.women ? "w" : "m";
    let group, name;
    do {
      group = face?.group || pick(rnd, GROUPS);
      name = `${pick(rnd, NAMES[group][sex])} ${pick(rnd, NAMES[group].last)}`;
      const [a, b] = name.split(" ");
      if (a === b) name = "";
    } while (!name || TAKEN.has(name));
    TAKEN.add(name);

    const [role, services, work] = f.kinds[i % f.kinds.length];
    const area = pick(rnd, HOMES);
    const at = [Math.round((rnd() * 2 - 1) * 10) / 10, Math.round((rnd() * 2 - 1) * 10) / 10];
    const years = 3 + Math.floor(rnd() * 15);
    /* a few are new, most have a steady history, a few are very busy */
    const busy = rnd();
    const reviews = busy < 0.15 ? 3 + Math.floor(rnd() * 5) : busy < 0.85 ? 8 + Math.floor(rnd() * 30) : 40 + Math.floor(rnd() * 45);
    const jobs = trade === "nanny" ? reviews : Math.round(reviews * (1.2 + rnd() * 1.1));
    /* rounded to something this many whole stars can average */
    const aim = busy < 0.15 ? 4.3 + rnd() * 0.6 : 4 + rnd() * 0.95;
    const rating = Math.round((Math.round(aim * reviews) / reviews) * 10) / 10;
    const [low, high] = f.fee;
    const step = high > 20000 ? 5000 : 500;
    /* most fees sit in the usual band; a few are cheaper or dearer, so every
     * price filter finds someone */
    const [cheap, dear] = f.edges || [[3000, 4500], [16000, 24000]];
    const [from, to, at01] = i % 6 === 2 ? [...cheap, rnd()] : i % 6 === 4 ? [...dear, rnd()] : [low, high, 0.65 * rnd() + 0.35 * (years / 18)];
    const fee = Math.round((from + (to - from) * at01) / step) * step;
    const available = ["today", "week", "week", "today", "later"][Math.floor(rnd() * 5)];
    const replies = available === "today" ? 1 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 5);

    let badges, verify;
    if (trade === "nanny") {
      badges = [i % 3 === 0 ? "livein" : "liveout"];
      verify = ["id", "references", ...(rnd() < 0.55 ? ["firstaid"] : [])];
    } else {
      badges = [...(rnd() < 0.75 ? ["home"] : [])];
      if (available === "today" && rnd() < 0.55) badges.push("urgent");
      else if (rnd() < 0.3) badges.push("allday");
      const licensed = ["electrician", "surveyor", "doctor", "qhse"].includes(trade) || (["plumber", "ac", "generator", "mechanic"].includes(trade) && rnd() < 0.6);
      verify = [...(licensed ? ["licence"] : []), ...(rnd() < 0.45 ? ["insured"] : []), ...(rnd() < 0.55 || !licensed ? ["references"] : [])];
    }
    if (reviews > 30 && rating >= 4.6 && badges.length < 3) badges.push("demand");

    /* best match: the people written by hand stay on top, then photo, rating and history */
    const rank = Math.round(38 + (rating - 4) * 22 + Math.min(12, reviews / 5) + (face ? 8 : 0));
    const firm = f.firm ? `${rnd() < 0.5 ? name.split(" ")[1] : pick(rnd, BUSINESS)} ${f.firm}` : "";
    const langs = `English, ${group === "Edo" ? "Edo" : group}${rnd() < 0.3 ? ", Pidgin" : ""}`;
    return [trade, slug(name), trade === "doctor" ? `Dr ${name}` : name, firm, area, at, 12 + Math.floor(rnd() * 5) * 4, fee, rating, reviews, jobs, years,
      badges, verify, available, replies, work, rank, face ? face.src : "", role, services, langs];
  });
}
