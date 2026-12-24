/**
 * PROTOTYPE DATA — the two sample jobs with quotes in, and the contractors who
 * quoted. One source for the quotes page, the checkout and My jobs so names,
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
    title: "Full rewire of a 3-bedroom flat", short: "Full rewire, 3-bedroom flat", trade: "electricians", address: "14 Akinola St, Yaba",
    quotes: [["chinedu", 0], ["emmanuel", 5], ["tunde", 11]],
    text: "We’re planning a complete rewire of the flat, including a new distribution board and about 30 socket and light points. The fittings are already bought, so we’re ready to start.",
    need: "Needed as soon as possible", by: "Within 2 days from Tue, 17 Nov",
    photos: ["electrician-1635335874", "electrician-1601462904", "electrician-1576446470", "electrician-1544724569"],
  },
  sink: {
    title: "Fix leaking kitchen sink", short: "Fix leaking kitchen sink", trade: "plumbers", address: "14 Akinola St, Yaba",
    quotes: [["abubakar", 0], ["zainab", 0], ["uche", null]],
    text: "Water drips under the kitchen sink whenever the tap runs. It has started to soak the cabinet floor.",
    need: "Needed this week", by: "Choose a quote by Fri 20 Nov",
    photos: ["plumber-1676210134A", "plumber-1542013936"],
  },
};

export const naira = (n) => `₦${n.toLocaleString("en-NG")}`;
