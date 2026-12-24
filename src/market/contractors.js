/**
 * PROTOTYPE DATA — every contractor on the marketplace (directory, results,
 * profile).
 *
 * 268 people in twelve categories, the same numbers as the directory tiles
 * (J12-00). 39 are written by hand below; people.js fills in the rest from a
 * fixed seed. They sit on a rough map of Lagos so distances and "covers your
 * area" are real: each has a base point (an area centre plus an offset in km)
 * and a travel radius. Prices, ratings and job counts are made up but hang
 * together (the rating bars add up to the review count and to the average).
 *
 * The first three electricians are the ones who quote on the sample job
 * (data.js QUOTES); other names match My jobs (AquaFix, CoolBreeze, PowerFix,
 * TileWorks, VoltPro). Business names are here but the pages only show them
 * once the contractor accepts a booking.
 *
 * TRADES also holds the words that differ by category. A nanny has a day rate
 * (not a call-out fee), types of care, children's ages, and checks instead of
 * a licence; doctors and surveyors charge per visit.
 *
 * Replace with API data.
 */
import { AREAS } from "./locate.js";
import { fillUp, FILL, hash, seeded } from "./people.js";
import { WORK, OWN_WORK, OWN_FACES } from "./photos.js";

/* ---------- trades: menu label, plural, filters and profile templates ---------- */
export const TRADES = {
  electrician: {
    label: "Electrician", plural: "electricians", checked: "licence-checked",
    work: ["Rewiring", "Repairs & fault finding", "New installation", "Solar & inverter"],
    examples: "Fix sockets that keep tripping|Install a new distribution board|Full rewire of a 3-bedroom flat|Set up a 5kVA inverter and batteries|Add outdoor security lights",
    fees: [["Full house wiring", "Conduit, wiring, sockets, lighting and DB for a new build", 650000], ["Solar & inverter install", "Panel mounting, inverter, battery bank and changeover", 180000], ["Fault finding call-out", "Diagnosis and minor repairs, materials extra", 8000]],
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
    label: "AC repair", plural: "AC technicians", tile: "AC repair",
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
    label: "Generator mechanic", plural: "generator mechanics", tile: "Generator repair",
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
  mechanic: {
    label: "Mechanic", plural: "mechanics",
    work: ["Servicing", "Engine & gearbox", "Electrical & AC", "Brakes & suspension"],
    examples: "Service my 2015 Corolla|Car won’t start in the morning|Brakes are squeaking|Car AC is blowing hot air|Check engine light is on",
    fees: [["Full car service", "Oil, filters, plugs and a 20-point check, parts extra", 35000], ["Brake pads and discs", "Front or rear pair, parts extra", 20000], ["Breakdown call-out", "Diagnosis at home or by the road", 12000]],
    skills: ["Engine servicing", "Computer diagnostics", "Brakes", "Suspension", "Gearbox repair", "Car AC", "Alternators and starters", "Cooling systems", "Wheel alignment", "Pre-purchase checks"],
    certs: ["Lagos State Trade Test Licence (Motor Mechanic)", "NABTEB Motor Vehicle Mechanics", "Computer Diagnostics Certificate"],
    promise: "I show you the old part and the new one before I fit it.",
  },
  nanny: {
    label: "Nanny", plural: "nannies", one: "nanny", tile: "Hire a Nanny", near: true, photos: false,
    band: (n) => `${n} ${n === 1 ? "nanny covers" : "nannies cover"} your area, each with a checked ID and two references.`,
    bandShort: (n) => `${n} ${n === 1 ? "nanny covers" : "nannies cover"} your area.`,
    fee: "Pay per day", from: "Per day, from", per: " a day", feeSort: "Lowest day rate",
    ranges: { "Under ₦8,000": [0, 7999], "₦8,000 – ₦15,000": [8000, 15000], "Over ₦15,000": [15001, Infinity] },
    unit: "families", inTrade: "looking after children", unitOnHilora: "families on Hilora",
    includes: "Care includes:", workLabel: "Type of care", pickLine: (first) => `Pick the care you need. ${first} replies with a fixed price before you pay.`,
    privacy: (first) => `You’ll see ${first}’s phone number once the booking is accepted. Keep payments on Hilora.`,
    ages: ["Babies (0 to 1)", "Toddlers (1 to 3)", "Pre-school (3 to 5)", "School age (5 to 12)"],
    verify: { id: "ID checked", references: "References checked", firstaid: "First aid certificate" },
    credsTitle: "Checks", credsSub: "A Hilora officer checks these before a nanny’s profile goes live.",
    work: ["Daytime care", "After-school care", "Live-in care", "Night care", "Weekend care"],
    examples: "Daytime care for my 9-month-old|School runs and homework help|Live-in nanny for twins|Night nanny for a newborn|Weekend care for two children",
    fees: [["Daytime care", "Up to 10 hours at your home", 12000, " a day"], ["After-school care", "School run, meal and homework", 6000, " a day"], ["Live-in care", "Six days a week, with a room at your home", 150000, " a month"]],
    skills: ["Newborn care", "Bath and bedtime", "Children’s meals", "Potty training", "Homework help", "School runs", "Twins", "Sleep training", "First aid"],
    certs: ["Identity", "References from two families", "Paediatric first aid certificate"],
    promise: "I keep to your routine and send you an update every afternoon.",
  },
  surveyor: {
    label: "Surveyor", plural: "surveyors", checked: "licence-checked",
    fee: "Site visit fee", from: "Site visit from", feeSort: "Lowest site visit fee",
    ranges: { "Under ₦30,000": [0, 29999], "₦30,000 – ₦45,000": [30000, 45000], "Over ₦45,000": [45001, Infinity] },
    work: ["Boundary & beacons", "Survey plans", "Building condition", "Quantity surveying"],
    examples: "Survey a plot in Ajah before I buy|Replace missing beacons|Check cracks in my building|Bill of quantities for a bungalow",
    fees: [["Land survey, one plot", "Field work, beacons and a signed survey plan", 350000], ["Land title check", "Charting and a search at the land registry", 80000], ["Building condition report", "Site visit and a written report with photos", 120000]],
    skills: ["Boundary surveys", "Beacon replacement", "Survey plans", "Land charting", "Topographic surveys", "GPS and total station", "Building condition reports", "Bills of quantities"],
    certs: ["SURCON Registration Licence", "Nigerian Institution of Surveyors member", "Professional Indemnity Insurance"],
    promise: "I walk the boundary with you and explain the plan before I sign it.",
  },
  doctor: {
    label: "Private doctor", plural: "private doctors", checked: "licence-checked", photos: false,
    fee: "Home visit fee", from: "Home visit from", feeSort: "Lowest home visit fee",
    ranges: { "Under ₦25,000": [0, 24999], "₦25,000 – ₦35,000": [25000, 35000], "Over ₦35,000": [35001, Infinity] },
    unit: "visits", inTrade: "in practice", unitOnHilora: "visits on Hilora",
    work: ["General check-up", "Fever & infections", "Children’s health", "Long-term conditions"],
    examples: "Home visit for a child with fever|Blood pressure check for my father|Family check-up at home|Follow-up after a hospital stay",
    fees: [["Home visit", "Examination and treatment plan, medicine extra", 30000], ["Family check-up", "Up to four people at one address", 85000], ["Follow-up visit", "Within 14 days of a home visit", 18000]],
    skills: ["Home visits", "Malaria and fever", "Children’s health", "High blood pressure", "Diabetes", "Care for older adults", "Minor wounds", "Vaccination advice"],
    certs: ["MDCN Practising Licence", "MBBS Degree", "Professional Indemnity Insurance"],
    promise: "I explain what I find in plain words and leave you with written notes.",
  },
  qhse: {
    label: "QHSE inspector", plural: "QHSE inspectors", checked: "licence-checked",
    fee: "Site visit fee", from: "Site visit from", feeSort: "Lowest site visit fee",
    ranges: { "Under ₦30,000": [0, 29999], "₦30,000 – ₦45,000": [30000, 45000], "Over ₦45,000": [45001, Infinity] },
    work: ["Site inspection", "Risk assessment", "Fire safety", "Lifting & scaffold"],
    examples: "Safety inspection for a building site|Fire risk check for a small office|Risk assessment before roofing starts|Inspect scaffold on a 3-storey site",
    fees: [["Site safety inspection", "Half-day visit and a written report", 90000], ["Fire risk assessment", "One building, with an action list", 120000], ["Method statement and risk assessment", "Prepared for one job", 65000]],
    skills: ["Site inspections", "Risk assessments", "Fire safety", "Toolbox talks", "Incident reports", "Scaffold checks", "Lifting gear", "ISO 45001"],
    certs: ["ISPON Practising Licence", "NEBOSH International General Certificate", "ISO 45001 Lead Auditor"],
    promise: "I give you a short list of what to fix first, with photos.",
  },
};

/* wording every category starts from; a category above can replace any of it */
const WORDS = {
  checked: "checked", fee: "Call-out fee", from: "Call-out from", per: "", feeSort: "Lowest call-out fee", photos: true,
  ranges: { "Under ₦5,000": [0, 4999], "₦5,000 – ₦15,000": [5000, 15000], "Over ₦15,000": [15001, Infinity] },
  unit: "jobs", inTrade: "in the trade", unitOnHilora: "jobs on Hilora", includes: "Services include:", workLabel: "Work type",
  pickLine: (first) => `Pick a service. ${first} replies with a fixed price before you pay.`,
  privacy: (first) => `You’ll see the business name and phone number once ${first} accepts your booking. Keep payments on Hilora.`,
  credsTitle: "Credentials", credsSub: "Licences are checked by a Hilora officer before they show here.",
};

export const BADGES = {
  home: { cls: "home", icon: "i-home.svg", text: "Home Visits" },
  urgent: { cls: "urgent", icon: "i-bolt.svg", text: "Urgent in 3 hrs" },
  allday: { cls: "allday", icon: "i-calendar-repeat.svg", text: "24/7 Service" },
  demand: { cls: "demand", icon: "i-hot.svg", text: "In Demand" },
  livein: { cls: "home", icon: "i-home.svg", text: "Live-in" },
  liveout: { cls: "home", icon: "i-home.svg", text: "Live-out" },
};
export const VERIFY = { licence: "Licence checked", insured: "Insured", references: "References checked" };
Object.values(TRADES).forEach((t) => {
  const own = { ...t };
  Object.assign(t, WORDS, { verify: VERIFY, tile: t.plural[0].toUpperCase() + t.plural.slice(1) }, own);
  t.band ||= (n) => `${n} ${t.checked} ${n === 1 ? `${t.one || t.plural.replace(/s$/, "")} covers` : `${t.plural} cover`} your area.`;
  t.bandShort ||= t.band;
});

/* ---------- the people ----------
 * [trade, id, name, business, area, [km east, km north], radius km, call-out ₦,
 *  rating, reviews, jobs, years, badges, verify, available (today|week|later),
 *  replies (hours), work types (indexes into the trade's list), rank (best match),
 *  photo, role, services, languages]
 */
const A = (n) => `/assets/hero-v2/avatar-${n}.jpg`;
/* a few nannies carry four more: available text, areas covered, children's ages */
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

  ["nanny", "blessing", "Blessing Etim", "", "Surulere", [-0.9, 0], 12, 12000, 4.9, 21, 14, 8, ["livein", "demand"], ["id", "references", "firstaid"], "later", 4, [0, 1, 2], 98, "", "Nanny for babies and toddlers", "Newborn care, children’s meals, bath and bedtime", "English, Ibibio", "From Mon 30 Nov", "Surulere, Yaba, Ikeja", [0, 1]],
  ["nanny", "rukayat", "Rukayat Bello", "", "Yaba", [0.6, 0.6], 10, 9000, 4.8, 17, 11, 5, ["liveout"], ["id", "references"], "week", 2, [1, 0], 95, "", "Nanny for school-age children", "School runs, homework help and children’s meals", "English, Yoruba", "", "", [2, 3]],
  ["nanny", "grace", "Grace Udoh", "", "Ikeja", [1, -4.2], 16, 15000, 4.7, 26, 19, 12, ["livein"], ["id", "references", "firstaid"], "week", 3, [2, 3, 4, 0], 93, "", "Nanny for twins and newborns", "Newborn care, twins, night care and weekend care", "English, Efik", "", "", [0, 1]],
];

/* ---------- helpers ---------- */
const AREA_AT = Object.fromEntries(AREAS.map(([n, lat, lng]) => [n, [lat, lng]]));
const KM_LAT = 110.6;
const KM_LNG = 110.3; // at Lagos' latitude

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
  const ab = name.replace(/^Dr /, "").split(" ").map((w) => w[0]).join("").slice(0, 2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="${bg}"/><text x="60" y="60" dy=".35em" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="700" fill="${fg}">${ab}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/* photos of past work: 14 for Chinedu (as designed), none for about one in
 * eight, otherwise 4 to 12 from the category's set */
function workPhotos(trade, id) {
  if (!TRADES[trade].photos) return [];
  const pool = WORK[trade] || [];
  if (OWN_WORK[id]) return [...OWN_WORK[id], ...pool].slice(0, 14);
  const h = hash(`photos-${id}`);
  if (h % 8 === 0) return [];
  const start = h % pool.length;
  return [...pool.slice(start), ...pool.slice(0, start)].slice(0, Math.min(pool.length, 4 + ((h >>> 5) % 9)));
}

const round = (n) => (n >= 100000 ? Math.round(n / 5000) * 5000 : n >= 10000 ? Math.round(n / 1000) * 1000 : Math.round(n / 500) * 500);

const EVERYONE = Object.keys(TRADES).flatMap((t) => {
  const own = ROWS.filter((r) => r[0] === t);
  return [...own, ...fillUp(t, own)];
});

export const CONTRACTORS = EVERYONE.map((r) => {
  const [trade, id, name, business, area, [east, north], radius, fee, rating, reviews, jobs, years, badges, verify, available, replies, work, rank, face, role, services, languages, from, areas, ages] = r;
  const photo = face || OWN_FACES[id];
  const base = AREA_AT[area];
  const at = [base[0] + north / KM_LAT, base[1] + east / KM_LNG];
  const t = TRADES[trade];
  const typical = { electrician: 10000, plumber: 7000, ac: 9000, painter: 6000, carpenter: 6000, generator: 7000, tiler: 5000, nanny: 12000 }[trade] || (FILL[trade].fee[0] + FILL[trade].fee[1]) / 2;
  /* a nanny's or doctor's first price is their day or visit rate */
  const factor = trade === "nanny" ? fee / 12000 : trade === "doctor" ? fee / 30000 : Math.min(1.4, Math.max(0.8, 0.6 + (0.4 * fee) / typical));
  return {
    id, trade, name, first: name.replace(/^Dr /, "").split(" ")[0], call: name.startsWith("Dr ") ? `Dr ${name.split(" ").pop()}` : name.split(" ")[0], business, area, at, radius, fee, rating, reviews, jobs, years,
    badges, verify, available, urgent: badges.includes("urgent"), work: work.map((i) => t.work[i]), rank,
    photo: photo || initials(name), hasPhoto: !!photo, role, services, languages,
    replies: replies === 1 ? "about 1 hour" : `about ${replies} hours`, replyHours: replies,
    from: from || "", areas: areas || "", ages: t.ages ? (ages || [hash(id) % 3, (hash(id) % 3) + 1]).map((i) => t.ages[i]) : [],
    covers: radius >= 25 ? "covers Lagos & Ogun" : radius >= 18 ? "covers most of Lagos" : `covers ${area} and nearby`,
    fees: t.fees.map(([title, desc, price, per = ""]) => ({ title, desc, per, price: /call-out/i.test(title) ? fee : round(price * factor) })),
    work_photos: workPhotos(trade, id),
  };
});

export const byId = (id) => CONTRACTORS.find((c) => c.id === id);
export const plural = (trade, n = 2) => (n === 1 ? TRADES[trade].one || TRADES[trade].plural.replace(/s$/, "") : TRADES[trade].plural);

/* ---------- profile details (about, skills, certificates, reviews) ---------- */
const OVERRIDES = {
  blessing: { about: "I’ve cared for babies and toddlers in Lagos homes since 2018. I cook their meals, keep to your routine and send you an update every afternoon." },
  chinedu: {
    about: "COREN-registered electrical technician handling full house wiring, distribution boards, solar-inverter integration and fault finding. I test and certify every installation before handover.",
    fees: [{ title: "Full house wiring", desc: "Conduit, wiring, sockets, lighting and DB for a new build", price: 650000 }, { title: "Solar & inverter install", desc: "Panel mounting, inverter, battery bank and changeover", price: 180000 }, { title: "Fault finding call-out", desc: "Diagnosis and minor repairs, materials extra", price: 8000 }],
    skills: ["House wiring", "DB installation", "Solar PV", "Inverters", "Earthing", "Fault finding", "Load calculation", "Testing and certification", "Generator changeover", "CCTV cabling"],
    certs: ["COREN Registered Engineering Technician", "NEMSA Electrical Installer Licence", "Solar PV Installation Certificate", "Site Safety Level 1"],
  },
};

const REVIEWERS = ["Grace", "Ibrahim", "Tola", "Chiamaka", "Femi", "Aisha", "Kayode", "Blessing", "Seun", "Halima", "Obiora", "Yetunde", "Ruth", "Maryam", "Dayo", "Nkechi", "Tobi", "Fatima", "Chidi", "Bisi", "Esther", "Hauwa", "Kola", "Ada", "Efe", "Joy", "Sani", "Tayo", "Uche", "Zainab", "Peter", "Ngozi", "Lola", "Samuel", "Amina", "Ike"];

/* endings for reviews of any category, by stars */
const SAYS = {
  5: ["On time, polite and very neat.", "Fair price and no surprises at the end.", "I’ve already booked {first} again.", "Explained every step in plain words.", "Kept me updated the whole time.", "Exactly what we agreed in the quote.", "My neighbours have asked for the contact.", "Quick reply, quick visit, good work.", "Left the place cleaner than before.", "Very patient with my many questions.", "You can tell {first} has done this for years.", "Came back two days later just to check on it.", "Would recommend to anyone in Lagos.", "Honest advice, even when it meant a smaller bill."],
  4: ["Good work, though the start was an hour late.", "Happy with it. A bit pricey, but worth it.", "Took a little longer than planned.", "Good result. I had to call once for an update.", "Solid work and a fair price.", "One small thing to fix after, sorted the same week.", "Would book again, just agree the time clearly.", "Professional, but the traffic delayed the visit."],
  3: ["The work is fine, but it took two extra visits.", "Okay in the end. Communication could be better.", "Did the job, but arrived much later than agreed."],
};
const REPLIES = ["Thank you for the honest review. I now call the evening before every visit.", "Sorry about the delay. I’ve changed how I plan my day because of this.", "Thank you. I’ve taken the point and will keep you updated better next time."];
/* openings, one set per category */
const JOB_LINES = {
  electrician: ["Replaced the breaker that kept tripping.", "Fitted new sockets in every room.", "Sorted our changeover switch.", "Installed a 5kVA inverter for us.", "Traced a fault in the kitchen wiring.", "Put up security lights around the compound.", "Moved the meter and tidied the cables.", "Rewired the boys’ quarters."],
  plumber: ["Fixed the leak under our kitchen sink.", "Fitted a new WC and basin.", "Got our water pump working again.", "Unblocked the bathroom drain.", "Replaced the overhead tank.", "Installed a water heater upstairs.", "Changed old pipes to PPR.", "Stopped a leak in the ceiling."],
  ac: ["Serviced all four of our AC units.", "Topped up the gas in the bedroom AC.", "Moved an AC from one room to another.", "Fixed an AC that was dripping indoors.", "Installed two split units.", "Replaced a faulty fan motor.", "Repaired our chest freezer too.", "Cleaned the outdoor units properly."],
  painter: ["Repainted our three-bedroom flat.", "Painted the fence and the gate.", "Did a feature wall in the living room.", "Screeded the hallway walls.", "Painted the children’s room.", "Fixed damp patches and repainted.", "Did the POP ceiling in two rooms.", "Put up wallpaper in the bedroom."],
  carpenter: ["Built two wardrobes for us.", "Fitted new kitchen cabinets.", "Fixed a front door that wouldn’t lock.", "Made a TV unit to our drawing.", "Repaired our dining chairs.", "Replaced the ceiling boards.", "Made shelves for the store room.", "Built a bed with storage."],
  generator: ["Serviced our 10kVA generator.", "Fixed a generator that wouldn’t start.", "Changed the AVR and plugs.", "Installed an automatic changeover.", "Stopped the oil leak.", "Built a canopy to cut the noise.", "Repaired the exhaust.", "Came out at night when the power failed."],
  tiler: ["Tiled our living room floor.", "Redid the bathroom walls.", "Replaced broken tiles on the stairs.", "Laid interlocking in the compound.", "Did a splashback in the kitchen.", "Levelled and tiled the balcony.", "Regrouted the shower.", "Laid marble in the entrance."],
  mechanic: ["Serviced my Corolla at home.", "Changed the front brake pads.", "Fixed the car AC before a long trip.", "Found out why the engine light was on.", "Got the car started after two garages failed.", "Replaced the alternator.", "Sorted the noise from the suspension.", "Checked a used car before I bought it."],
  nanny: ["Looks after our two-year-old during the week.", "Does the school run and homework with our son.", "Helped us through the first three months.", "Covered for our regular nanny.", "Our daughters ask for her every day.", "Stayed over while we travelled.", "Cooks fresh meals the children eat.", "Settled our baby into a good routine."],
  surveyor: ["Surveyed our plot in Ajah.", "Replaced two missing beacons.", "Checked the land title before we paid.", "Wrote a report on cracks in our building.", "Prepared a bill of quantities for our house.", "Marked out the boundary with our neighbour.", "Prepared the plan for our approval.", "Measured the site for our architect."],
  doctor: ["Came to see my mother at home.", "Treated our son’s fever the same evening.", "Did a check-up for the whole family.", "Reviewed my father’s blood pressure medicine.", "Followed up after my hospital stay.", "Wrote a clear referral letter.", "Looked after a deep cut without a trip to A&E.", "Answered every question about the test results."],
  qhse: ["Inspected our building site in Lekki.", "Did a fire risk check for our office.", "Checked the scaffold before work started.", "Prepared the risk assessment for our roof job.", "Gave our team a safety talk.", "Checked the lifting gear on site.", "Reviewed our first aid and fire points.", "Wrote a report our client accepted."],
};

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
  mechanic: [
    [5, "{first} found the fault in ten minutes after another garage wanted to change the whole gearbox."],
    [4, "Good service and a clear list of what was changed. Waited a day for one part.", "Thank you. I now order parts before the car comes in."],
    [5, "Came to my office car park and changed the battery while I was in a meeting."],
    [5, "Showed me the worn brake pads next to the new ones. No guessing about what I paid for."],
    [4, "Car runs smoothly now. Would have liked a call when it was ready."],
    [5, "Checked a used Highlander for me and talked me out of buying it. Best money I’ve spent."],
  ],
  nanny: [
    [5, "Our daughter settled within a week. {first} keeps to her nap times and always tells us what she ate and how she slept."],
    [4, "Very good with our twins and always on time. We’d have liked the daily update a little earlier.", "Thank you. I now send the update by 4pm every day."],
    [5, "Calm, kind and reliable. Our son runs to the door when {first} arrives."],
    [5, "Helped our toddler with potty training and never lost patience."],
    [4, "Great with homework and meals. Traffic made her late twice, but she always called."],
    [5, "We travelled for four days and came home to happy children and a tidy kitchen."],
  ],
  surveyor: [
    [5, "{first} found that the plot overlapped the neighbour’s by two metres before we paid. Saved us years of trouble."],
    [4, "Clear plan and good explanation. The registry search took a week longer than planned.", "Thank you. The registry sets the pace, so I now give a wider date range."],
    [5, "Walked the whole boundary with us and marked every beacon."],
    [5, "The report on our building was easy to follow, with photos of every crack."],
    [4, "Thorough work. The first draft had our street name wrong, fixed the same day."],
  ],
  doctor: [
    [5, "{first} came within two hours when our baby had a fever, and called the next morning to check."],
    [4, "Kind and careful with my mother. Arrived a bit later than planned.", "Thank you. I’m glad your mother is better. I now leave more time between visits."],
    [5, "Explained my results in plain words and wrote everything down."],
    [5, "Changed my father’s medicine and his blood pressure has been steady since."],
    [5, "Very good with children. Our daughter didn’t cry once."],
  ],
  qhse: [
    [5, "The report listed what to fix first, with photos. Our contractor fixed it all in a week."],
    [4, "Very thorough. The visit took the whole day instead of half.", "Thank you. Your site was bigger than the plan showed, so I now ask for a site walk first."],
    [5, "{first} spotted two blocked fire exits that everyone had stopped noticing."],
    [5, "Gave our workers a safety talk they actually listened to."],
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
  const certs = o.certs || (c.trade === "nanny" ? t.certs.slice(0, c.verify.length) : t.certs.filter((x) => licence || !/Licen/.test(x)).slice(0, 1 + c.verify.length));
  const about = o.about || `${c.role} based in ${c.area}, Lagos, with ${c.years} years ${t.inTrade}. ${c.services}. ${t.promise}`;

  const bars = starBars(c);
  return { about, skills, certs, bars, reviews: reviewsFor(c, bars), fees: o.fees || c.fees };
}

/* how many 5, 4, 3, 2 and 1 star reviews: they add up to the review count and
 * give the average shown (lower averages have a few 3 star reviews) */
function starBars(c) {
  const n = c.reviews;
  const total = Math.round(c.rating * n);
  const threes = c.rating < 4.6 ? Math.min(Math.floor(n * 0.08), Math.floor((5 * n - total) / 2)) : 0;
  const five = Math.max(0, Math.min(n - threes, total - 4 * n + threes));
  return [five, n - threes - five, threes, 0, 0];
}

/* one review per booking, newest first, with the star mix from starBars. The
 * written ones lead; the rest join a line about the job to a line about the
 * person, never the same pair twice for one contractor. */
function reviewsFor(c, bars) {
  const rnd = seeded(`reviews-${c.id}`);
  const h = hash(c.id);
  const left = { 5: bars[0], 4: bars[1], 3: bars[2] };
  const written = REVIEW_TEXT[c.trade] || [];
  const order = c.id === "chinedu" || c.id === "blessing" ? written : written.map((_, i) => written[(i + h) % written.length]);
  const out = [];
  for (const [stars, text, reply] of order) {
    if (!left[stars]) continue;
    left[stars] -= 1;
    out.push({ stars, text, reply });
  }
  const lines = JOB_LINES[c.trade];
  const used = new Set();
  while (left[5] + left[4] + left[3] > 0) {
    const choices = [5, 5, 5, 4, 4, 3].filter((s) => left[s]);
    const stars = choices[Math.floor(rnd() * choices.length)];
    left[stars] -= 1;
    const says = SAYS[stars];
    let a, b, tries = 0;
    do {
      a = Math.floor(rnd() * lines.length);
      b = Math.floor(rnd() * says.length);
    } while (used.has(`${stars}${a}-${b}`) && ++tries < 60);
    used.add(`${stars}${a}-${b}`);
    out.push({ stars, text: rnd() < 0.18 && !used.has(says[b]) ? (used.add(says[b]), says[b]) : `${lines[a]} ${says[b]}`, reply: stars === 3 ? REPLIES[Math.floor(rnd() * REPLIES.length)] : "" });
  }
  let when = Date.UTC(2026, 10, 14 - (h % 6)); // the newest is a few days before the sample job
  const gap = Math.max(3, Math.min(24, (c.years * 300) / c.reviews));
  const drawn = c.id === "chinedu" || c.id === "blessing"; // first two reviews and dates from the designs
  const list = out.map((r, k) => {
    if (drawn && k === 2) when = Date.UTC(2026, 9, 19);
    const d = new Date(when);
    when -= (1 + Math.round(rnd() * gap * 1.6)) * 86400000;
    return {
      who: `${REVIEWERS[Math.floor(rnd() * REVIEWERS.length)]} ${"ABCDEFGIKLMNOSTUWY"[Math.floor(rnd() * 18)]}.`,
      stars: r.stars, text: r.text.replace("{first}", c.call),
      reply: r.reply ? { who: `Reply from ${c.call}`, text: r.reply } : null,
      date: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
    };
  });
  if (drawn) {
    ["12 Nov 2026", "28 Oct 2026"].forEach((d, k) => (list[k].date = d));
    list[0].who = "Grace E.";
    list[1].who = "Ibrahim K.";
  }
  return list;
}
