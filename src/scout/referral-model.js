/**
 * S4 REFERRAL MODEL: what a referral's status means on screen.
 *
 * One place for the words and steps used by the list (referrals.js), the detail page
 * (referral.js), the dashboard and the mandates brief, so they never disagree.
 * Statuses and dates are described in data.js. Pronouns follow the person's `pron`
 * (he, she or they), the same way S3 does.
 */
import { MANDATES, TODAY, BANK } from "./data.js";
import { fmt, addDays, naira, first } from "./shell.js";

export const STAGES = ["Sent", "Consent", "Review", "Presented", "Interviewing", "Hired"];
const KEYS = ["sent", "consent", "review", "presented", "interviewing", "hired"];
const IN_PROGRESS = ["consent", "review", "presented", "interviewing"];
const CLOSED = ["declined", "expired", "withdrawn", "notselected", "notfit"];
export const LINK_DAYS = 7;

export const tabOf = (r) => (r.status === "hired" ? "hired" : IN_PROGRESS.includes(r.status) ? "progress" : "closed");
export const isLive = (r) => IN_PROGRESS.includes(r.status) || (r.status === "hired" && !r.paid);
export const short = (iso) => fmt(iso, { weekday: false });
export const roleOf = (r) => r.role || MANDATES.find((m) => m.id === r.mandate)?.role || "";
export const bountyOf = (r) => r.bounty ?? MANDATES.find((m) => m.id === r.mandate)?.bounty ?? 0;
export const linkEnds = (r) => addDays(r.resent || r.sent, LINK_DAYS);
export const initials = (name) => String(name).trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
export const canWithdraw = (r) => r.status === "consent";
export const needsYou = (r) => r.status === "consent" || r.status === "expired";
export const started = (r) => r.starts <= TODAY;

const P = {
  he: { he: "he", He: "He", him: "him", his: "his", His: "His", hasnt: "hasn’t", are: "’s", s: "s" },
  she: { he: "she", He: "She", him: "her", his: "her", His: "Her", hasnt: "hasn’t", are: "’s", s: "s" },
  they: { he: "they", He: "They", him: "them", his: "their", His: "Their", hasnt: "haven’t", are: "’re", s: "" },
};
export const pr = (r) => P[r?.pron] || P.they;

/* ---------- previewing a state on a referral (?state=) ----------
   These put the person into a state with Figma's own dates, so the frames read as designed. */
const PREVIEW = {
  review: { status: "review", sent: "2026-11-25", consent: "2026-11-27" },
  presented: { status: "presented", sent: "2026-11-25", consent: "2026-11-27", review: "2026-11-30", presented: "2026-12-01" },
  declined: { status: "declined", sent: "2026-11-25", consent: "2026-11-27", closed: "2026-11-27" },
  expired: { status: "expired", sent: "2026-11-25" },
  withdrawn: { status: "withdrawn", sent: "2026-11-25", consent: "2026-11-26", closed: "2026-11-26" },
  notfit: { status: "notfit", sent: "2026-11-20", consent: "2026-11-21", review: "2026-11-24", closed: "2026-11-24" },
};
export const PREVIEW_STATES = Object.keys(PREVIEW);
export function withState(r, state) {
  const set = PREVIEW[state];
  if (!set) return r;
  const clean = { ...r };
  ["consent", "review", "presented", "interviewing", "hired", "closed", "resent", "resentAt", "starts", "due", "paid"].forEach((k) => delete clean[k]);
  return { ...clean, ...set };
}

/* ---------- the tracker (S4-02 to S4-10): six steps ---------- */
const ICON = { consent: "mail", review: "eye", presented: "person", interviewing: "person", hired: "done" };
export function steps(r) {
  const st = r.status;
  const early = st === "declined" || st === "expired";
  const date = { sent: r.sent, consent: r.consent, review: r.review, presented: r.presented, interviewing: r.interviewing, hired: r.hired };
  const out = KEYS.map((k, i) => ({ key: k, label: STAGES[i], state: "todo", note: "", icon: early && i > 1 ? "eye" : ICON[k] || "check" }));
  const set = (i, state, note = "", warn = false) => Object.assign(out[i], { state, note, warn });
  const doneTo = (n) => { for (let i = 0; i < n; i++) set(i, "done", date[KEYS[i]] ? short(date[KEYS[i]]) : ""); };
  if (st === "consent") { doneTo(1); set(1, "current", `Due ${short(linkEnds(r))}`, true); }
  else if (st === "review") { doneTo(2); set(2, "current"); }
  else if (st === "presented") { doneTo(3); set(3, "current", short(date.presented)); }
  else if (st === "interviewing") { doneTo(4); set(4, "current", short(date.interviewing)); }
  else if (st === "hired") { doneTo(6); }
  else if (st === "declined") { doneTo(1); set(1, "failed", short(date.consent)); }
  else if (st === "expired") { doneTo(1); set(1, "failed", `Expired ${short(linkEnds(r))}`, true); }
  else if (st === "withdrawn") { doneTo(1); set(1, "current", short(date.consent)); }
  else if (st === "notselected") { doneTo(3); set(3, "failed", short(date.presented)); set(4, "failed", short(date.interviewing)); }
  else if (st === "notfit") { doneTo(2); set(2, "current", short(r.closed || date.review)); }
  const lit = out.reduce((n, s, i) => (s.state === "todo" ? n : i), 0);
  return { list: out, lit, reached: lit };
}
/* the five-bar progress on a list card: Consent to Hired */
export function bars(r) {
  const s = steps(r).list.slice(1);
  const closed = tabOf(r) === "closed";
  return s.map((x) => ({
    label: x.label,
    tone: closed ? (x.state === "todo" ? "todo" : "past") : x.state === "done" ? "done" : x.state === "current" ? "now" : "todo",
    bold: closed ? x.state === "current" || x.state === "failed" || (r.status === "declined" && x.key === "consent") : x.state === "current" || (r.status === "hired" && x.key === "hired"),
  })).map((b, i, all) => {
    /* a closed card marks where it ended: the last step it reached */
    if (closed) b.bold = i === all.reduce((n, y, j) => (y.tone === "past" ? j : n), 0);
    return b;
  });
}

/* ---------- words ---------- */
export function copy(r) {
  const n = first(r.name);
  const p = pr(r);
  const b = naira(bountyOf(r));
  switch (r.status) {
    case "consent": return { title: `Waiting for ${n} to consent`, sub: `${p.He} ${p.hasnt} opened the email yet. The link expires ${fmt(linkEnds(r))}.`, pill: "Needs you" };
    case "review": return { title: `We’re checking ${p.his} details`, sub: "Usually 2 to 3 working days. Nothing for you to do." };
    case "presented": return { title: "Presented to the client", sub: "Clients usually reply within a week. Nothing for you to do." };
    case "interviewing": return { title: `${n} interviews on ${fmt(r.interviewing)}`, sub: "We’ll email you when the client decides. Nothing for you to do." };
    case "hired": return { title: `${n} was hired`, sub: `${p.He} ${started(r) ? "started" : `start${p.s}`} ${fmt(r.starts)}. We ${r.paid ? "paid" : "pay"} your ${b} bounty on ${fmt(r.paid || r.due)}.` };
    case "declined": return { title: `${n} declined`, sub: `Nothing was shared with the client. You can still refer ${p.him} to other mandates.` };
    case "expired": return { title: "The consent link expired", sub: `${n} didn’t confirm within ${LINK_DAYS} days. Refer ${p.him} again if ${p.he}${p.are} still interested.`, pill: "Needs you" };
    case "withdrawn": return { title: "You withdrew this referral", sub: `Nothing was shared with the client. You can refer ${n} again while the mandate is open.` };
    case "notselected": return { title: "Not selected", sub: `${n} reached the shortlist, but the client chose someone else.` };
    case "notfit": return { title: `${n} was not taken forward`, sub: `We couldn’t put ${n} forward after our checks. To protect the client, we can’t say why.` };
    default: return { title: n, sub: "" };
  }
}
/* the line on a list card, beside the button */
export function listLine(r) {
  const n = first(r.name);
  const p = pr(r);
  switch (r.status) {
    case "consent": return `${n} ${p.hasnt} confirmed yet. The link expires ${fmt(linkEnds(r))}.`;
    case "review": return `We’re checking ${n}’s details before we present ${p.him}.`;
    case "presented": return `We presented ${n} to the client. Clients usually reply within a week.`;
    case "interviewing": return `The client is interviewing ${n} on ${fmt(r.interviewing)}.`;
    case "hired": return r.paid ? `Paid to your bank account on ${fmt(r.paid)}.` : `${started(r) ? "Started" : "Starts"} ${fmt(r.starts)}. We pay you 30 days later, on ${fmt(r.due)}.`;
    case "declined": return `${p.He} said no to this role. Nothing was shared with the client.`;
    case "expired": return `The consent link expired before ${n} confirmed.`;
    case "withdrawn": return `You withdrew this referral on ${fmt(r.closed)}.`;
    case "notselected": return `${p.He} reached the client’s shortlist. The client chose someone else.`;
    case "notfit": return `We couldn’t put ${p.him} forward after our checks.`;
    default: return "";
  }
}
/* the second line of a list card: role, reference and when */
export function metaLine(r) {
  const when = r.status === "hired" ? `Hired ${fmt(r.hired)}` : `Sent ${fmt(r.sent)}`;
  return `${roleOf(r)} · ${r.ref} · ${when}`;
}
/* the bounty card on the detail page (a link) */
export function bountyLink(r) {
  const p = pr(r);
  const b = naira(bountyOf(r));
  if (r.status === "hired") return r.paid
    ? [`${b} bounty · paid ${fmt(r.paid)}`, `Paid to ${BANK}`]
    : [`${b} bounty · due ${fmt(r.due)}`, `Will be paid to ${BANK}`];
  if (r.status === "declined" || r.status === "expired") return ["No bounty for this referral", "The referral closed before review"];
  if (r.status === "notselected") return ["No bounty for this referral", "Bounties are paid only on a hire"];
  if (r.status === "notfit") return ["No bounty for this referral", "The referral closed at review"];
  if (r.status === "withdrawn") return ["No bounty for this referral", "You withdrew it before review"];
  return [`${b} bounty if ${p.he}${p.are} hired`, `Paid 30 days after ${p.he} start${p.s} work`];
}
export function detailsNote(r) {
  const n = first(r.name);
  return ["consent", "declined", "expired", "withdrawn"].includes(r.status)
    ? `Only Hilora sees these. The client gets them after ${n} agrees.`
    : `Hilora shared these with the client after ${n} agreed.`;
}

/* ---------- the activity drawer (S4-02e), newest first ---------- */
const TIME = { referred: "3:02pm", emailed: "3:10pm", agreed: "10:42am", checking: "10:45am", passed: "4:05pm", presented: "2:30pm", invited: "9:20am", interview: "11:00am", hired: "5:10pm", paid: "10:00am", closed: "4:30pm", withdrew: "9:15am", declined: "11:20am", expired: "12:00am" };
function plus(time, mins) {
  const m = /^(\d{1,2}):(\d{2})(am|pm)$/.exec(time || "");
  if (!m) return time;
  let h = (Number(m[1]) % 12) + (m[3] === "pm" ? 12 : 0);
  let t = h * 60 + Number(m[2]) + mins;
  h = Math.floor(t / 60) % 24;
  return `${h % 12 || 12}:${String(t % 60).padStart(2, "0")}${h >= 12 ? "pm" : "am"}`;
}
export function activity(r) {
  const n = first(r.name);
  const p = pr(r);
  const st = r.status;
  const ev = [];
  const add = (text, who, day, time) => ev.push({ text, meta: `${who} · ${fmt(day)}, ${time}` });
  const sentAt = r.sentAt || TIME.referred;
  add(`You referred ${n}`, "You", r.sent, sentAt);
  add(`We emailed ${n} a consent link`, "Hilora", r.sent, plus(sentAt, 8));
  if (r.resent) add(`We emailed ${n} a new consent link`, "Hilora", r.resent, r.resentAt || TIME.emailed);
  const agreed = ["review", "presented", "interviewing", "hired", "notselected", "notfit"].includes(st);
  if (agreed) {
    add(`${n} agreed to be referred`, "Hilora", r.consent, TIME.agreed);
    add(`We started checking ${p.his} CV and references`, "Hilora", r.consent, TIME.checking);
  }
  if (st === "declined") add(`${n} declined to be referred`, "Hilora", r.consent, TIME.declined);
  if (st === "expired") add("The consent link expired", "Hilora", linkEnds(r), TIME.expired);
  if (st === "withdrawn") add("You withdrew this referral", "You", r.closed || r.consent, TIME.withdrew);
  if (["presented", "interviewing", "hired", "notselected"].includes(st)) {
    add(`${p.His} checks passed`, "Hilora", r.review, TIME.passed);
    add(`We presented ${n} to the client`, "Hilora", r.presented, TIME.presented);
  }
  if (st === "notfit") add(`We couldn’t put ${n} forward after our checks`, "Hilora", r.closed || r.review, TIME.passed);
  if (st === "interviewing") add(`The client invited ${n} to interview`, "Hilora", r.updated && r.updated < r.interviewing ? r.updated : r.presented, TIME.invited);
  if (st === "hired" || st === "notselected") add(`${n} interviewed with the client`, "Hilora", r.interviewing, TIME.interview);
  if (st === "hired") {
    add(`${n} was hired`, "Hilora", r.hired, TIME.hired);
    if (r.paid) add("We paid your bounty", "Hilora", r.paid, TIME.paid);
  }
  if (st === "notselected") add("The client chose someone else", "Hilora", r.closed, TIME.closed);
  const rows = ev.reverse().map((e) => ({ ...e }));
  let next = null;
  if (st === "consent") next = [`Next: ${n} agrees to be referred`, `The link works for ${LINK_DAYS} days`];
  else if (st === "review") next = [`Next: we present ${n} to the client`, "Usually 2 to 3 working days"];
  else if (st === "presented") next = ["Next: the client decides on an interview", "Usually within a week"];
  else if (st === "interviewing") next = ["Next: the client decides", `Interview on ${fmt(r.interviewing)}`];
  else if (st === "hired" && !r.paid) next = started(r) ? ["Next: we pay your bounty", `Due ${fmt(r.due)}`] : [`Next: ${n} starts work`, fmt(r.starts)];
  return { rows, next };
}

/* "3:02pm", for the activity of something done right now */
export function nowTime() {
  return new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();
}
