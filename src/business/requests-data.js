/**
 * Sample quote requests for J13-06. The three "New" requests are the ones in
 * the Figma frame (Tobi's text and photos are the design's own). Everything
 * else (the Quoted and Expired tabs, Funke's and Ngozi's details) has no frame,
 * so it is sample data in the same style, as the user asked on 2026-12-08.
 *
 * due: hours left to reply (New) — used by "Sort: Reply time".
 * at:  how recent it is, bigger = newer — used by "Sort: Newest".
 */
const PHOTOS = ["/assets/business/f2/photo-1.jpg", "/assets/business/f2/photo-2.jpg", "/assets/business/f2/photo-3.jpg"];

export const NEW = [
  {
    id: "funke", initials: "FO", name: "Funke", area: "Yaba", when: "Yesterday", at: 90, due: 21, dueText: "Reply within 21h", soon: true,
    books: "she books", title: "Full rewire of a 3-bedroom flat",
    text: "We’ve just moved into a 3-bedroom flat off Herbert Macaulay Way. The wiring is old, two sockets don’t work and the lights flicker when the AC comes on. We’d like the whole flat rewired with a new distribution board before we paint.",
  },
  {
    id: "tobi", initials: "TA", name: "Tobi", area: "Surulere", when: "9:42am", at: 100, due: 2, dueText: "Reply within 2h", soon: true,
    books: "they book", title: "Socket sparking in kitchen",
    text: "Whenever I plug in the kettle, one of the sockets emits sparks and I notice a burning smell. To ensure safety, I have turned off the circuit at the breaker box for the time being until a professional can inspect and fix the issue.",
    urgent: "Urgent · reply within 2 hours", photos: PHOTOS, photoAlt: "Burnt wall socket",
  },
  {
    id: "ngozi", initials: "NE", name: "Ngozi", area: "Ebute-Metta", when: "Thu", at: 70, due: 72, dueText: "Reply within 3 days", read: true,
    books: "they book", title: "Install 6 outdoor lights",
    text: "I’d like 6 wall lights around the compound and by the gate, on one switch inside the house. I’ve already bought the lights. The walls are block and already painted, so please keep the cabling neat.",
  },
];

/* status: "viewed" (customer opened it) or "sent" */
export const QUOTED = [
  { id: "kemi", initials: "KB", name: "Kemi", area: "Surulere", when: "Mon", at: 60, title: "Replace faulty distribution board", text: "The board trips at night and one of the breakers is hot to touch. The house is a 4-bedroom duplex.", price: 120000, start: "Thu 10 Dec", takes: "1 day", note: "I’ll bring a new 12-way board and test every circuit.", status: "viewed", sent: "Mon 7 Dec", left: "5 days" },
  { id: "emeka", initials: "EN", name: "Emeka", area: "Yaba", when: "Mon", at: 58, title: "Install ceiling fans in 3 rooms", text: "Three new ceiling fans, already bought. Two rooms have a ceiling point, one doesn’t.", price: 45000, start: "Wed 9 Dec", takes: "1 day", note: "", status: "sent", sent: "Mon 7 Dec", left: "5 days" },
  { id: "bisi", initials: "BA", name: "Bisi", area: "Lagos Island", when: "Sun", at: 50, title: "Fix tripping breaker in shop", text: "The breaker in my shop on Broad Street trips whenever the freezer and AC are both on.", price: 25000, start: "Tue 8 Dec", takes: "Half a day", note: "Most likely an overloaded circuit. I can split it on the day.", status: "viewed", sent: "Sun 6 Dec", left: "4 days" },
  { id: "chidi", initials: "CE", name: "Chidi", area: "Ebute-Metta", when: "Sat", at: 45, title: "Wire a new 2-room extension", text: "We’ve built two rooms at the back of the house. They need sockets, lights and a feed from the main board.", price: 310000, start: "Mon 14 Dec", takes: "4 days", note: "Price includes cable, sockets, switches and conduit.", status: "viewed", sent: "Sat 5 Dec", left: "3 days" },
  { id: "aisha", initials: "AB", name: "Aisha", area: "Surulere", when: "Sat", at: 44, title: "Install inverter and changeover", text: "I’ve bought a 5kVA inverter and batteries. I need it connected with a changeover so it powers the whole flat.", price: 95000, start: "Thu 10 Dec", takes: "1 day", note: "", status: "sent", sent: "Sat 5 Dec", left: "3 days" },
  { id: "tunde", initials: "TO", name: "Tunde", area: "Yaba", when: "Fri", at: 40, title: "Replace 12 ceiling lights with LED", text: "Swap the old bulbs and fittings in the living room and corridor for LED panels.", price: 38000, start: "Wed 9 Dec", takes: "Half a day", note: "Labour only. I can buy the panels for you if you prefer.", status: "viewed", sent: "Fri 4 Dec", left: "2 days" },
  { id: "ifeoma", initials: "IO", name: "Ifeoma", area: "Lagos Island", when: "Fri", at: 38, title: "Earthing check before inspection", text: "Our building is being inspected next week and we need the earthing tested and a report.", price: 30000, start: "Wed 9 Dec", takes: "Half a day", note: "You’ll get a written test report the same day.", status: "sent", sent: "Fri 4 Dec", left: "2 days" },
  { id: "segun", initials: "SA", name: "Segun", area: "Surulere", when: "Thu", at: 30, title: "Move sockets for kitchen remodel", text: "We’re fitting a new kitchen and need 5 sockets moved and 2 new ones for the oven and microwave.", price: 60000, start: "Fri 11 Dec", takes: "2 days", note: "", status: "viewed", sent: "Thu 3 Dec", left: "1 day" },
  { id: "halima", initials: "HM", name: "Halima", area: "Yaba", when: "Thu", at: 28, title: "Install security lights and sensor", text: "Two security lights at the front with a motion sensor, and one at the back on a timer.", price: 52000, start: "Thu 10 Dec", takes: "1 day", note: "Includes the sensor and timer.", status: "sent", sent: "Thu 3 Dec", left: "1 day" },
];

/* reason: "booked" (customer chose someone else), "expired" (no quote in time), "cancelled" */
export const EXPIRED = [
  { id: "gbenga", initials: "GO", name: "Gbenga", area: "Yaba", when: "Wed", at: 20, title: "Repair burnt meter cable", text: "The cable from the meter to the house is burnt at the joint.", reason: "booked", ended: "Wed 2 Dec" },
  { id: "lola", initials: "LA", name: "Lola", area: "Surulere", when: "Tue", at: 18, title: "Install 4 wall sockets", text: "Four double sockets in a new home office.", reason: "expired", ended: "Tue 1 Dec" },
  { id: "musa", initials: "MI", name: "Musa", area: "Ebute-Metta", when: "Mon", at: 16, title: "Fix flickering lights in hallway", text: "The hallway lights flicker and sometimes go off completely.", reason: "cancelled", ended: "Mon 30 Nov" },
  { id: "nneka", initials: "NO", name: "Nneka", area: "Lagos Island", when: "29 Nov", at: 14, title: "Wire a small office", text: "A 3-room office on Marina needs sockets, lights and a small board.", reason: "booked", ended: "Sun 29 Nov" },
  { id: "yemi", initials: "YA", name: "Yemi", area: "Yaba", when: "28 Nov", at: 12, title: "Install outdoor socket", text: "One weatherproof socket by the car park for a pressure washer.", reason: "expired", ended: "Sat 28 Nov" },
  { id: "femi", initials: "FB", name: "Femi", area: "Surulere", when: "27 Nov", at: 10, title: "Replace ceiling fan regulator", text: "The fan only runs at full speed. I think the regulator is gone.", reason: "booked", ended: "Fri 27 Nov" },
  { id: "zainab", initials: "ZY", name: "Zainab", area: "Lagos Island", when: "26 Nov", at: 8, title: "Generator changeover switch", text: "Install a changeover switch for a 7.5kVA generator.", reason: "expired", ended: "Thu 26 Nov" },
  { id: "ada", initials: "AN", name: "Ada", area: "Ebute-Metta", when: "25 Nov", at: 6, title: "Doorbell and intercom wiring", text: "Wire a doorbell and intercom from the gate to the flat upstairs.", reason: "cancelled", ended: "Wed 25 Nov" },
  { id: "rotimi", initials: "RA", name: "Rotimi", area: "Yaba", when: "24 Nov", at: 4, title: "Fault finding, no power in 2 rooms", text: "Two bedrooms have no power. The rest of the house is fine.", reason: "booked", ended: "Tue 24 Nov" },
];

export const REASONS = {
  booked: { short: "Booked another contractor", long: (n) => `${n} booked another contractor` },
  expired: { short: "Expired without a quote", long: () => "This request expired before you sent a quote" },
  cancelled: { short: "Cancelled by customer", long: (n) => `${n} cancelled this request` },
};
