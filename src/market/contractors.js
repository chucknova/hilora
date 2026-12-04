/**
 * PROTOTYPE DATA — every contractor on the marketplace (results + profile).
 *
 * 36 people across seven trades, placed on a rough map of Lagos so distances
 * and "covers your area" are real: each has a base point (an area centre plus
 * an offset in km) and a travel radius. Prices, ratings and job counts are
 * made up but hang together (a 4.4 has a few 4-star reviews, the rating bars
 * add up to the review count, the call-out fee matches their service prices).
 *
 * The first three electricians are the ones who quote on the sample job
 * (data.js QUOTES); other names match My jobs (AquaFix, CoolBreeze, PowerFix,
 * TileWorks, VoltPro). Business names are here but the pages only show them
 * once a booking is confirmed.
 *
 * Replace with API data.
 */
import { AREAS } from "./locate.js";

/* ---------- trades: menu label, plural, filters and profile templates ---------- */
export const TRADES = {
  electrician: {
    label: "Electrician", plural: "electricians",
    work: ["Rewiring", "Repairs & fault finding", "New installation", "Solar & inverter"],
    examples: "Fix sockets that keep tripping|Install a new distribution board|Full rewire of a 3-bedroom flat|Set up a 5kVA inverter and batteries|Add outdoor security lights",
    fees: [["Full house wiring", "Conduit, wiring, sockets, lighting and DB for a new build", 650000], ["Solar & inverter install", "Panel mounting, inverter, battery bank and changeover", 180000], ["Fault finding call-out", "Diagnosis and minor repairs, materials extra", 25000]],
    skills: ["House wiring", "DB installation", "Solar PV", "Inverters", "Earthing", "Fault finding", "Load calculation", "Testing and certification", "Generator changeover", "CCTV cabling", "Smart lighting", "Meter relocation"],
    certs: ["NEMSA Electrical Installer Licence", "COREN Registered Engineering Technician", "Solar PV Installation Certificate", "Site Safety Level 1"],
    promise: "I test every circuit before handover and explain what I’ve done.",
  },
  plumber: {
    label: "Plumber", plural: "plumbers",
    work: ["Leaks & repairs", "Bathroom & kitchen fitting", "Pumps & boreholes", "Drainage"],
    examples: "Fix a leaking kitchen sink|Replace a burst pipe|Install a water heater|Service my borehole pump|Unblock the bathroom drain",
    fees: [["Leak repair", "Find and fix leaks, small parts included", 15000], ["Bathroom fitting", "WC, basin, shower and pipework for one bathroom", 120000], ["Water pump service", "Surface or submersible pump, pressure check", 18000]],
    skills: ["Leak detection", "Pipe replacement", "PPR and PVC piping", "Water heaters", "Borehole pumps", "Overhead tanks", "Bathroom fitting", "Kitchen sinks", "Drain unblocking", "Septic tanks"],
    certs: ["NABTEB Plumbing and Pipefitting", "Lagos State Trade Test (Plumbing)", "Site Safety Level 1"],
    promise: "I pressure-test every repair before I leave.",
  },
  ac: {
    label: "AC repair", plural: "AC technicians",
    work: ["Servicing", "Installation", "Gas refill", "Repairs"],
    examples: "Service 2 split AC units|Install a new 1.5hp split AC|AC is running but not cooling|Gas top-up for my AC|Move an AC to another room",
    fees: [["Split unit servicing", "Wash, clean filters and check gas, per unit", 15000], ["New installation", "Mount, pipe and test one split unit", 35000], ["Gas refill", "Leak check and R410A or R22 top-up", 25000]],
    skills: ["Split units", "Standing units", "Gas refill", "Leak repair", "Compressor faults", "PCB repair", "Piping", "Ducted systems", "Fridges and freezers"],
    certs: ["Refrigeration and AC Trade Test", "Refrigerant Handling Certificate", "Site Safety Level 1"],
    promise: "I leave every unit cleaned, tested and cooling.",
  },
  painter: {
    label: "Painter", plural: "painters",
    work: ["Interior", "Exterior", "POP & screeding", "Wallpaper"],
    examples: "Repaint living room and hallway|Paint the front gate|Screed and paint a bedroom|Wallpaper a feature wall|Paint the outside of a bungalow",
    fees: [["Room repaint", "Walls and ceiling of one room, labour only", 45000], ["Exterior painting", "Per storey, scraping and two coats", 250000], ["POP ceiling", "Per room, with cornice and finishing", 90000]],
    skills: ["Emulsion", "Texcote", "Screeding", "POP ceilings", "Wallpaper", "Feature walls", "Gate and metal painting", "Wood varnish"],
    certs: ["NABTEB Painting and Decorating", "Working at Height Certificate"],
    promise: "I cover floors and furniture and clean up before I leave.",
  },
  carpenter: {
    label: "Carpenter", plural: "carpenters",
    work: ["Furniture", "Doors & frames", "Kitchen cabinets", "Roofing"],
    examples: "Build a wardrobe in the master bedroom|Fix a door that won’t close|New kitchen cabinets|Repair a broken chair|Replace roof timber",
    fees: [["Door fitting", "Hang and fit one door, with locks", 25000], ["Built-in wardrobe", "Per bedroom, with drawers and hanging space", 280000], ["Kitchen cabinets", "Base and wall units for a standard kitchen", 450000]],
    skills: ["Wardrobes", "Kitchen cabinets", "Door fitting", "Lock repair", "TV units", "Furniture repair", "Roof timber", "Wood finishing"],
    certs: ["NABTEB Carpentry and Joinery", "Site Safety Level 1"],
    promise: "I measure twice and show you a drawing before I cut.",
  },
  generator: {
    label: "Generator mechanic", plural: "generator mechanics",
    work: ["Servicing", "Repairs", "Changeover install", "Soundproofing"],
    examples: "Generator servicing, 7.5kVA|Generator won’t start|Install an automatic changeover|Build a soundproof canopy|Generator smokes when running",
    fees: [["Servicing, up to 7.5kVA", "Oil, filters, plugs and a full check", 32000], ["Major repair", "Diagnosis and repair, parts extra", 60000], ["Changeover switch", "Supply and fit a manual changeover", 45000]],
    skills: ["Petrol generators", "Diesel generators", "Rewinding", "Carburettors", "AVR repair", "Changeover switches", "Soundproof canopies", "Load testing"],
    certs: ["Mechanical Trade Test (Generators)", "Site Safety Level 1"],
    promise: "I explain the fault in plain terms before I fix anything.",
  },
  tiler: {
    label: "Tiler", plural: "tilers",
    work: ["Floor tiling", "Wall tiling", "Retiling & repairs", "Interlocking"],
    examples: "Retile bathroom floor|Tile the kitchen walls|Replace cracked tiles|Interlocking for the compound|Tile a 3-bedroom flat",
    fees: [["Floor tiling", "Per square metre, labour only", 4500], ["Bathroom retile", "Strip, level and retile one bathroom", 120000], ["Interlocking paving", "Per square metre, with kerbs", 3500]],
    skills: ["Floor tiles", "Wall tiles", "Marble", "Granite", "Levelling", "Grouting", "Interlocking", "Bathroom retiling"],
    certs: ["NABTEB Tiling and Masonry", "Site Safety Level 1"],
    promise: "I level every floor and seal the grout before I leave.",
  },
};

export const BADGES = {
  home: { cls: "home", icon: "i-home.svg", text: "Home Visits" },
  urgent: { cls: "urgent", icon: "i-bolt.svg", text: "Urgent in 3 hrs" },
  allday: { cls: "allday", icon: "i-calendar-repeat.svg", text: "24/7 Service" },
  demand: { cls: "demand", icon: "i-hot.svg", text: "In Demand" },
};
export const VERIFY = { licence: "Licence checked", insured: "Insured", references: "References checked" };

/* ---------- the people ----------
 * [trade, id, name, business, area, [km east, km north], radius km, call-out ₦,
 *  rating, reviews, jobs, years, badges, verify, available (today|week|later),
 *  replies (hours), work types (indexes into the trade's list), rank (best match),
 *  photo, role, services, languages]
 */
const A = (n) => `/assets/hero-v2/avatar-${n}.jpg`;
const ROWS = [
  ["electrician", "chinedu", "Chinedu Okafor", "Bright Spark Electrical", "Yaba", [2.4, 0], 30, 8000, 4.9, 38, 52, 11, ["home", "urgent"], ["licence", "insured", "references"], "today", 3, [0, 1, 3], 98, "/assets/market/contractor-1.webp", "Licensed Electrical Installer", "Full house rewiring, solar & inverter install and fault-finding call-outs", "English, Igbo"],
  ["electrician", "emmanuel", "Emmanuel Irinen", "PowerLine Installations", "Ebute Metta", [0, 0.2], 15, 10000, 4.8, 27, 41, 8, ["home", "demand"], ["licence", "insured"], "today", 1, [0, 1, 2], 95, "/assets/market/contractor-2.webp", "Licensed Electrical Installer", "Distribution boards, earthing and generator changeover", "English, Pidgin"],
  ["electrician", "tunde", "Tunde Bakare", "Bakare Electrical Works", "Surulere", [-2.2, -0.6], 25, 12000, 4.7, 52, 96, 14, ["home", "allday"], ["licence", "references"], "week", 2, [0, 1, 2], 93, "/assets/market/contractor-3.webp", "Electrical Engineer", "Commercial wiring, load calculation, testing and certification", "English, Yoruba"],
  ["electrician", "yusuf", "Yusuf Bello", "Bello Electrical Services", "Maryland", [0.4, -0.3], 16, 11000, 4.7, 31, 47, 10, ["home", "allday"], ["licence", "insured"], "today", 2, [0, 1, 2], 88, "", "Licensed Electrical Installer", "Emergency call-outs, distribution boards and earthing", "English, Hausa"],
  ["electrician", "ngozi", "Ngozi Eze", "Eze Power Solutions", "Gbagada", [0.5, -0.5], 18, 7000, 4.8, 21, 29, 6, ["home"], ["licence"], "week", 2, [3, 2, 1], 86, "", "Solar & Electrical Installer", "Solar panels, inverter and battery setups, and changeover switches", "English, Igbo"],
  ["electrician", "ifeanyi", "Ifeanyi Nwosu", "Nwosu Solar & Electrical", "Ikeja", [0.8, -1.2], 25, 15000, 4.9, 44, 70, 12, ["home", "demand"], ["licence", "insured", "references"], "later", 4, [3, 0, 2], 85, "", "Solar PV Installer", "Hybrid inverter systems, solar panels and full house wiring", "English, Igbo"],
  ["electrician", "musa", "Musa Abdullahi", "Northstar Electrical", "Yaba", [-0.8, 1.2], 12, 5000, 4.6, 14, 18, 5, ["urgent"], ["licence"], "today", 1, [1, 2], 82, "", "Electrician", "Fault finding, socket and switch replacement, and lighting", "English, Hausa"],
  ["electrician", "kunle", "Kunle Ogunleye", "VoltPro Electrical", "Surulere", [0.5, 1], 20, 9000, 4.3, 19, 33, 9, ["home"], ["licence"], "week", 6, [0, 1], 74, A("tunde"), "Licensed Electrical Installer", "Rewiring, meter relocation and fault finding", "English, Yoruba"],
  ["electrician", "bola", "Bola Ajayi", "Ajayi Electricals", "Ebute Metta", [-1, 0.5], 10, 6000, 4.5, 9, 12, 4, ["urgent"], ["licence"], "today", 1, [1], 78, "", "Electrician", "Fault finding, tripping breakers and light fittings", "English, Yoruba"],
  ["electrician", "femi", "Femi Oladipo", "Brightline Electrical", "Lekki", [-1.5, 0], 14, 20000, 4.8, 36, 58, 13, ["home", "demand"], ["licence", "insured", "references"], "week", 3, [2, 0, 3], 90, "", "Electrical Engineer", "New builds, smart lighting and solar backup for homes", "English, Yoruba"],

  ["plumber", "abubakar", "Abubakar Sani", "AquaFix Plumbing", "Yaba", [1, -1], 15, 5000, 4.8, 33, 61, 9, ["home", "urgent"], ["licence"], "today", 1, [0, 2, 3], 94, A("abubakar"), "Plumber", "Leaks, burst pipes, water pumps and blocked drains", "English, Hausa"],
  ["plumber", "zainab", "Zainab Lawal", "FlowRight Plumbing", "Surulere", [0.6, 0.4], 12, 7000, 4.9, 18, 24, 6, ["home"], ["licence", "insured"], "today", 2, [0, 1], 92, A("zainab"), "Plumber", "Bathroom and kitchen fittings, water heaters and leak repairs", "English, Yoruba"],
  ["plumber", "uche", "Uche Obi", "Obi Plumbing Services", "Ebute Metta", [0.3, -0.4], 15, 6000, 4.6, 40, 88, 15, ["allday", "urgent"], ["licence", "references"], "today", 1, [0, 3, 2], 89, "", "Plumber", "Emergency leaks, septic and drainage, pipe replacement", "English, Igbo"],
  ["plumber", "gbenga", "Gbenga Afolabi", "Afolabi Water Works", "Ikeja", [-0.6, 0.8], 20, 10000, 4.7, 26, 39, 11, ["home", "demand"], ["licence", "insured"], "week", 3, [2, 1], 86, "", "Plumber", "Borehole pumps, overhead tanks and full bathroom fit-outs", "English, Yoruba"],
  ["plumber", "segun", "Segun Bankole", "Island Plumbing Co", "Victoria Island", [0.8, -0.2], 20, 9000, 4.7, 28, 44, 12, ["home", "allday"], ["licence", "insured", "references"], "today", 2, [0, 1, 3], 88, "", "Plumber", "Leaks, bathroom refits and drainage for flats and estates", "English, Yoruba"],
  ["plumber", "peter", "Peter Okon", "Okon Plumbing & Fittings", "Lekki", [-2, 0.5], 12, 12000, 4.5, 11, 15, 7, ["home"], ["licence"], "week", 4, [1, 0], 80, "", "Plumber", "Kitchen and bathroom fittings and water heaters", "English, Efik"],

  ["ac", "kemi", "Kemi Adebayo", "CoolBreeze Services", "Surulere", [1, 0.5], 18, 8000, 4.8, 45, 112, 8, ["home", "demand"], ["licence", "insured"], "today", 2, [0, 1, 2, 3], 95, A("kemi"), "AC Technician", "Split and standing unit servicing, gas top-ups and installs", "English, Yoruba"],
  ["ac", "chukwuma", "Chukwuma Eze", "Arctic Air NG", "Yaba", [-0.5, -0.8], 14, 6000, 4.6, 22, 37, 7, ["urgent"], ["licence"], "today", 1, [0, 3, 2], 88, "", "AC Technician", "AC repairs, gas refill, and fridge and freezer repairs", "English, Igbo"],
  ["ac", "ahmed", "Ahmed Garba", "Chill Point AC", "Ikeja", [0.5, 0.5], 20, 10000, 4.7, 30, 54, 12, ["home", "allday"], ["licence", "references"], "week", 3, [1, 0], 86, "", "AC Technician", "New AC installs, piping and servicing contracts", "English, Hausa"],
  ["ac", "damilola", "Damilola Ojo", "Ojo Cooling Systems", "Victoria Island", [0.5, 0.3], 15, 15000, 4.9, 16, 21, 9, ["home"], ["licence", "insured", "references"], "week", 4, [1, 0, 3], 84, "", "HVAC Engineer", "Ducted and split systems for homes and offices", "English, Yoruba"],

  ["painter", "ibrahim", "Ibrahim Yusuf", "Brush & Roll Finishes", "Yaba", [0.3, 0.6], 20, 5000, 4.7, 29, 46, 10, ["home"], ["references"], "week", 3, [0, 1, 2], 92, A("ibrahim"), "Painter & Decorator", "Interior and exterior painting, POP ceilings and screeding", "English, Hausa"],
  ["painter", "adaeze", "Adaeze Nnamdi", "Fine Finish Interiors", "Lekki", [-1, -0.3], 18, 10000, 4.9, 24, 31, 7, ["home", "demand"], ["references", "insured"], "week", 2, [0, 3], 90, A("adaeze"), "Painter & Decorator", "Interior painting, feature walls and wallpaper", "English, Igbo"],
  ["painter", "sola", "Sola Adewale", "Adewale Paints & Decor", "Surulere", [-0.5, 0.5], 15, 3000, 4.4, 12, 20, 5, ["home"], ["references"], "today", 2, [0, 1], 80, "", "Painter", "Room repaints, gates and fences, and exterior walls", "English, Yoruba"],
  ["painter", "obinna", "Obinna Uzor", "Uzor Coatings", "Gbagada", [0, 0.6], 15, 7000, 4.6, 19, 26, 8, ["home"], ["references", "insured"], "week", 3, [1, 2], 84, "", "Painter & Decorator", "Exterior coatings, texcote and POP ceilings", "English, Igbo"],

  ["carpenter", "godwin", "Godwin Etim", "Etim Woodworks", "Yaba", [-0.4, -0.4], 20, 5000, 4.8, 27, 40, 16, ["home"], ["references"], "week", 4, [0, 2, 1], 92, "", "Carpenter & Joiner", "Built-in wardrobes, kitchen cabinets and door fitting", "English, Efik"],
  ["carpenter", "rasheed", "Rasheed Lawal", "Lawal Carpentry", "Mushin", [0.2, 0.3], 12, 4000, 4.5, 15, 22, 9, ["urgent"], ["references"], "today", 1, [1, 0], 85, "", "Carpenter", "Door and lock repairs, and furniture repairs", "English, Yoruba"],
  ["carpenter", "emeka", "Emeka Chukwu", "Oak & Iron Interiors", "Ikeja", [1, 0], 22, 12000, 4.9, 20, 28, 12, ["home", "demand"], ["references", "insured"], "later", 6, [2, 0, 3], 88, "", "Carpenter & Joiner", "Custom kitchens, TV units and roofing timber", "English, Igbo"],

  ["carpenter", "tobi", "Tobi Fashola", "Fashola Joinery", "Ajah", [-1, 0.4], 18, 8000, 4.7, 17, 25, 9, ["home"], ["references", "insured"], "week", 3, [2, 1, 0], 86, "", "Carpenter & Joiner", "Kitchen cabinets, doors and wardrobes for new homes", "English, Yoruba"],

  ["generator", "daniel", "Daniel Okoro", "PowerFix Mechanics", "Ikeja", [-0.5, -1], 20, 7000, 4.7, 50, 130, 12, ["home", "allday"], ["licence", "references"], "today", 1, [0, 1, 2, 3], 94, A("daniel"), "Generator Mechanic", "Servicing for 2.5 to 20kVA sets, rewinding and changeover installs", "English, Pidgin"],
  ["generator", "lateef", "Lateef Ogundipe", "Gen Doctor Lagos", "Yaba", [0.6, 0.9], 15, 5000, 4.6, 34, 75, 10, ["urgent", "allday"], ["references"], "today", 1, [1, 0], 90, "", "Generator Mechanic", "Emergency repairs, carburettor and starter faults", "English, Yoruba"],
  ["generator", "hassan", "Hassan Musa", "Musa Power Engineering", "Surulere", [-0.8, -0.2], 18, 9000, 4.8, 23, 41, 14, ["home"], ["licence", "insured", "references"], "week", 3, [2, 3, 0], 87, "", "Generator Engineer", "Diesel generators, soundproof canopies and automatic changeovers", "English, Hausa"],
  ["generator", "victor", "Victor Edet", "Edet Generators", "Lekki", [-1.2, 0.2], 15, 8000, 4.4, 10, 14, 6, ["home"], ["references"], "week", 2, [0, 1], 78, "", "Generator Mechanic", "Petrol and diesel generator servicing", "English, Efik"],

  ["tiler", "ifeoma", "Ifeoma Okeke", "TileWorks Lagos", "Ikeja", [0, 0.5], 20, 6000, 4.4, 22, 35, 8, ["home"], ["references"], "week", 3, [0, 1, 2], 84, A("ifeoma"), "Tiler", "Floor and wall tiling, and bathroom retiling", "English, Igbo"],
  ["tiler", "babatunde", "Babatunde Salako", "Salako Tiles & Stones", "Surulere", [0.4, -0.6], 18, 5000, 4.7, 31, 52, 13, ["home", "demand"], ["references"], "week", 2, [0, 3], 90, "", "Tiler", "Floor tiling, marble and interlocking paving", "English, Yoruba"],
  ["tiler", "kelechi", "Kelechi Ani", "Ani Finishes", "Yaba", [-0.6, 0.3], 12, 4000, 4.6, 13, 17, 5, ["urgent"], ["references"], "today", 1, [2, 1], 86, "", "Tiler", "Cracked tile repairs and kitchen splashbacks", "English, Igbo"],
  ["tiler", "chidi", "Chidi Okonkwo", "Island Tiles & Finishes", "Lekki", [-1.8, -0.3], 16, 7000, 4.8, 19, 27, 10, ["home", "demand"], ["references", "insured"], "week", 2, [0, 1, 2], 88, "", "Tiler", "Porcelain and marble floors, bathroom and kitchen walls", "English, Igbo"],
];

/* ---------- helpers ---------- */
const AREA_AT = Object.fromEntries(AREAS.map(([n, lat, lng]) => [n, [lat, lng]]));
const KM_LAT = 110.6;
const KM_LNG = 110.3; // at Lagos' latitude
const hash = (s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

export function km(a, b) {
  const dy = (a[0] - b[0]) * KM_LAT;
  const dx = (a[1] - b[1]) * KM_LNG;
  return Math.round(Math.hypot(dx, dy) * 10) / 10;
}
export const areaPoint = (name) => AREA_AT[name.replace(/, Lagos$/, "")] || AREA_AT.Yaba;

// a soft initials avatar for people without a photo (an <img> src, so every
// place that shows a face works the same)
const TINTS = [["#e9e7ff", "#3b2f9e"], ["#e3f1ff", "#1d4f91"], ["#e6f6ee", "#1f6b47"], ["#fff0e3", "#94501b"], ["#fde8f1", "#8f2456"], ["#eef0f4", "#2d3552"]];
function initials(name) {
  const [bg, fg] = TINTS[hash(name) % TINTS.length];
  const ab = name.split(" ").map((w) => w[0]).join("").slice(0, 2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${bg}"/><text x="60" y="60" dy=".35em" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="700" fill="${fg}">${ab}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const round = (n) => (n >= 100000 ? Math.round(n / 5000) * 5000 : n >= 10000 ? Math.round(n / 1000) * 1000 : Math.round(n / 500) * 500);

export const CONTRACTORS = ROWS.map((r) => {
  const [trade, id, name, business, area, [east, north], radius, fee, rating, reviews, jobs, years, badges, verify, available, replies, work, rank, photo, role, services, languages] = r;
  const base = AREA_AT[area];
  const at = [base[0] + north / KM_LAT, base[1] + east / KM_LNG];
  const t = TRADES[trade];
  const typical = { electrician: 10000, plumber: 7000, ac: 9000, painter: 6000, carpenter: 6000, generator: 7000, tiler: 5000 }[trade];
  const factor = Math.min(1.4, Math.max(0.8, 0.6 + (0.4 * fee) / typical));
  return {
    id, trade, name, first: name.split(" ")[0], business, area, at, radius, fee, rating, reviews, jobs, years,
    badges, verify, available, urgent: badges.includes("urgent"), work: work.map((i) => t.work[i]), rank,
    photo: photo || initials(name), hasPhoto: !!photo, role, services, languages,
    replies: replies === 1 ? "about 1 hour" : `about ${replies} hours`, replyHours: replies,
    covers: radius >= 25 ? "covers Lagos & Ogun" : radius >= 18 ? "covers most of Lagos" : `covers ${area} and nearby`,
    fees: t.fees.map(([title, desc, price]) => ({ title, desc, price: round(price * factor) })),
  };
});

export const byId = (id) => CONTRACTORS.find((c) => c.id === id);
export const plural = (trade, n = 2) => (n === 1 ? TRADES[trade].plural.replace(/s$/, "") : TRADES[trade].plural);

/* ---------- profile details (about, skills, certificates, reviews) ---------- */
const OVERRIDES = {
  chinedu: {
    about: "COREN-registered electrical technician handling full house wiring, distribution boards, solar-inverter integration and fault finding. I test and certify every installation before handover.",
    fees: [{ title: "Full house wiring", desc: "Conduit, wiring, sockets, lighting and DB for a new build", price: 650000 }, { title: "Solar & inverter install", desc: "Panel mounting, inverter, battery bank and changeover", price: 180000 }, { title: "Fault finding call-out", desc: "Diagnosis and minor repairs, materials extra", price: 25000 }],
    skills: ["House wiring", "DB installation", "Solar PV", "Inverters", "Earthing", "Fault finding", "Load calculation", "Testing and certification", "Generator changeover", "CCTV cabling"],
    certs: ["COREN Registered Engineering Technician", "NEMSA Electrical Installer Licence", "Solar PV Installation Certificate", "Site Safety Level 1"],
  },
};

const REVIEWERS = ["Grace E.", "Ibrahim K.", "Tola A.", "Chiamaka N.", "Femi O.", "Aisha B.", "Kayode M.", "Blessing U.", "Seun F.", "Halima D.", "Obiora C.", "Yetunde S.", "Ruth I.", "Maryam T.", "Dayo P.", "Nkechi O.", "Tobi L.", "Fatima Y."];

// review text per trade; {first} becomes the contractor's first name
const REVIEW_TEXT = {
  electrician: [
    [5, "Absolutely excellent. {first} fixed an issue two other technicians couldn’t resolve. It took some extra time, but I’m thrilled with the outcome."],
    [4, "The job met all the standards, but there was room for improvement in communication. Clearer updates would have made it even better.", "Fair point, thank you. I now send daily updates on every job."],
    [5, "Came the same evening when half the house went off. Found a burnt cable in the DB and replaced it neatly. Very calm and polite."],
    [5, "Installed our inverter and 4 batteries. Labelled everything and showed us how to switch over. No more NEPA stress."],
    [4, "Good work on the sockets and lights. Arrived an hour late on day two, but called ahead to say so."],
    [5, "{first} rewired our 2-bedroom flat in three days and left the place clean. Gave us a test report for the landlord."],
  ],
  plumber: [
    [5, "Found the leak behind the kitchen wall without breaking more tiles than needed. Fixed in one visit."],
    [5, "Our pump stopped pushing water upstairs. {first} replaced the pressure switch and we had water in an hour."],
    [4, "Neat bathroom fitting and fair price. Had to come back once to tighten the shower mixer, sorted the same day.", "Thanks for flagging it. I now check every joint again before I leave."],
    [5, "Very honest. Told me I didn’t need a new heater, just a new element. Saved me a lot of money."],
    [4, "Unblocked the drain and cleaned up after. Slightly more than quoted because of an extra fitting."],
    [5, "Arrived at 7am on a Sunday for a burst pipe. Calm, quick and polite."],
  ],
  ac: [
    [5, "Serviced 3 split units in one morning. The bedroom AC is cooling properly for the first time in months."],
    [4, "Good service and fair price. Came later than planned but kept me updated.", "Sorry about the delay, traffic on Third Mainland. Thanks for your patience."],
    [5, "{first} found a gas leak that two other technicians missed. Fixed the leak before topping up."],
    [5, "Installed a new 1.5hp unit with tidy piping and no mess on the wall."],
    [4, "Did a good job on the standing unit. Would have liked a written report of what was changed."],
    [5, "Very professional. Covered the bed and furniture before washing the indoor unit."],
  ],
  painter: [
    [5, "Repainted our living room and hallway. Clean lines, no drips, and they covered every piece of furniture."],
    [4, "Lovely finish on the exterior. Took a day longer than planned because of rain.", "Thank you. We don’t paint outside in the rain, so we always add a weather day now."],
    [5, "{first} helped us pick colours and did a beautiful feature wall. Very patient."],
    [5, "Screeded and painted two bedrooms. Walls are smooth as glass."],
    [4, "Good work on the gate, though they left some paint tins behind. Came back for them the next day."],
    [5, "Fair price, finished on time and cleaned up properly."],
  ],
  carpenter: [
    [5, "Built a wardrobe that fits the alcove perfectly. Soft-close hinges and solid wood, not chipboard."],
    [4, "Kitchen cabinets look great. The install ran two days over, but the finish is worth it.", "Thank you. The worktop delivery was late; I now order it before we start."],
    [5, "Fixed three doors that had been sticking for a year. Took one afternoon."],
    [5, "{first} showed us a drawing first and built exactly that. Very neat workshop too."],
    [4, "Good repair on our dining chairs. Could have matched the varnish a little better."],
    [5, "Replaced rotten roof timber before the rains. Explained everything with photos."],
  ],
  generator: [
    [5, "Generator wouldn’t start for a week. {first} fixed the carburettor in under an hour."],
    [5, "Serviced our 7.5kVA and showed me the old filters. Runs quieter now."],
    [4, "Good changeover install. Had to come back to swap a breaker, sorted the same day.", "Thanks. The first breaker was faulty from the supplier; I test them before fitting now."],
    [5, "Built a soundproof canopy. The neighbours have stopped complaining."],
    [4, "Fair price for the repair, but waited a day for a part."],
    [5, "Honest and on time. Told me what to do myself between services."],
  ],
  tiler: [
    [5, "Retiled our bathroom floor. Perfectly level and the water runs to the drain now."],
    [4, "Nice kitchen wall tiles. A couple of spacers were left in the grout, fixed when I asked.", "Thanks for pointing it out. I now do a final check with the client before I leave."],
    [5, "{first} replaced cracked tiles and matched them so well I can’t tell which are new."],
    [5, "Interlocking in the compound looks great and drains properly in the rain."],
    [4, "Good work, slightly slower than promised."],
    [5, "Very tidy. Cut every tile outside and swept up each evening."],
  ],
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function profile(c) {
  const t = TRADES[c.trade];
  const o = OVERRIDES[c.id] || {};
  const h = hash(c.id);
  const licence = c.verify.includes("licence");
  // skills: a person-specific slice of the trade's list (always 6 to 10)
  const n = 6 + (h % 5);
  const skills = o.skills || [...t.skills.slice(h % 3), ...t.skills.slice(0, h % 3)].slice(0, n);
  const certs = o.certs || t.certs.filter((x) => licence || !/Licen/.test(x)).slice(0, 1 + c.verify.length);
  const about = o.about || `${c.role} based in ${c.area}, Lagos, with ${c.years} years in the trade. ${c.services}. ${t.promise}`;

  // rating bars that add up: 5★ and 4★ only, mixed to hit the average
  const five = Math.round(c.reviews * (c.rating - 4));
  const bars = [five, c.reviews - five, 0, 0, 0];

  // up to 6 reviews, newest first, from the trade's pool (good ratings keep their 4★ ones lower down)
  const pool = REVIEW_TEXT[c.trade];
  const order = c.id === "chinedu" ? [0, 1, 2, 3, 4, 5] : pool.map((_, i) => (i + h) % pool.length);
  let day = 14 - (h % 6); // newest is a few days before the sample job
  let month = 10; // November
  const reviews = order.slice(0, Math.min(6, c.reviews)).map((i, k) => {
    const [stars, text, reply] = pool[i];
    const date = `${day} ${MONTHS[month]} 2026`;
    day -= 4 + ((h >> k) % 9);
    if (day < 1) { month -= 1; day += 30; }
    return {
      who: REVIEWERS[(h + k * 5) % REVIEWERS.length],
      stars, text: text.replace("{first}", c.first),
      reply: reply ? { who: `Reply from ${c.first}`, text: reply } : null,
      date,
    };
  });
  // Chinedu keeps the reviews from the design
  if (c.id === "chinedu") {
    const dates = ["12 Oct 2026", "28 Sep 2026", "19 Sep 2026", "2 Sep 2026", "21 Aug 2026", "9 Aug 2026"];
    reviews.forEach((r, k) => (r.date = dates[k]));
    reviews[0].who = "Grace E.";
    reviews[0].text = "Absolutely excellent. He fixed an issue two other technicians couldn’t resolve. It took some extra time, but I’m thrilled with the outcome.";
    reviews[1].who = "Ibrahim K.";
  }

  return { about, skills, certs, bars, reviews, fees: o.fees || c.fees };
}
