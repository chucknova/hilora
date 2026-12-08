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
    id: "ngozi", initials: "NE", name: "Ngozi", area: "Ebute-Metta", when: "Wed", at: 70, due: 72, dueText: "Reply within 3 days", read: true,
    books: "they book", title: "Install 6 outdoor lights",
    text: "I’d like 6 wall lights around the compound and by the gate, on one switch inside the house. I’ve already bought the lights. The walls are block and already painted, so please keep the cabling neat.",
  },
];

/* status: "viewed" (customer opened it) or "sent" */
export const QUOTED = [
  { id: "kemi", initials: "KB", name: "Kemi", area: "Surulere", when: "Yesterday", at: 60, title: "Replace faulty distribution board", text: "The board trips at night and one of the breakers is hot to touch. The house is a 4-bedroom duplex.", price: 120000, start: "Sun 22 Nov", takes: "1 day", note: "I’ll bring a new 12-way board and test every circuit.", status: "viewed", sent: "Thu 19 Nov", left: "6 days" },
  { id: "emeka", initials: "EN", name: "Emeka", area: "Yaba", when: "Yesterday", at: 58, title: "Install ceiling fans in 3 rooms", text: "Three new ceiling fans, already bought. Two rooms have a ceiling point, one doesn’t.", price: 45000, start: "Sat 21 Nov", takes: "1 day", note: "", status: "sent", sent: "Thu 19 Nov", left: "6 days" },
  { id: "bisi", initials: "BA", name: "Bisi", area: "Lagos Island", when: "Wed", at: 50, title: "Fix tripping breaker in shop", text: "The breaker in my shop on Broad Street trips whenever the freezer and AC are both on.", price: 25000, start: "Sat 21 Nov", takes: "Half a day", note: "Most likely an overloaded circuit. I can split it on the day.", status: "viewed", sent: "Wed 18 Nov", left: "5 days" },
  { id: "chidi", initials: "CE", name: "Chidi", area: "Ebute-Metta", when: "Tue", at: 45, title: "Wire a new 2-room extension", text: "We’ve built two rooms at the back of the house. They need sockets, lights and a feed from the main board.", price: 310000, start: "Thu 26 Nov", takes: "4 days", note: "Price includes cable, sockets, switches and conduit.", status: "viewed", sent: "Tue 17 Nov", left: "4 days" },
  { id: "aisha", initials: "AB", name: "Aisha", area: "Surulere", when: "Tue", at: 44, title: "Install inverter and changeover", text: "I’ve bought a 5kVA inverter and batteries. I need it connected with a changeover so it powers the whole flat.", price: 95000, start: "Sun 22 Nov", takes: "1 day", note: "", status: "sent", sent: "Tue 17 Nov", left: "4 days" },
  { id: "tunde", initials: "TO", name: "Tunde", area: "Yaba", when: "Mon", at: 40, title: "Replace 12 ceiling lights with LED", text: "Swap the old bulbs and fittings in the living room and corridor for LED panels.", price: 38000, start: "Sat 21 Nov", takes: "Half a day", note: "Labour only. I can buy the panels for you if you prefer.", status: "viewed", sent: "Mon 16 Nov", left: "3 days" },
  { id: "ifeoma", initials: "IO", name: "Ifeoma", area: "Lagos Island", when: "Mon", at: 38, title: "Earthing check before inspection", text: "Our building is being inspected next week and we need the earthing tested and a report.", price: 30000, start: "Sat 21 Nov", takes: "Half a day", note: "You’ll get a written test report the same day.", status: "sent", sent: "Mon 16 Nov", left: "3 days" },
  { id: "segun", initials: "SA", name: "Segun", area: "Surulere", when: "Sun", at: 30, title: "Move sockets for kitchen remodel", text: "We’re fitting a new kitchen and need 5 sockets moved and 2 new ones for the oven and microwave.", price: 60000, start: "Mon 23 Nov", takes: "2 days", note: "", status: "viewed", sent: "Sun 15 Nov", left: "2 days" },
  { id: "halima", initials: "HM", name: "Halima", area: "Yaba", when: "Sun", at: 28, title: "Install security lights and sensor", text: "Two security lights at the front with a motion sensor, and one at the back on a timer.", price: 52000, start: "Sun 22 Nov", takes: "1 day", note: "Includes the sensor and timer.", status: "sent", sent: "Sun 15 Nov", left: "2 days" },
];

/* reason: "booked" (customer chose someone else), "expired" (no quote in time), "cancelled" */
export const EXPIRED = [
  { id: "gbenga", initials: "GO", name: "Gbenga", area: "Yaba", when: "Sat", at: 20, title: "Repair burnt meter cable", text: "The cable from the meter to the house is burnt at the joint.", reason: "booked", ended: "Sat 14 Nov" },
  { id: "lola", initials: "LA", name: "Lola", area: "Surulere", when: "13 Nov", at: 18, title: "Install 4 wall sockets", text: "Four double sockets in a new home office.", reason: "expired", ended: "Fri 13 Nov" },
  { id: "musa", initials: "MI", name: "Musa", area: "Ebute-Metta", when: "12 Nov", at: 16, title: "Fix flickering lights in hallway", text: "The hallway lights flicker and sometimes go off completely.", reason: "cancelled", ended: "Thu 12 Nov" },
  { id: "nneka", initials: "NO", name: "Nneka", area: "Lagos Island", when: "11 Nov", at: 14, title: "Wire a small office", text: "A 3-room office on Marina needs sockets, lights and a small board.", reason: "booked", ended: "Wed 11 Nov" },
  { id: "yemi", initials: "YA", name: "Yemi", area: "Yaba", when: "10 Nov", at: 12, title: "Install outdoor socket", text: "One weatherproof socket by the car park for a pressure washer.", reason: "expired", ended: "Tue 10 Nov" },
  { id: "femi", initials: "FB", name: "Femi", area: "Surulere", when: "9 Nov", at: 10, title: "Replace ceiling fan regulator", text: "The fan only runs at full speed. I think the regulator is gone.", reason: "booked", ended: "Mon 9 Nov" },
  { id: "zainab", initials: "ZY", name: "Zainab", area: "Lagos Island", when: "8 Nov", at: 8, title: "Generator changeover switch", text: "Install a changeover switch for a 7.5kVA generator.", reason: "expired", ended: "Sun 8 Nov" },
  { id: "ada", initials: "AN", name: "Ada", area: "Ebute-Metta", when: "7 Nov", at: 6, title: "Doorbell and intercom wiring", text: "Wire a doorbell and intercom from the gate to the flat upstairs.", reason: "cancelled", ended: "Sat 7 Nov" },
  { id: "rotimi", initials: "RA", name: "Rotimi", area: "Yaba", when: "6 Nov", at: 4, title: "Fault finding, no power in 2 rooms", text: "Two bedrooms have no power. The rest of the house is fine.", reason: "booked", ended: "Fri 6 Nov" },
];

export const REASONS = {
  booked: { short: "Booked another contractor", long: (n) => `${n} booked another contractor` },
  expired: { short: "Expired without a quote", long: () => "This request expired before you sent a quote" },
  cancelled: { short: "Cancelled by customer", long: (n) => `${n} cancelled this request` },
};
