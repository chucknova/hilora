/**
 * Okafor Logistics part-way through its free month on Starter (E10-01a, E6-04a),
 * and after it ended without a paid plan (E10-03a). Reviewers only: the preview
 * picker loads it. Starter covers people with up to 2 years' experience, so the
 * shortlists hold juniors (JUNIORS in talent.js), not the Growth sample's
 * directors that Figma's rows are named after.
 *
 * Started Thu 10 Dec 2026, so on Wed 16 Dec there are 25 days left. Three
 * people contacted: 12 of 15 unlocks left.
 */
const LISTS = [
  { id: "junior-accountants", name: "Junior accountants", people: [
    { id: "hauwa-b", stage: "shortlisted", added: "2026-12-10" },
    { id: "kunle-j", stage: "shortlisted", added: "2026-12-11" },
    { id: "amara", stage: "conversation", added: "2026-12-10" },
    { id: "segun-a", stage: "interviewing", added: "2026-12-10" },
    { id: "bolaji", stage: "interviewing", added: "2026-12-10" },
    ...["chioma-n", "yusuf", "temi-o", "david-e", "aminat", "obinna", "grace"].map((id) => ({ id, stage: "shortlisted", added: "2026-12-14" })),
  ] },
  { id: "audit-trainees", name: "Audit trainees", people: ["ngozi-u", "samuel", "farida"].map((id) => ({ id, stage: "shortlisted", added: "2026-12-15" })) },
  { id: "site-assistants", name: "Site assistants", people: ["emmanuel", "sadiq", "blessing", "kelvin", "ruth", "ismail", "chuka", "peace", "wale"].map((id) => ({ id, stage: "shortlisted", added: "2026-12-15" })) },
];

const hello = (name, why, at) => ({ t: "msg", me: true, at, text: `Hello ${name}, we’re hiring junior accountants at Okafor Logistics. ${why} Would you be open to a conversation?` });
const reply = (text, at) => ({ t: "msg", me: false, text, at });

export function freeMonthSample({ ended = false } = {}) {
  /* the free month ends Sun 10 Jan 2027, so the interviews after it are that week */
  const booked = ended
    ? { segun: ["2027-01-14", "11:00"], bola: ["2027-01-15", "10:00"] }
    : { segun: ["2026-12-17", "11:00"], bola: ["2026-12-18", "10:00"] };
  const slot = ([date, start]) => ({ date, start, length: 45, format: "video" });
  const lists = structuredClone(LISTS);
  lists[0].people.find((e) => e.id === "segun-a").interview = booked.segun[0];
  lists[0].people.find((e) => e.id === "bolaji").interview = booked.bola[0];
  return {
    fresh: true, intro: false, saved: [], mandates: [], released: ["amara", "segun-a", "bolaji"],
    shortlists: lists,
    plan: {
      id: "starter", trial: true, currency: "ngn", method: "card", card: "4081", started: "2026-12-10", invoices: [],
      ...(ended ? { state: "ended", ended: "2027-01-10", renews: null } : { state: "active", renews: "2027-01-10" }),
    },
    unlocks: ended ? 0 : 12,
    threads: [
      { id: "segun-a", list: "junior-accountants", state: "accepted", items: [
        hello("Segun", "Your year on fleet costing stands out.", "2026-12-11T10:15"),
        { t: "accepted", at: "2026-12-14T09:02" },
        { t: "booked", at: "2026-12-16T08:05", ...slot(booked.segun) },
        reply("Thursday works for me", "2026-12-16T08:07"),
      ] },
      { id: "amara", list: "junior-accountants", state: "accepted", items: [
        hello("Amarachi", "Your ICAN progress and stock work stand out.", "2026-12-14T11:20"),
        { t: "accepted", at: "2026-12-15T16:40" },
      ] },
      { id: "bolaji", list: "junior-accountants", state: "accepted", items: [
        hello("Bolaji", "Your work on month-end at a food distributor stands out.", "2026-12-10T15:00"),
        { t: "accepted", at: "2026-12-11T08:40" },
        reply("Thanks, Folake. I’d be glad to hear more about the role.", "2026-12-11T08:42"),
        { t: "booked", at: "2026-12-14T13:10", ...slot(booked.bola) },
      ] },
    ],
    interviews: {
      "segun-a": { state: "booked", ...slot(booked.segun), link: "meet.google.com/okf-segun-jnr" },
      bolaji: { state: "booked", ...slot(booked.bola), link: "meet.google.com/okf-bolaji-jnr" },
    },
    team: { members: [{ id: "folake", name: "Folake Okafor", email: "folake@okaforlogistics.ng", role: "admin", owner: true, pronoun: "she" }], invites: [] },
  };
}
