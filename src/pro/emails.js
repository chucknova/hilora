/**
 * F11 EMAILS AND TEXTS (professional/emails.html?m=1..12), Figma
 * "Professional · F11", section 4628:16146. A mock of the inbox view, like
 * F4's referee email (the rf-mail styles in reference.css).
 *
 * The facts follow the rest of the prototype, not Figma's leftovers:
 * the referees and credential from F2 (or Amaka's sample), F5's payment
 * (paid Mon 16 Dec 2024), the Lagos Free Zone interview time Amaka picked
 * (2024 weekdays: 18 Dec is a Wednesday) and the F9 boost (ends Sun 22 Dec,
 * the requests that came in). Each button opens the matching screen through
 * the dashboard's preview states; "Add to calendar" stays parked as in F7.
 * The texts Figma mentions ("We've also sent it by text") aren't designed.
 */
import { loadPro } from "./account.js";
import { esc } from "./profile.js";
import { feeBasis, PAY_REF, SAMPLE_REFS } from "./dash-data.js";
import { PENDING, SLOTS, slotOf, boostDays, boostRequests, dayName, person, mainCred } from "./home-data.js";

const $ = (s, root = document) => root.querySelector(s);
const FOOT = "You’re getting this because you have a Hilora account.";
const go = (state) => `/professional/dashboard.html?state=${state}`;

function emails(pro) {
  const me = person(pro);
  const hi = `Hi ${me.first},`;
  const refs = pro.profile?.refs?.filter((r) => r?.name).length === 2 ? pro.profile.refs : SAMPLE_REFS;
  const [r1, r2] = refs.map((r) => r.name);
  const [f1, f2] = [r1, r2].map((n) => n.split(/\s+/)[0]);
  const cred = mainCred(pro); /* null: a role with no licence */
  const credNumber = me.P.creds?.[cred]?.number || "ICAN/2019/045812";
  const phone = String(pro.phone || "0803 555 0117").replace(/\D/g, "");
  const masked = phone.length === 11 ? `${phone.slice(0, 4)} ••• ${phone.slice(7)}` : "0803 ••• 0117";
  const okafor = PENDING.find((r) => r.id === "okafor");
  const slot = slotOf(pro.home) || SLOTS[0];
  const boost = pro.home?.boost || { start: 1216.08 };
  const { to } = boostDays(boost);
  const boosted = boostRequests({ stage: "requests", ...pro.home, boost }).length;

  return [
    { id: 1, subject: "Your Hilora code", title: "Enter this code to confirm your email and phone", body: [hi, "The code expires in 10 minutes."], code: "482 917", after: [`We’ve also sent it by text to ${masked}.`], foot: "Didn’t ask for this? You can ignore it. Nobody can sign in without the code." },
    { id: 2, subject: "We’ve emailed your referees", title: "We’ve emailed your referees", body: [hi, `Thanks for submitting your profile. ${r1} and ${r2} each have a short reference form to fill in. Most people reply within 3 days.`, "You don’t need to do anything right now. We’ll email you as each one replies."], button: ["See your progress", go("asked")] },
    { id: 3, subject: `${f1} replied. We’re waiting for ${f2}`, title: `${f1} replied. We’re waiting for ${f2}`, body: [hi, `${r1} has completed your reference. ${r2} still needs to reply. You don’t need to do anything yet.`, "For privacy, you won’t see what referees write."], button: ["See your progress", go("one")] },
    { id: 4, subject: "Add another referee to continue", title: "Add another referee to continue", body: [hi, `We’ve reminded ${r2} twice but haven’t heard back, so the link has expired.`, "Add someone else who managed you or worked closely with you and we’ll carry on straight away."], button: ["Add another referee", go("expired")] },
    { id: 5, subject: `Upload a clearer copy of your ${cred || "degree"} certificate`, title: `Upload a clearer copy of your ${cred || "degree"} certificate`, body: [hi, `Our team is reviewing your profile and can’t read the one you sent. A ${cred ? "current membership letter" : "statement of result"} also works.`, "Your review is paused until you upload it."], button: ["Upload it now", go("more")] },
    { id: 6, subject: "You’re approved. Pay ₦50,000 to go live", title: "You’re approved. Pay ₦50,000 to go live", body: [hi, "Your profile is verified. This is a one-off registration fee. Employers can find you as soon as you pay."], rows: [["Fee", "₦50,000, paid once"], ["Based on", feeBasis(pro.profile).replace(/^Based on y/, "Y")]], button: ["Pay and go live", go("approved")] },
    { id: 7, subject: `Not approved. Correct your ${cred || "degree"} details and resubmit`, title: `Not approved. Correct your ${cred || "degree"} details and resubmit`, body: [hi, cred ? `${cred} couldn’t confirm membership number ${credNumber}. It may have been entered wrongly, or the membership may have lapsed.` : "Your school couldn’t find your degree under the name and year you gave.", `You haven’t been charged. ${cred ? "Correct the number or upload proof your membership is current" : "Correct the details or upload a clearer certificate"}, and send your profile back to us.`], button: ["Fix and resubmit", go("declined")] },
    { id: 8, subject: "Your Hilora profile is live", title: "Your profile is live", body: [hi, "Thanks for your payment. Employers can now find you in search."], rows: [["Paid", "₦50,000"], ["Reference", PAY_REF], ["Date", "16 December 2024"]], button: ["Go to your dashboard", go("home-new")], foot: "Your receipt is attached as a PDF." },
    { id: 9, subject: `${okafor.company} wants to contact you: accept or decline`, title: `Accept or decline the request from ${okafor.company}`, body: [hi, `${okafor.from}, would like to talk to you about a ${okafor.role} role in ${okafor.where.split(",")[0]}.`], quote: `“${okafor.note.split(", especially")[0]}…”`, after: ["Your phone and email stay hidden unless you accept."], button: ["See the request", go("req-detail")], foot: "We’ve also sent you a text. Requests close after 5 days." },
    { id: 10, subject: `Interview confirmed: Lagos Free Zone, ${slot.day}`, title: "Your interview with Lagos Free Zone is booked", body: [hi, "You’re meeting Emeka Nwosu from Lagos Free Zone about the Head of Reporting role."], rows: [["When", `${slot.long}, ${slot.start}`], ["Length", "45 minutes"], ["Where", "Video call (link in the invite)"]], button: ["Add to calendar", null], foot: "The calendar file is attached." },
    { id: 11, subject: `Renew your ${cred ? `${cred} membership` : "certificate"}: it expires in 30 days`, title: `Renew your ${cred ? `${cred} membership` : "certificate"} before 31 December`, body: [hi, `Your ${cred ? `${cred} membership` : "certificate"} expires on 31 December. Upload your renewal so your credentials stay verified.`], button: ["Upload renewal", go("edit-expiring")] },
    { id: 12, subject: "Your boost ends tomorrow", title: "Your boost ends tomorrow", body: [hi, `Your 7-day boost ends tomorrow, ${dayName(to)} ${to} December. So far it’s brought in ${boosted} contact ${boosted === 1 ? "request" : "requests"}.`, "It won’t renew by itself."], button: ["See your boost", go("boost-on")] },
  ];
}

export function initEmails() {
  const pro = loadPro();
  const list = emails(pro);
  const params = new URLSearchParams(location.search);
  const n = Math.min(Math.max(parseInt(params.get("m"), 10) || 1, 1), list.length);
  const m = list[n - 1];
  const to = pro.email || "amaka.obi@gmail.com";

  document.title = `Email: ${m.subject} · Hilora`;
  $("[data-mail-subject]").textContent = `Subject: ${m.subject}`;
  $("[data-mail-to]").textContent = `From Hilora <hello@hilora.ng>  ·  To ${to}`;
  const p = (t) => `<p>${esc(t)}</p>`;
  $("[data-mail-card]").innerHTML = [
    `<img class="rf-mail__logo" src="/assets/hilora-logo.svg" width="130" height="42" alt="Hilora Staffing Solutions" />`,
    `<h2 class="rf-mail__title">${esc(m.title)}</h2>`,
    ...m.body.map(p),
    m.code ? `<p class="em-code" aria-label="Code ${esc(m.code.replace(/\s/g, ""))}">${esc(m.code)}</p>` : "",
    m.quote ? `<blockquote class="em-quote">${esc(m.quote)}</blockquote>` : "",
    ...(m.after || []).map(p),
    m.rows ? `<dl class="em-rows">${m.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : "",
    m.button ? `<a class="rf-mail__btn" href="${m.button[1] || "#"}"${m.button[1] ? "" : " data-parked"}>${esc(m.button[0])}</a>` : "",
    `<hr />`,
    `<p class="rf-mail__foot">${esc(m.foot || FOOT)}</p>`,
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
    const box = document.createElement("label");
    box.className = "bz-picker";
    box.innerHTML = `Preview state<select>${list.map((e) => `<option value="${e.id}"${e.id === n ? " selected" : ""}>P11-${String(e.id).padStart(2, "0")} ${esc(e.subject)}</option>`).join("")}</select>`;
    box.querySelector("select").addEventListener("change", (e) => (location.href = link(e.target.value)));
    document.body.append(box);
  }
}
