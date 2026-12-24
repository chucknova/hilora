/**
 * E10 HOME, the employer dashboard (Figma 851:13647): /employer/dashboard.html
 *
 *   E10-01  dashboard                          ?home=e10-01 (Amaka has accepted, company verified)
 *   E0-02a  first visit, with the free month pop-up   ?home=e0-02a (shown once, after the email code)
 *   E10-01a in the free month                  ?home=e10-01a (free-month.js)
 *   E10-03a free month ended, no paid plan     ?home=e10-03a
 *   E10-02  first visit                        ?home=e10-02 (a brand-new account)
 *   E10-03  plan ended, company not verified   ?home=e10-03
 *
 * Nothing here is stored by the dashboard: every line is read from the
 * account through the other flows' exports, so it agrees with their pages.
 *   Hero       name, company; isVerified() (company.js) for the badge;
 *              planNow() / unlocksLeft() (billing.js) for the right-hand side.
 *   Banners    verification (E3-05 declined, E3-03 in review); initPlanBanner()
 *              (E6-06) when the plan has ended.
 *   Needs you  per person, the most pressing of: a reply (their message is the
 *              last thing in the thread), an accepted request with nothing sent
 *              since, an overdue reminder on a shortlist (same rule as E4-01a);
 *              then new matches on saved searches (account "saved" + talent.js
 *              SAVED, like E1-06). A last line counts what's waiting on others:
 *              contact requests (threads in "requested") and interview times sent
 *              ("proposed" in interviews()).
 *   Coming up  booked interviews from today on (interviews()), and the plan's
 *              renewal; the first three by date (the component's rule).
 *   Shortlists the first three of shortlists(), counted like E4-01.
 *
 * First visit (E10-02) is: no shortlists, no conversations and no plan yet
 * (plan.state "none"). Then the greeting says "Welcome," and the shortlist
 * card becomes "Start your first shortlist".
 */
import { SAMPLE, loadAccount, newAccount, saveAccount } from "./account.js";
import { addPicker, esc } from "./shell.js";
import { pickerTo } from "../market/preview.js";
import { isVerified, verification } from "./company.js";
import { PLANS, daysLeft, initPlanBanner, money, openFreeMonth, planNow, unlocksLeft } from "./billing.js";
import { TODAY, clock, day, interviews, threadUrl, threads } from "./messages.js";
import { shortlists } from "./shortlists.js";
import { freeMonthSample } from "./free-month.js";
import { SAVED, personOf } from "./talent.js";

const params = new URLSearchParams(location.search);
const showPicker = () => import.meta.env?.DEV || params.has("preview");
const $ = (s, root = document) => root.querySelector(s);

export const HOME_FRAMES = [
  ["e0-02a", "E0-02a Your first month is free", "/employer/dashboard.html?home=e0-02a"],
  ["e10-01", "E10-01 Dashboard", "/employer/dashboard.html?home=e10-01&e5=e5-03&company=verified"],
  ["e10-01a", "E10-01a In the free month", "/employer/dashboard.html?home=e10-01a&company=verified"],
  ["e10-02", "E10-02 Dashboard · first visit", "/employer/dashboard.html?home=e10-02"],
  ["e10-03", "E10-03 Plan ended, company not verified", "/employer/dashboard.html?home=e10-03&e5=e5-03&company=declined&plan=ended"],
  ["e10-03a", "E10-03a Free month ended", "/employer/dashboard.html?home=e10-03a&company=verified"],
];
const pickedFrame = params.get("home");

/* ?home=<frame>. Runs before the other flows' preview params (main.js), so
   e10-01/e10-03 first put the sample back and then ?e5, ?company and ?plan
   set the rest. e10-02 is a brand-new account: nothing saved, no plan. */
export function applyHomePreview() {
  const frame = params.get("home");
  if (!frame) return;
  const sample = { fresh: undefined, intro: undefined, saved: undefined, team: undefined, mandates: undefined, plan: undefined, unlocks: undefined, shortlists: undefined, threads: undefined, interviews: undefined };
  if (frame === "e10-02" || frame === "e0-02a") {
    newAccount({ company: SAMPLE.company, email: SAMPLE.email, intro: frame === "e0-02a" });
  } else if (frame === "e10-01a" || frame === "e10-03a") saveAccount({ ...sample, ...freeMonthSample({ ended: frame === "e10-03a" }) });
  else saveAccount(sample);
  params.delete("home");
  history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
}

/* ---------- small helpers ---------- */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dateOf = (iso) => new Date(`${iso}T12:00:00`);
const longDate = (iso) => `${dateOf(iso).getDate()} ${MONTHS[dateOf(iso).getMonth()]} ${dateOf(iso).getFullYear()}`;
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const avatar = (p) => p?.photo
  ? `<img class="em-dh-av" src="${esc(p.photo)}" width="40" height="40" alt="" />`
  : `<span class="em-dh-av" aria-hidden="true"><img src="/assets/employer/home/person.svg" width="20" height="20" alt="" /></span>`;
/* E4-01a's rule: a reminder on someone still in the running, dated before today */
/* saved 5 days ago or more and still not contacted: { id, added } */
const daysSince = (iso) => Math.round((dateOf(TODAY) - dateOf(iso)) / 864e5);
const waitingOnYou = (e) => e.stage === "shortlisted" && e.added && daysSince(e.added) >= 5;
const overdue = (e) => e.stage !== "notfit" && e.reminder && e.reminder < TODAY;

function greeting(first) {
  if (first) return "Welcome,";
  const h = new Date().getHours();
  return h < 12 ? "Good morning," : h < 17 ? "Good afternoon," : "Good evening,";
}

export function initHome() {
  const acc = loadAccount();
  const plan = planNow();
  const lists = shortlists();
  const ts = threads();
  const ivs = Object.entries(interviews()).map(([id, iv]) => ({ id, ...iv }));
  const noPlan = plan.state === "none";
  const ended = plan.state === "ended";
  const first = !lists.length && !ts.length && noPlan;
  const p = PLANS[plan.id] || PLANS.growth;
  const cur = plan.currency === "usd" ? "usd" : "ngn";

  /* ---------- banners: E3-05 / E3-03, then E6-06 ---------- */
  const v = verification();
  const vSlot = $("[data-home-verify]");
  if (v.state === "declined")
    vSlot.outerHTML = `<div class="em-vb em-vb--declined" role="status">
      <span class="em-vb__icon em-vb__icon--bad" aria-hidden="true">!</span>
      <div class="em-vb__text"><p class="em-vb__title">We couldn’t verify your company.</p><p class="em-vb__reason">${esc(v.reason || "Check your company details and send them again.")}</p></div>
      <a href="/employer/verify-company.html" class="em-vb__fix">Fix and resubmit</a>
    </div>`;
  else if (v.state === "review")
    vSlot.outerHTML = `<div class="em-vb em-vb--review" role="status">
      <img class="em-vb__icon" src="/assets/employer/v/clock.svg" width="36" height="36" alt="" />
      <div class="em-vb__text"><p class="em-vb__title">Your company is in review. We’ll email you when it’s done.</p><p>You can keep browsing. Messaging and shortlists open once we’ve approved it.</p></div>
    </div>`;
  else vSlot.remove();
  initPlanBanner();
  const banners = $("[data-home-banners]");
  banners.hidden = !banners.querySelector(".em-vb");

  /* ---------- hero ---------- */
  const full = acc.fullName || (acc.name === "Folake" ? "Folake Okafor" : acc.name) || acc.email;
  const left = unlocksLeft();
  const side = noPlan
    ? { pill: "First month free", note: `Try Starter, then ${money(PLANS.starter[cur], cur)} a month. Cancel any time.`, href: "/employer/confirm-plan.html?plan=starter", link: "Start free month" }
    : ended && plan.trial
      ? { pill: `${plural(left, "contact unlock")} left`, note: `${p.name} ended ${longDate(plan.ended)}`, href: "/employer/plans.html", link: "Choose a plan" }
    : ended
      ? { pill: `${plural(left, "contact unlock")} left`, note: `${p.name} plan ended ${longDate(plan.ended)}`, href: `/employer/confirm-plan.html?plan=${encodeURIComponent(plan.id)}${cur === "usd" ? "&currency=usd" : ""}`, link: "Renew plan" }
      : plan.trial
        ? { pill: `${plural(daysLeft(plan), "day")} left`, note: `Free on ${p.name} until ${longDate(plan.renews)}, then ${money(p[cur], cur)} a month`, href: "/employer/billing.html", link: "View billing" }
      : { pill: `${plural(left, "contact unlock")} left`, note: `${p.name} plan renews ${longDate(plan.renews)}`, href: "/employer/billing.html", link: "View billing" };
  $("[data-home-hero]").innerHTML = `
    <div class="em-dh-hero__photo">
      <span class="em-dh-hero__letters" aria-hidden="true">${esc(initials(full))}</span>
      ${isVerified() ? `<img class="em-dh-hero__badge" src="/assets/employer/home/verified-badge.svg" width="34" height="34" alt="Verified company" />` : ""}
    </div>
    <div class="em-dh-hero__who">
      <p class="em-dh-hero__hello">${greeting(first)}</p>
      <div class="em-dh-hero__name-wrap">
        <p class="em-dh-hero__name" id="em-dh-name">${esc(full)}</p>
        <p class="em-dh-hero__line">${[acc.title ?? "Head of HR", acc.company].filter(Boolean).map(esc).join(" · ")}</p>
      </div>
    </div>
    <div class="em-dh-hero__actions">
      <p class="em-dh-hero__pill">${esc(side.pill)}</p>
      <p class="em-dh-hero__note">${esc(side.note)}</p>
      <a class="em-dh-hero__link" href="${esc(side.href)}">${esc(side.link)}</a>
    </div>`;

  /* ---------- Needs you ---------- */
  const rank = { saved: -1, reminder: 0, accepted: 1, replied: 2 };
  const best = new Map(); /* person id -> { kind, sub, href } (the most pressing one) */
  const put = (id, kind, sub, href) => {
    const had = best.get(id);
    if (!had || rank[kind] > rank[had.kind]) best.set(id, { id, kind, sub, href });
  };
  lists.forEach((l) => l.people.filter(overdue).forEach((e) =>
    put(e.id, "reminder", `Reminder was due ${day(e.reminder)}`, `/employer/shortlist.html?id=${encodeURIComponent(l.id)}&person=${encodeURIComponent(e.id)}`)));
  lists.forEach((l) => l.people.filter(waitingOnYou).forEach((e) =>
    put(e.id, "saved", `Shortlisted ${daysSince(e.added)} days ago`, `/employer/shortlist.html?id=${encodeURIComponent(l.id)}&person=${encodeURIComponent(e.id)}`)));
  ts.forEach((t) => {
    const last = t.items[t.items.length - 1];
    if (!last) return;
    if (last.t === "accepted") put(t.id, "accepted", "Accepted your request", threadUrl(t.id));
    else if (last.t === "msg" && !last.me) put(t.id, "replied", `Replied: “${last.text}”`, threadUrl(t.id));
  });
  const rows = [...best.values()].filter((r) => personOf(r.id)).sort((a, b) => rank[a.kind] - rank[b.kind]);

  const saved = [...(acc.saved || []), ...(acc.fresh ? [] : SAVED)].filter((s) => s.fresh > 0);
  const matches = saved.reduce((n, s) => n + s.fresh, 0);

  const row = (icon, title, sub, href, label) => `<li class="em-dh-need">
      ${icon}
      <div class="em-dh-need__text"><p class="em-dh-need__name">${title}</p><p class="em-dh-need__sub">${sub}</p></div>
      <a class="em-dh-need__go" href="${esc(href)}">View<span class="sr-only"> ${esc(label)}</span></a>
    </li>`;
  const items = rows.map((r) => {
    const person = personOf(r.id);
    return row(avatar(person), esc(person.name), esc(r.sub), r.href, `${person.name}: ${r.sub}`);
  });
  if (matches)
    items.push(row(
      `<span class="em-dh-av" aria-hidden="true"><img src="/assets/employer/s/q-search.svg" width="20" height="20" alt="" /></span>`,
      `${plural(matches, "new match", "new matches")}`,
      esc(saved.length === 1 ? `For “${saved[0].name}”` : `For “${saved[0].name}” and ${plural(saved.length - 1, "more search", "more searches")}`),
      saved.length === 1 ? saved[0].url : "/employer/saved-searches.html",
      saved.length === 1 ? `new matches for ${saved[0].name}` : "new matches on your saved searches",
    ));

  /* waiting on others: contact requests not answered yet, interview times not picked yet */
  const requests = ts.filter((t) => t.state === "requested").length;
  const times = ivs.filter((x) => x.state === "proposed").length;
  const waiting = [
    requests ? `<a href="/employer/messages.html">${plural(requests, "contact request")}</a>` : "",
    times ? `<a href="/employer/interviews.html">${plural(times, "set", "sets")} of interview times</a>` : "",
  ].filter(Boolean);
  const waitLine = waiting.length ? `<p class="em-dh-wait">Waiting for a reply: ${waiting.join('<span aria-hidden="true"> · </span><span class="sr-only">, </span>')}</p>` : "";

  $("[data-home-needs]").innerHTML = items.length
    ? `<div class="em-dh-card em-dh-needs"><ul class="em-dh-needs__list" role="list" aria-labelledby="em-dh-needs">${items.join("")}</ul>${waitLine}</div>`
    : `<div class="em-dh-card em-dh-set">
        <span class="em-dh-set__icon" aria-hidden="true"><img src="/assets/employer/home/bell.svg" width="26" height="26" alt="" /></span>
        <div class="em-dh-set__copy"><p class="em-dh-set__title">You’re all set for now</p><p class="em-dh-set__text">Replies, accepted requests and reminders show up here.</p>${waitLine}</div>
      </div>`;

  /* ---------- Coming up ---------- */
  const FORMAT = { video: "video call", phone: "phone call", person: "in person" };
  const upcoming = ivs
    .filter((x) => x.state === "booked" && x.date >= TODAY)
    .map((x) => {
      const person = personOf(x.id);
      return { date: x.date, at: x.start, title: `Interview with ${person?.name || x.name}`, text: `${clock(x.start)} · ${FORMAT[x.format] || "video call"}`, href: person ? threadUrl(x.id) : "/employer/interviews.html" };
    });
  if (!noPlan && !ended && plan.renews) {
    const how = plan.method === "card" ? "on your card" : plan.method === "ussd" ? "by USSD" : "by bank transfer";
    upcoming.push({ date: plan.renews, at: "", title: plan.trial ? `First ${p.name} payment` : `${p.name} plan renews`, text: p[cur] ? `${money(p[cur], cur)} ${how}` : "Your plan renews", href: "/employer/billing.html" });
  }
  upcoming.sort((a, b) => `${a.date}T${a.at}`.localeCompare(`${b.date}T${b.at}`));
  const top = upcoming.slice(0, 3);
  const up = $("[data-home-up]");
  up.classList.toggle("is-empty", !top.length);
  up.innerHTML = top.length
    ? `<div class="em-dh-up__head"><h2 class="em-dh-up__title" id="em-dh-up">Coming up</h2><a class="em-dh-up__all" href="/employer/interviews.html">See all<span class="sr-only"> interviews</span></a></div>
       <ul class="em-dh-up__list" role="list">${top.map((x, i) => {
         const d = dateOf(x.date);
         return `<li class="em-dh-up__item">
            <span class="em-dh-date${i ? " is-later" : ""}" aria-hidden="true"><span>${MONTHS[d.getMonth()].toUpperCase()}</span><strong>${d.getDate()}</strong></span>
            <div class="em-dh-up__copy"><a class="em-dh-up__name" href="${esc(x.href)}"><span class="sr-only">${esc(day(x.date))}: </span>${esc(x.title)}</a><p class="em-dh-up__text">${esc(x.text)}</p></div>
          </li>`;
       }).join("")}</ul>`
    : `<h2 class="em-dh-up__title" id="em-dh-up">Coming up</h2>
       <div class="em-dh-up__none">
         <span class="em-dh-up__none-icon" aria-hidden="true"><img src="/assets/employer/home/cal.svg" width="26" height="26" alt="" /></span>
         <p class="em-dh-up__none-title">Nothing scheduled</p>
         <p class="em-dh-up__none-text">Interviews you book show here.</p>
       </div>`;

  /* ---------- Shortlists (E4-01's rows) ---------- */
  const cols = $("[data-home-cols]");
  cols.classList.toggle("is-first", !lists.length);
  $("[data-home-lists]").innerHTML = lists.length
    ? `<div class="em-dh-lists__head"><h2 class="em-dh-h" id="em-dh-lists">Shortlists</h2><a class="em-dh-lists__all" href="/employer/shortlists.html">See all<span class="sr-only"> shortlists</span></a></div>
       <ul class="em-sl" role="list" aria-labelledby="em-dh-lists">${lists.slice(0, 3).map((l) => {
         const people = l.people.filter((e) => e.stage !== "notfit");
         const n = people.length;
         const moving = people.some((e) => e.stage !== "shortlisted");
         const faces = Math.min(n, 4);
         const more = n - faces;
         return `<li class="em-sl__row">
            <div class="em-sl__copy">
              <h3 class="em-sl__name"><a href="/employer/shortlist.html?id=${encodeURIComponent(l.id)}">${esc(l.name)}</a></h3>
              <p class="em-sl__count">${plural(n, "candidate")}${moving || !n ? "" : " shortlisted"}</p>
            </div>
            <span class="em-sl__faces" aria-hidden="true">${'<span class="em-sl__face"><img src="/assets/employer/sl/person.svg" width="17" height="17" alt="" /></span>'.repeat(faces)}${more > 0 ? `<span class="em-sl__face em-sl__face--more">+${more}</span>` : ""}</span>
            <img class="em-sl__chev" src="/assets/employer/sl/right.svg" width="22" height="22" alt="" />
          </li>`;
       }).join("")}</ul>`
    : `<section class="em-dh-card em-dh-start" aria-labelledby="em-dh-start">
        <div class="em-dh-start__copy">
          <div class="em-dh-start__text">
            <h2 class="em-dh-start__title" id="em-dh-start">Start your first shortlist</h2>
            <p>Save people from search, one shortlist per role. Then follow each person from shortlisted to hired.</p>
          </div>
          <div class="em-dh-start__btns">
            <a class="em-btn" href="/employer/search.html">Search talent</a>
            <a class="em-btn em-btn--ghost" href="/employer/shortlists.html?new">New shortlist</a>
          </div>
        </div>
        <div class="em-dh-start__pic" aria-hidden="true">
          <span class="em-dh-sample" style="width: 242px"><img src="/assets/employer/home/avatar.svg" width="32" height="32" alt="" /><i><b style="width: 84px"></b><b style="width: 54px"></b></i><em>Shortlisted</em></span>
          <span class="em-dh-sample"><img src="/assets/employer/home/avatar.svg" width="32" height="32" alt="" /><i><b style="width: 67px"></b><b style="width: 43px"></b></i><em class="is-req">Contact requested</em></span>
          <span class="em-dh-sample" style="width: 249px"><img src="/assets/employer/home/avatar.svg" width="32" height="32" alt="" /><i><b style="width: 77px"></b><b style="width: 50px"></b></i><em class="is-int">Interviewing</em></span>
        </div>
      </section>`;

  if (showPicker()) {
    const now = pickedFrame || (first ? "e10-02" : ended && plan.trial ? "e10-03a" : ended || v.state === "declined" ? "e10-03" : plan.trial ? "e10-01a" : "e10-01");
    addPicker(HOME_FRAMES, now);
  }

  /* E0-02a: once, straight after the email code */
  if (acc.intro) {
    saveAccount({ intro: false });
    pickerTo(openFreeMonth($("[data-home-hero] .em-dh-hero__link")));
  }
}
