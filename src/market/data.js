/**
 * PROTOTYPE DATA — the contractors and their quotes for the sample job
 * ("Full rewire of a 3-bedroom flat"). One source for the quotes page and the
 * checkout so names, prices and dates always agree. Replace with API data.
 */
export const SERVICE_FEE = 1500;

export const QUOTES = {
  chinedu: {
    name: "Chinedu Okafor",
    business: "Bright Spark Electrical", // shown only after a booking is confirmed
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

export const naira = (n) => `₦${n.toLocaleString("en-NG")}`;
