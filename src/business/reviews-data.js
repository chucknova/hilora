/**
 * Ratings and reviews (Figma J13-18). The first four reviews are the ones in
 * the frame. Their names were Funke, Bola (Ikeja), Tolu and Segun; Funke's and
 * Segun's jobs haven't finished yet (Bookings) and Ikeja isn't an area you
 * cover, so they read Ifeoma, Bola (Lagos Island), Tolu and Femi here.
 * The other 34 are filled-in sample data so the totals in the summary hold: 38 reviews, 34 five-star, 3 four-star,
 * 1 three-star (4.9 average), and 3 without a reply ("Needs a reply").
 *   at     sort key, bigger is newer
 *   when   the date line ("Reviewed on 18 Nov 2026" / "Reviewed in October 2026")
 *   reply  the contractor's public reply, or "" when it still needs one
 */
export const REVIEWS = [
  { id: "ifeoma-r", who: "Ifeoma, Lagos Island", stars: 5, job: "Rewire a shop", when: "Reviewed on 18 Nov 2026", at: 1000,
    text: "Great job on the project! Everything was completed on schedule, and they took the time to thoroughly explain each step of the process.", reply: "" },
  { id: "bola", who: "Bola, Lagos Island", stars: 3, job: "Fault finding", when: "Reviewed on 19 Nov 2026", at: 990,
    text: "Never showed up. I had to call someone else in the end.", reply: "" },
  { id: "tolu", who: "Tolu, Surulere", stars: 5, job: "Full rewire", when: "Reviewed in October 2026", at: 980,
    text: "Finished a day early and labelled every circuit on the new board.", reply: "Thank you, Tolu. It was a pleasure working on your home." },
  { id: "femi-r", who: "Femi, Surulere", stars: 4, job: "Distribution board upgrade", when: "Reviewed in October 2026", at: 970,
    text: "Good work and tidy. Arrived an hour later than agreed but kept me updated.", reply: "" },
];

/* ---- filled in: the other 34, oldest last ---- */
const PEOPLE = [
  ["Kemi", "Surulere"], ["Emeka", "Yaba"], ["Ngozi", "Ebute-Metta"], ["Tunde", "Yaba"], ["Aisha", "Surulere"],
  ["Chidi", "Ebute-Metta"], ["Remi", "Lagos Island"], ["Halima", "Yaba"], ["Bisi", "Lagos Island"], ["Musa", "Ebute-Metta"],
  ["Ada", "Yaba"], ["Yemi", "Surulere"], ["Uche", "Lagos Island"], ["Shade", "Yaba"], ["Tayo", "Ebute-Metta"],
  ["Zainab", "Surulere"], ["Obinna", "Yaba"], ["Lara", "Lagos Island"], ["Kunle", "Surulere"], ["Amaka", "Ebute-Metta"],
  ["Sola", "Yaba"], ["Ireti", "Surulere"], ["Dapo", "Lagos Island"], ["Nkechi", "Yaba"], ["Wale", "Ebute-Metta"],
  ["Toyin", "Surulere"], ["Gbenga", "Yaba"], ["Chioma", "Lagos Island"], ["Bayo", "Surulere"], ["Rukayat", "Yaba"],
  ["Ike", "Ebute-Metta"], ["Funmi", "Surulere"], ["Seun", "Lagos Island"], ["Adaeze", "Yaba"],
];
const JOBS = [
  ["Fault finding", "Found the fault in under an hour. It was a loose neutral in the kitchen. Fair price and very polite."],
  ["Full rewire", "Rewired the whole flat in three days and cleaned up after every day. You would not know they were here."],
  ["Distribution board upgrade", "New board is neat and every breaker is labelled. Lights no longer flicker when the AC comes on."],
  ["Socket installation", "Moved four sockets for our new kitchen and added two more. Quick, careful and on time."],
  ["Inverter installation", "Connected our inverter with a changeover and showed us how to switch over. Works perfectly."],
  ["Lighting installation", "Fitted LED panels in the living room and corridor. Came with the right tools and finished early."],
  ["Earthing check", "Tested the earthing before our inspection and gave us a written report the same day. We passed."],
  ["Fault finding", "Came the same evening when half the house went off. Sorted it calmly and explained what happened."],
  ["Call-out", "Replaced a burnt switch and checked the other rooms while here. Honest and good value."],
];
const REPLIES = [
  "Thank you, {n}. Glad everything is working well.",
  "Thanks, {n}. It was a pleasure working with you.",
  "Thank you for the kind words, {n}. Call us any time.",
  "Thanks, {n}. Happy to help again whenever you need us.",
];
const MONTHS = ["October", "October", "September", "September", "September", "August", "August", "July", "July", "June", "June", "May"];

PEOPLE.forEach(([name, area], i) => {
  const [job, text] = JOBS[i % JOBS.length];
  REVIEWS.push({
    id: `r${i + 1}`,
    who: `${name}, ${area}`,
    stars: i === 7 || i === 19 ? 4 : 5,
    job,
    when: `Reviewed in ${MONTHS[Math.floor(i / 3)]} 2026`,
    at: 960 - i * 10,
    text,
    reply: REPLIES[i % REPLIES.length].replace("{n}", name),
  });
});

export const TOTAL = REVIEWS.length;
export const AVERAGE = Math.round((REVIEWS.reduce((s, r) => s + r.stars, 0) / TOTAL) * 10) / 10;
