/**
 * Sample conversations for the Requests page (Figma 6760:62714).
 *
 *   NEW      waiting for a quote        QUOTED  waiting for the customer
 *   CLOSED   requests that ended        SUPPORT the chat with Hilora support
 *   BOOKED   what was said before and after a booking; the booking itself (state,
 *            price, dates, updates) comes from bookings-data.js
 *   jobTalk  the same for the 46 completed jobs, made from the booking
 *
 * The first names in each tab are the design's own; the rest is sample data in
 * the same style. due = hours left to reply. "Today" is Fri 20 Nov 2026.
 *
 * A message is { text, photos, time, mine }. A line on its own is { day }.
 */
import { WORK, REWIRE } from "../market/photos.js";

const photo = (n) => ({ src: `/assets/business/f2/photo-${n}.jpg`, alt: `Burnt wall socket, photo ${n}` });
const E = WORK.electrician;

export const NEW = [
  { id: "tobi", initials: "TA", first: "Tobi", area: "Surulere", title: "Socket sparking in kitchen", due: 2, soon: true, side: "2h left", dueText: "Reply within 2 hours", day: "Today", time: "9:42am",
    text: "Whenever I plug in the kettle, one of the sockets sparks and I notice a burning smell. I’ve turned off the circuit until a professional can fix it.", photos: [photo(1), photo(2), photo(3)] },
  { id: "amina", initials: "AY", first: "Amina", area: "Yaba", title: "Rewire a 2-bedroom flat", due: 21, soon: true, side: "21h left", dueText: "Reply within 21 hours", day: "Yesterday", time: "7:05am",
    text: "The wiring is old and the lights flicker in both bedrooms. I’d like the whole flat rewired before we move back in.", photos: REWIRE.before },
  { id: "ngozi", initials: "NE", first: "Ngozi", area: "Ebute-Metta", title: "Install 6 outdoor lights", due: 72, side: "3 days left", dueText: "Reply within 3 days", day: "Yesterday", time: "6:30pm",
    text: "I’d like 6 wall lights around the compound and by the gate, on one switch inside the house. I’ve already bought the lights." },
];

const q = (price, start, takes, note, time) => ({ price, start, takes, note, time });
export const QUOTED = [
  { id: "halima", initials: "HL", first: "Halima", area: "Surulere", title: "Replace a distribution board", side: "Wed", day: "Wed 18 Nov", time: "8:15am", text: "The board trips at night and one of the breakers is hot to touch. The house is a 4-bedroom duplex.", photos: [E[2], E[3]], quote: q(120000, "Sun 22 Nov", "1 day", "I’ll bring a new 12-way board and test every circuit.", "9:40am") },
  { id: "chidi", initials: "CY", first: "Chidi", area: "Yaba", title: "Fit 4 ceiling fans", side: "Tue", day: "Tue 17 Nov", time: "1:12pm", text: "Four new ceiling fans, already bought. Three rooms have a ceiling point, one doesn’t.", quote: q(60000, "Sat 21 Nov", "1 day", "Price includes the new ceiling point.", "2:05pm") },
  { id: "bisi", initials: "BL", first: "Bisi", area: "Lagos Island", title: "Fault finding in a shop", side: "Mon", day: "Mon 16 Nov", time: "10:24am", text: "The breaker in my shop trips whenever the freezer and the AC are both on.", quote: q(15000, "Sat 21 Nov", "Half a day", "Most likely an overloaded circuit. I can split it on the day.", "11:10am") },
  { id: "aisha", initials: "AB", first: "Aisha", area: "Surulere", title: "Install inverter and changeover", side: "Mon", day: "Mon 16 Nov", time: "7:48am", text: "I’ve bought a 5kVA inverter and batteries. I need it connected with a changeover so it powers the whole flat.", quote: q(95000, "Sun 22 Nov", "1 day", "", "8:30am") },
  { id: "tunde", initials: "TO", first: "Tunde", area: "Yaba", title: "Replace 12 ceiling lights with LED", side: "Sun", day: "Sun 15 Nov", time: "4:20pm", text: "Please swap the old fittings in the living room and corridor for LED panels.", quote: q(38000, "Sat 21 Nov", "Half a day", "Labour only. I can buy the panels for you if you prefer.", "5:02pm") },
  { id: "ifeoma", initials: "IO", first: "Ifeoma", area: "Lagos Island", title: "Earthing check before inspection", side: "Sun", day: "Sun 15 Nov", time: "11:36am", text: "Our building is being inspected soon and we need the earthing tested, with a report.", quote: q(30000, "Sat 21 Nov", "Half a day", "You’ll get a written test report the same day.", "12:15pm") },
];

/* why: what the grey bar at the bottom says */
export const CLOSED = [
  { id: "wale", initials: "WY", first: "Wale", area: "Yaba", title: "Move 3 sockets", side: "Not chosen", day: "Mon 16 Nov", time: "8:20am", text: "Three sockets in the living room need to move about a metre to the left. The walls are already open.", quote: q(24000, "Wed 25 Nov", "1 day", "Price includes new back boxes and cable.", "9:10am"), why: "Wale booked someone else on Thu 19 Nov." },
  { id: "grace", initials: "GS", first: "Grace", area: "Surulere", title: "Install 4 cameras", side: "Expired", day: "Wed 11 Nov", time: "3:18pm", text: "Four outdoor cameras around the house, with the recorder in the sitting room.", quote: q(85000, "Mon 16 Nov", "1 day", "", "4:45pm"), why: "Grace didn’t reply, so your quote expired on Wed 18 Nov." },
  { id: "dele", initials: "DL", first: "Dele", area: "Lagos Island", title: "Service a generator", side: "Declined", day: "Tue 10 Nov", time: "9:02am", text: "My 7.5kVA generator is due a service. It has been slow to start this week.", why: "You declined this request on Tue 10 Nov." },
  { id: "femi", initials: "FB", first: "Femi", area: "Surulere", title: "Replace a fan regulator", side: "Not chosen", day: "Mon 9 Nov", time: "5:40pm", text: "The fan only runs at full speed. I think the regulator is gone.", quote: q(9000, "Wed 11 Nov", "1 hour", "", "6:15pm"), why: "Femi booked someone else on Tue 10 Nov." },
  { id: "zainab", initials: "ZY", first: "Zainab", area: "Lagos Island", title: "Generator changeover switch", side: "Expired", day: "Thu 5 Nov", time: "12:30pm", text: "I need a changeover switch installed for a 7.5kVA generator.", why: "This request expired on Sun 8 Nov, before you sent a quote." },
];

export const BOOKED = {
  kemi: { day: "Yesterday", time: "2:15pm", text: "Half the sockets in our office have stopped working. We need someone to find the fault.", quote: q(10000, "Tue 24 Nov", "1 day", "I’ll test every circuit and tell you what needs fixing before I start.", "3:30pm"), bookedAt: "11:20am" },
  funke: { accepted: "Tue 17 Nov", talk: [
    { mine: true, text: "Hi Funke, thanks for booking. We’ll start on Thursday at 8am. Let us know if anything changes.", time: "Tue, 11:02am" },
    { text: "Great, thank you. See you on Thursday.", time: "Tue, 11:15am" },
  ] },
  segun: { day: "Mon 16 Nov", time: "1:50pm", text: "Our old board has no space left and we’re adding two ACs. Can you put in a bigger one?", quote: q(48000, "Mon 23 Nov", "1 day", "Price includes a 16-way board.", "2:35pm"), bookedDay: "Wed 18 Nov", bookedAt: "9:12am", unread: true, talk: [
    { day: "Today" },
    { text: "Good morning. Will the power be off all day on Monday? I’d like to tell the tenants.", time: "10:20am" },
  ] },
};

export const SUPPORT = [
  { day: "Tue 17 Nov" },
  { mine: true, text: "Hi, can I change the bank account I get paid into?", time: "9:12am" },
  { text: "Yes. Open Payouts and choose “Change account”. Your next payout goes to the new account.", time: "9:20am" },
  { mine: true, text: "Found it, thank you.", time: "9:24am" },
];

const ASKED = {
  "Ceiling fan installation": "I’ve bought a ceiling fan for the parlour. The hook is already there.",
  "Kitchen socket replacement": "Two sockets in the kitchen spark when I plug in the kettle. Please replace them.",
  "Install ceiling fans in 3 rooms": "I have three new ceiling fans that need fitting, one in each bedroom.",
  "Replace 12 ceiling lights with LED": "I’d like the old ceiling lights changed to LED panels.",
  "Fix tripping breaker": "One of the breakers keeps tripping, mostly in the evening.",
  "Install inverter and changeover": "I’ve bought an inverter and batteries and need them connected with a changeover.",
  "Earthing check and report": "We need the earthing tested, with a written report for the landlord.",
  "Move sockets for kitchen remodel": "We’re fitting a new kitchen and some sockets need to move.",
  "Install security lights and sensor": "I’d like security lights with a motion sensor at the front of the house.",
  "Rewire a shop": "The wiring in my shop is old and needs to be done again before we open.",
  "Install 4 wall sockets": "Four double sockets in a new home office, please.",
  "Fault finding, no power in 2 rooms": "Two bedrooms have no power. The rest of the house is fine.",
  "Generator changeover switch": "I need a changeover switch for my generator.",
  "Install outdoor socket": "One weatherproof socket by the car park, for a pressure washer.",
  "Doorbell and intercom wiring": "Please wire a doorbell and intercom from the gate to the flat upstairs.",
};
export const jobTalk = (b) => ({ text: ASKED[b.title] || b.title, time: "9:15am", quote: q(b.amount, b.when, "1 day", "", "10:05am") });
