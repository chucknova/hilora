/**
 * The employer's account in this browser (sessionStorage "hilora:employer").
 * Sample data is Okafor Logistics, signed up by Folake; the E9 emails and later
 * flows use the same names.
 *
 * Keys added by later flows:
 *   released  ids of people whose contact details the employer can see (E2-01a;
 *             E4-06 "Use 1 unlock" adds the person)
 *   shortlists  the employer's shortlists and hiring pipeline (E4, shortlists.js):
 *             [{ id, name, people: [{ id, stage, sent, reminder, interview,
 *                                    starts, note }] }]
 *             stage: "shortlisted" | "requested" | "conversation" |
 *             "interviewing" | "hired" | "notfit"; added = when they were saved; dates are "YYYY-MM-DD".
 *             Missing means Okafor Logistics' sample (SHORTLISTS in talent.js).
 *   unlocks   contact requests left on the plan (E4-06); missing means 37.
 *             At 0 the modal points to plans (E6, parked).
 *   verification  the company check (E3, company.js; "company" is already the
 *             company's name, so it lives here):
 *             { state: "none" | "draft" | "review" | "verified" | "declined",
 *               type: "ng" | "intl",       registered in Nigeria (CAC) or abroad
 *               fields: { cac, country, industry, size, address, agent,
 *                         agentEmail, contact, phone, certificate (file name) },
 *               reason,                    why it was declined (E3-05)
 *               dismissed }                the verified banner was closed (E3-04)
 *             Missing means "none". Submitting the form sets "review"; "verified"
 *             and "declined" are set by Hilora's check (the preview picker here).
 *             Message, Shortlist and invite need "verified": use
 *             isVerified() / gate() from company.js.
 *   plan      the employer's plan (E6, billing.js):
 *             { id: "starter" | "growth" | "enterprise", currency: "ngn" | "usd",
 *               state: "active" | "ended", method: "card" | "transfer" | "ussd",
 *               card (last 4), started, renews, ended ("YYYY-MM-DD"),
 *               receipt, paid (last amount), celebrate (show E6-03 once),
 *               invoices: [{ plan, date, amount, currency }] }
 *             Missing means Okafor Logistics' sample: Growth in naira, renews
 *             10 Jan 2027. Unlocks left are NOT stored here: they stay in
 *             "unlocks" above (paying sets it to the plan's allowance). Read
 *             both through planNow() / unlocksLeft() from billing.js; at 0,
 *             call openOutOfUnlocks(button) from billing.js (E6-05).
 *             E10: state "none" = signed up, never paid ({ state: "none",
 *             currency, invoices: [] }, with unlocks 0); billing.html then
 *             sends people to plans.html.
 *             Free month: `trial: true` on an active Starter plan. Nothing paid yet;
 *             `renews` is the first charge, `invoices` is empty.
 *   intro     true until the "first month is free" pop-up (E0-02a) has been shown,
 *             once, after the email code.
 *   fresh     true for a brand-new account (E10-02 preview): talent.js's
 *             sample saved searches (SAVED) don't apply.
 *   title     the signed-in person's job title, shown on the dashboard hero
 *             (E10); missing means "Head of HR" (Folake).
 *   team      members and pending invites (E7, team.js):
 *             { members: [{ id, name, email, role: "admin" | "recruiter" | "viewer",
 *                           owner (Folake, can't be removed), pronoun, joined }],
 *               invites: [{ id, email, role, sent ("YYYY-MM-DD"), from (member id) }] }
 *             Missing means Okafor Logistics' sample (SAMPLE_TEAM in team.js).
 *             Seats come from plan.id (starter 1, growth 5, enterprise 25);
 *             pending invites take a seat. Read with team() / plan() from team.js.
 *   companyProfile  E8-01's editable details (settings.js): { industry, size,
 *             website, address, contact, phone }; missing fields fall back to
 *             verification.fields, then the sample. Read with companyProfile().
 *   notify    E8-02 email switches: { messages, requests, interviews, reminders,
 *             news } (booleans; plan and receipt emails are always on).
 *   threads   conversations with professionals (E5, messages.js), newest first:
 *             [{ id (person id), list (shortlist id: the role),
 *                state: "requested" | "accepted" | "declined",
 *                items: [{ t: "msg", me, text, at } | { t: "accepted" | "declined", at }
 *                        | { t: "times", at, slots: [[date, "HH:MM"]], length, format }
 *                        | { t: "booked", at, date, start, length, format }] }]
 *             at = "YYYY-MM-DDTHH:MM". Missing means the sample (SAMPLE_THREADS).
 *             Read with threads() / threadOf(id) (threadOf also covers people a
 *             shortlist moved to Contact requested or later without a message).
 *             Sending a request takes an unlock and sets the shortlist stage to
 *             "requested"; accepted sets "conversation" (and adds to "released");
 *             a booked interview sets "interviewing" and the entry's interview.
 *   interviews  { [person id]: { state: "proposed" | "booked", sent, slots,
 *             date, start ("HH:MM"), length (minutes), format: "video" | "phone"
 *             | "person", link } } (E5-05, E5-08). Missing means the sample
 *             (SAMPLE_INTERVIEWS: Bola Fri 18 Dec 10:00, Segun Thu 17 Dec 11:00,
 *             Hauwa's times, Kemi past). Read with interviews() from messages.js.
 *   mandates  confidential roles for HR scouts (E11, mandates.js), newest first:
 *             [{ id, role, location, seniority, salary, seenAs (shown instead of
 *                the company name), reportsTo, about, must (one per line),
 *                extras: { nice, do, package, notfit }, bounty (naira), closes,
 *                state: "draft" | "review" | "changes" | "live" | "closed",
 *                posted, saved, sentBack, reason (why it was sent back), closed,
 *                shortlist (id of the shortlist referrals land in), sent (referrals
 *                scouts sent), presented: [{ id, presented, email, phone, cv, note }],
 *                hire: { person, starts, due (starts + 30 days), paid, receipt } }]
 *             Dates "YYYY-MM-DD". Missing means the sample (MANDATES in
 *             mandates.js). Referred people are in talent.js with
 *             `referred: <mandate id>`; their stage is their shortlist entry's.
 */
const KEY = "hilora:employer";

export const SAMPLE = { company: "Okafor Logistics", email: "folake@okaforlogistics.ng", name: "Folake" };

export function loadAccount() {
  try { return { ...SAMPLE, ...(JSON.parse(sessionStorage.getItem(KEY)) || {}) }; } catch { return { ...SAMPLE }; }
}

export function saveAccount(patch) {
  const next = { ...loadAccount(), ...patch };
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}

/* A brand-new account: nothing saved, no plan, company not checked yet.
   Used after the email code (E0-02) and by the first-visit previews. */
export function newAccount(patch = {}) {
  const { email } = { ...loadAccount(), ...patch };
  return saveAccount({
    fresh: true, released: [], shortlists: [], threads: [], interviews: {}, saved: [], mandates: [],
    plan: { state: "none", currency: "ngn", invoices: [] }, unlocks: 0,
    verification: undefined, companyProfile: undefined, notify: undefined,
    team: { members: [{ id: "folake", name: "Folake Okafor", email, role: "admin", owner: true, pronoun: "she" }], invites: [] },
    ...patch,
  });
}
