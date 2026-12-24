/**
 * PROTOTYPE DATA — the sample quote requests and the contractors who quoted.
 * requests.js reads them, together with the requests sent in this tab. One source for the quotes page, the checkout and My jobs so names,
 * prices and dates always agree. Replace with API data.
 */
import { byId } from "./contractors.js";

export const SERVICE_FEE = 1500;

export const QUOTES = {
  chinedu: {
    name: "Chinedu Okafor",
    business: "Bright Spark Electrical", // shown only once they accept a booking
    area: "Yaba",
    jobs: 52,
    rating: 4.9,
    reviews: 38,
    photo: "/assets/market/contractor-1.webp",
    price: 185000,
    start: "Thu 19 Nov",
    startTime: "Thu 19 Nov, 8am",
    startRank: 2, // lower = sooner (for "Earliest start")
    takes: "3 days",
    note: "We can start Thursday at 8am. The price includes the new 12-way board.",
  },
  emmanuel: {
    name: "Emmanuel Irinen",
    business: "PowerLine Installations",
    area: "Ebute Metta",
    jobs: 41,
    rating: 4.8,
    reviews: 27,
    photo: "/assets/market/contractor-2.webp",
    price: 240000,
    start: "Today",
    startTime: "Today, 2pm",
    startRank: 0,
    takes: "3 days",
    note: "I can come today after 2pm if you confirm before noon.",
  },
  tunde: {
    name: "Tunde Bakare",
    business: "Bakare Electrical Works",
    area: "Surulere",
    jobs: 96,
    rating: 4.7,
    reviews: 52,
    photo: "/assets/market/contractor-3.webp",
    price: 350000,
    start: "Tomorrow",
    startTime: "Tomorrow, 9am",
    startRank: 1,
    takes: "2 days",
    note: "Price includes testing, certification and a full report for your landlord.",
  },
};

/* the plumbers for "Fix leaking kitchen sink" come from the directory */
const plumber = (id, quote) => {
  const { name, business, area, jobs, rating, reviews, photo } = byId(id);
  QUOTES[id] = { job: "sink", name, business, area, jobs, rating, reviews, photo, ...quote };
};
plumber("abubakar", { price: 18000, start: "Tomorrow", startTime: "Sat 21 Nov, 10am", startRank: 0, takes: "1 hour", note: "The price includes a new trap and seals. I can come tomorrow at 10am." });
plumber("zainab", { price: 22000, start: "Mon 23 Nov", startTime: "Mon 23 Nov, 9am", startRank: 1, takes: "2 hours", note: "Includes a new waste pipe. The old one looks worn in your photo." });
plumber("uche", {}); // hasn’t replied yet

/* arrive: seconds until each quote comes in (null = still waiting) */
export const JOBS = {
  rewire: {
    title: "Full rewire of a 3-bedroom flat", short: "Full rewire, 3-bedroom flat", trade: "electricians", tradeId: "electrician", address: "14 Akinola St, Yaba", area: "Yaba", sent: "Mon 16 Nov",
    quotes: [["chinedu", 0], ["emmanuel", 5], ["tunde", 11]],
    text: "We’re planning a complete rewire of the flat, including a new distribution board and about 30 socket and light points. The fittings are already bought, so we’re ready to start.",
    need: "Needed as soon as possible", by: "Within 2 days from Tue, 17 Nov",
    photos: ["electrician-1635335874", "electrician-1601462904", "electrician-1576446470", "electrician-1544724569"],
  },
  sink: {
    title: "Fix leaking kitchen sink", short: "Fix leaking kitchen sink", trade: "plumbers", tradeId: "plumber", address: "14 Akinola St, Yaba", area: "Yaba", sent: "Mon 16 Nov",
    quotes: [["abubakar", 0], ["zainab", 0], ["uche", null]],
    text: "Water drips under the kitchen sink whenever the tap runs. It has started to soak the cabinet floor.",
    need: "Needed this week", by: "Choose a quote by Fri 20 Nov",
    photos: ["plumber-1676210134A", "plumber-1542013936"],
  },
  /* offers: what each one will quote, for jobs whose people also quote elsewhere */
  repaint: {
    title: "Repaint living room and hallway", short: "Repaint living room and hallway", trade: "painters", tradeId: "painter", address: "22 Admiralty Way, Lekki", area: "Lekki", sent: "today, 9:20am",
    quotes: [["ibrahim", 8], ["adaeze", 15], ["sola", 22]],
    text: "Two coats of emulsion on the living room and hallway walls, about 60 square metres. There’s a damp patch by the window that needs scraping first. I’ll buy the paint.",
    need: "Needed this month", by: "Choose a quote by Mon 30 Nov",
    photos: ["painter-1581467695", "painter-1652829069"],
    offers: {
      ibrahim: { price: 95000, start: "Mon 23 Nov", startTime: "Mon 23 Nov, 9am", startRank: 1, takes: "2 days", note: "The price covers scraping the damp patch, one primer coat and two finishing coats." },
      adaeze: { price: 120000, start: "Tue 24 Nov", startTime: "Tue 24 Nov, 8am", startRank: 2, takes: "2 days", note: "I treat the damp before painting so it doesn’t come back. Floors and furniture will be covered." },
      sola: { price: 78000, start: "Tomorrow", startTime: "Sat 21 Nov, 10am", startRank: 0, takes: "3 days", note: "I can start tomorrow. I work alone, so it takes one more day." },
    },
  },
  cctv: {
    title: "Install CCTV, 4 cameras", short: "Install CCTV, 4 cameras", trade: "electricians", tradeId: "electrician", address: "14 Akinola St, Yaba", area: "Yaba", sent: "Sat 24 Oct", status: "expired",
    quotes: [["chinedu", null], ["kunle", null], ["musa", null]], offers: {},
    text: "Four outdoor cameras covering the gate, the driveway and both sides of the house, with a recorder in the study. The cables can run along the fence.",
    need: "Needed before the end of October", by: "Expired Sat 31 Oct",
    photos: ["electrician-1621905251"],
  },
};

export const naira = (n) => `₦${n.toLocaleString("en-NG")}`;
