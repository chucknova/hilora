/**
 * E9 EMAILS (employer/emails.html?m=1..15), Figma "Employer · E9", section
 * 851:13313: E9-01 to E9-12, then the scout mandate emails E11-08 to E11-10.
 * A mock of the inbox view, built like the professional side's
 * professional/emails.html (src/pro/emails.js): same layout, same parts
 * (code box, detail rows, one button, footer), styles in em-emails.css.
 *
 * Facts follow the employer sample: Okafor Logistics (Folake), Amaka Obi,
 * Hauwa Musa in the Finance Director shortlist, the saved search
 * "Mid-level accountants in Lagos", the Growth plan (paid 10 Dec 2026,
 * renews 10 Jan 2027). Weekdays are worked out for the real dates
 * (Fri 18 Dec 2026, so E9-06's "Thu 18 Dec" becomes Fri).
 * Each button opens the matching employer page; pages still being built
 * use their planned paths. "Add to calendar" and "Download invoice" are
 * files, not pages, so they stay parked.
 */
import { loadAccount } from "./account.js";
import { addPicker, esc } from "./shell.js";

const $ = (s, root = document) => root.querySelector(s);
const FOOT = "You’re getting this because you have a Hilora employer account.";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* "Fri 18 Dec" for a 2026 date, with the year when it isn't 2026 */
function day(iso, weekday = true) {
  const d = new Date(`${iso}T12:00:00`);
  return `${weekday ? `${DAYS[d.getDay()]} ` : ""}${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear() !== 2026 ? ` ${d.getFullYear()}` : ""}`;
}

const INTERVIEW = "2026-12-18";
const RENEWS = "2027-01-10";
const PAID = "2026-12-10";
const MANDATE_CLOSES = "2026-12-18";
const PRICE = "₦180,000";
const BOUNTY = "₦600,000";

function emails(acc) {
  const first = String(acc.name || "Folake").split(/\s+/)[0];
  const full = /\s/.test(acc.name || "") ? acc.name : first === "Folake" ? "Folake Okafor" : first;
  const company = acc.company || "Okafor Logistics";
  const hi = `Hi ${first},`;
  const cac = acc.verification?.fields?.cac || "RC 1482930";
  const renew = day(RENEWS, false);

  return [
    { key: "E9-01", subject: "Your Hilora code", title: "Your code is 482 917", body: [hi, "Use this code to confirm your business email. It expires in 10 minutes."], code: "482 917", after: ["Enter it on the Hilora page to start browsing."], foot: "Didn’t ask for this? You can ignore it. Nobody can sign in without the code." },
    { key: "E9-02", subject: `${company} is verified`, title: "Your company is verified", body: [hi, "You can now message professionals, shortlist them and run hiring projects."], rows: [["Company", `${company} Ltd`], ["CAC number", cac]], button: ["Start browsing", "/employer/search.html?company=verified"] },
    { key: "E9-03", subject: "We couldn’t verify your company", title: "We couldn’t verify your company", body: [hi, "The CAC number doesn’t match the company name. Check it and send it again. You can keep browsing in the meantime."], button: ["Fix and resubmit", "/employer/verify-company.html?company=declined"] },
    { key: "E9-04", subject: "Amaka Obi accepted your request", title: "Amaka accepted your request", body: [hi, "Her phone, email and salary expectation are now shown on her profile. You can message her and propose interview times."], rows: [["Role", "Finance Director"], ["Contact details", "Shown"]], button: ["Open conversation", "/employer/messages.html"] },
    { key: "E9-05", subject: "Amaka Obi isn’t taking new roles right now", title: "Amaka isn’t taking new roles right now", body: [hi, "Your request is closed. You can look for other verified professionals."], button: ["Search talent", "/employer/search.html"] },
    { key: "E9-06", subject: `Interview confirmed: Amaka Obi, ${day(INTERVIEW)}`, title: "Interview confirmed", body: [hi, "Amaka picked a time. We’ve sent you both a calendar invite with the video link."], rows: [["When", `${day(INTERVIEW)}, 10:00 to 10:45am`], ["Format", "Video call"]], button: ["Add to calendar", null] },
    { key: "E9-07", subject: "Your Growth plan renews in 30 days", title: "Your plan renews in 30 days", body: [hi, `We’ll charge your card on Paystack on ${renew}. Change or cancel your plan before then if you need to.`], rows: [["Plan", "Growth"], ["Amount", PRICE]], button: ["View billing", "/employer/billing.html"] },
    { key: "E9-08", subject: "Your Growth plan renews in 7 days", title: "Your plan renews in 7 days", body: [hi, `We’ll charge your card on Paystack on ${renew}. Change or cancel your plan before then if you need to.`], rows: [["Plan", "Growth"], ["Amount", PRICE]], button: ["View billing", "/employer/billing.html"] },
    { key: "E9-09", subject: "Your Hilora receipt for December", title: "Thanks, we’ve got your payment", body: [hi, `Your Growth plan is active until ${renew}.`], rows: [["Amount", PRICE], ["Paid", day(PAID, false) + " 2026"]], button: ["Download invoice", null] },
    { key: "E9-10", subject: "Follow up with Hauwa Musa today", title: "A reminder is due today", body: [hi, "You asked us to remind you to follow up with Hauwa Musa on your Finance Director project."], rows: [["Project", "Finance Director"], ["Stage", "In conversation"]], button: ["Open board", "/employer/shortlist.html?id=finance-director"] },
    { key: "E9-11", to: `chidi@${(acc.email || "").split("@")[1] || "okaforlogistics.ng"}`, subject: `${first} invited you to ${company}`, title: `Join ${company} on Hilora`, body: ["Hi Chidi,", `${full} has invited you to search and contact verified professionals for ${company}.`], rows: [["Role", "Recruiter"], ["Invited by", full]], button: [`Join ${company}`, "/employer/accept-invite.html"], foot: `You’re getting this because ${full} invited you to ${company}’s Hilora account.` },
    { key: "E9-12", subject: "4 new matches for Mid-level accountants in Lagos", title: "4 new profiles match your search", body: [hi, "Four verified accountants went live since Monday that match your saved search."], rows: [["Search", "Accountant · Mid level · Lagos"], ["New profiles", "4"]], button: ["See new profiles", "/employer/search.html"], foot: "You’re getting this because you saved this search. Change alerts in Saved searches." },
    { key: "E11-08", subject: "Your Finance Director mandate is live", title: "Your mandate is live", body: [hi, "HR scouts can now refer people for Finance Director. They see “Listed logistics company”, never your name."], rows: [["Bounty on hire", BOUNTY], ["Closes", day(MANDATE_CLOSES)]], button: ["View mandate", "/employer/mandates.html"] },
    { key: "E11-09", subject: "Your mandate needs a small change", title: "Your mandate needs a change", body: [hi, "Scouts could guess who you are from “the largest logistics firm in Apapa”. Change that line and send it again."], button: ["Edit mandate", "/employer/mandates.html"] },
    { key: "E11-10", subject: "A scout referred someone for Finance Director", title: "Halima Yusuf is in your shortlist", body: [hi, "She agreed to be referred and we’ve checked her details. You’ll find her in your Finance Director shortlist, tagged “Referred by a scout”."], rows: [["Mandate", "Finance Director"], ["Bounty if hired", BOUNTY]], button: ["View shortlist", "/employer/shortlist.html?id=finance-director"] },
  ];
}

export function initEmails() {
  const acc = loadAccount();
  const list = emails(acc);
  const params = new URLSearchParams(location.search);
  const n = Math.min(Math.max(parseInt(params.get("m"), 10) || 1, 1), list.length);
  const m = list[n - 1];

  document.title = `Email: ${m.subject} · Hilora`;
  $("[data-mail-subject]").textContent = `Subject: ${m.subject}`;
  $("[data-mail-to]").textContent = `From Hilora <hello@hilora.ng>  ·  To ${m.to || acc.email}`;
  const p = (t) => `<p>${esc(t)}</p>`;
  $("[data-mail-card]").innerHTML = [
    `<img class="em-mail__logo" src="/assets/hilora-logo.svg" width="130" height="42" alt="Hilora Staffing Solutions" />`,
    `<h2 class="em-mail__title">${esc(m.title)}</h2>`,
    ...m.body.map(p),
    m.code ? `<p class="em-mail__code" aria-label="Code ${esc(m.code.replace(/\s/g, ""))}">${esc(m.code)}</p>` : "",
    ...(m.after || []).map(p),
    m.rows ? `<dl class="em-mail__rows">${m.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : "",
    m.button ? `<a class="em-mail__btn" href="${m.button[1] || "#"}"${m.button[1] ? "" : " data-parked"}>${esc(m.button[0])}</a>` : "",
    `<hr />`,
    `<p class="em-mail__foot">${esc(m.foot || FOOT)}</p>`,
  ].join("");
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());

  /* previous / next, and the preview picker */
  const link = (k) => `${location.pathname}?m=${k}`;
  const prev = $("[data-mail-prev]");
  const next = $("[data-mail-next]");
  $("[data-mail-count]").textContent = `Email ${n} of ${list.length}`;
  if (n > 1) prev.href = link(n - 1);
  else prev.hidden = true;
  if (n < list.length) next.href = link(n + 1);
  else next.hidden = true;

  if (import.meta.env?.DEV || params.has("preview")) {
    addPicker(list.map((e, i) => [String(i + 1), `${e.key} ${e.subject}`, link(i + 1)]), String(n));
  }
}
