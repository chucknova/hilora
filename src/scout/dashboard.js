/**
 * S0 DASHBOARD (Figma section 6760:6991)
 *
 *   S0-01  in review       ?scout=review    banner, empty referrals, checklist 1 of 3
 *   S0-02  approved        ?scout=approved  green banner (closes), 4 new mandates
 *   S0-02a ready to scout  ?scout=ready     checklist 3 of 3, "Browse mandates"
 *   S0-03  not approved    ?scout=declined  red banner, "Fix and resubmit"
 *   S0-04  dashboard       ?scout=referred  needs your attention, coming up
 *                          (?scout=active: the same without Chinedu's referral)
 * Nothing is stored here except closing the S0-02 banner (account key `welcomed`).
 */
import { loadAccount, saveAccount, status, referrals, checklist } from "./account.js";
import { MANDATES, TODAY } from "./data.js";
import { isLive, bountyOf, roleOf, linkEnds, started } from "./referral-model.js";
import { esc, addPicker, showPicker, fmt, addDays, addWorkingDays, naira, first, monthOf, dayOf, mandates } from "./shell.js";

export const DASH_FRAMES = [
  ["review", "S0-01 Dashboard · in review", "/scout/dashboard.html?scout=review"],
  ["approved", "S0-02 Dashboard · approved", "/scout/dashboard.html?scout=approved"],
  ["ready", "S0-02a Dashboard · ready to scout", "/scout/dashboard.html?scout=ready"],
  ["declined", "S0-03 Dashboard · not approved", "/scout/dashboard.html?scout=declined"],
  ["referred", "S0-04 Dashboard", "/scout/dashboard.html?scout=referred"],
  ["active", "S0-04 Dashboard · before Chinedu", "/scout/dashboard.html?scout=active"],
];

const ICON = {
  brief: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.3 17.5c-.4 0-.8-.2-1.1-.5-.4-.3-.5-.7-.5-1.2V6.7c0-.5.1-.9.5-1.2.3-.3.7-.5 1.1-.5h3.4V3.3c0-.4.1-.8.5-1.1.3-.4.7-.5 1.1-.5h3.4c.4 0 .8.1 1.1.5.4.3.5.7.5 1.1V5h3.4c.4 0 .8.2 1.1.5.4.3.5.7.5 1.2v9.1c0 .5-.1.9-.5 1.2-.3.3-.7.5-1.1.5zm0-1.7h13.4V6.7H3.3zm5-10.8h3.4V3.3H8.3z" /></svg>',
  referral: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15 11.7V9.2h-2.5V7.5H15V5h1.7v2.5h2.5v1.7h-2.5v2.5zM7.5 10a3.2 3.2 0 0 1-2.4-1 3.2 3.2 0 0 1-1-2.4c0-.9.4-1.7 1-2.3a3.2 3.2 0 0 1 2.4-1c.9 0 1.7.3 2.3 1 .7.6 1 1.4 1 2.3 0 1-.3 1.8-1 2.4a3.2 3.2 0 0 1-2.3 1zM.8 16.7v-2.4c0-.4.1-.9.4-1.3.2-.4.6-.7 1-.9a12.4 12.4 0 0 1 10.6 0c.4.2.8.5 1 .9.3.4.4.9.4 1.3v2.4zm1.7-1.7h10v-.7l-.1-.4-.3-.3a10.7 10.7 0 0 0-9.2 0l-.3.3-.1.4zm5-6.7c.4 0 .8-.1 1.1-.5.4-.3.5-.7.5-1.2s-.1-.8-.5-1.1a1.6 1.6 0 0 0-1.1-.5c-.5 0-.9.1-1.2.5-.3.3-.5.7-.5 1.1 0 .5.2.9.5 1.2.3.4.7.5 1.2.5z" /></svg>',
  earn: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11.7 10.8a2.4 2.4 0 0 1-1.8-.7 2.4 2.4 0 0 1-.7-1.8c0-.7.2-1.3.7-1.8s1.1-.7 1.8-.7 1.3.2 1.8.7.7 1.1.7 1.8-.2 1.3-.7 1.8-1.1.7-1.8.7zM5.8 13.3c-.4 0-.8-.1-1.1-.5a1.6 1.6 0 0 1-.5-1.1V5c0-.5.2-.9.5-1.2.3-.3.7-.5 1.1-.5h11.7c.5 0 .9.2 1.2.5.3.3.5.7.5 1.2v6.7c0 .4-.2.8-.5 1.1-.3.4-.7.5-1.2.5zm1.7-1.6h8.3c0-.5.2-.9.5-1.2.3-.3.7-.5 1.2-.5V6.7c-.5 0-.9-.2-1.2-.5a1.6 1.6 0 0 1-.5-1.2H7.5c0 .5-.2.9-.5 1.2-.3.3-.7.5-1.2.5V10c.5 0 .9.2 1.2.5.3.3.5.7.5 1.2zm8.3 5H2.5c-.5 0-.9-.2-1.2-.5a1.6 1.6 0 0 1-.5-1.2V6.7h1.7V15h13.3z" /></svg>',
  done: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 18.3a8.3 8.3 0 1 1 0-16.6 8.3 8.3 0 0 1 0 16.6zm0-1.6a6.7 6.7 0 1 0 0-13.4 6.7 6.7 0 0 0 0 13.4zm-1.2-3.3L5.3 10l1.2-1.2 2.3 2.4 4.7-4.7 1.2 1.2z" /></svg>',
  reply: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M15.8 15.8v-3.3c0-.7-.2-1.3-.7-1.8s-1.1-.7-1.8-.7H5.5l3 3-1.2 1.2-5-5 5-5 1.2 1.2-3 3h7.8c1.2 0 2.1.4 3 1.2.8.8 1.2 1.8 1.2 2.9v3.3z" /></svg>',
  hired: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="6" r="3.2" /><path d="M2.5 17c0-3 2.5-5.2 5.5-5.2 1 0 2 .2 2.8.7M12.5 15l2 2 3.5-4" /></svg>',
  inbox: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2.5" /><path d="M4 13.5h4.5l1 2h5l1-2H20" /></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>',
  tick: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>',
  chev: '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5l5 5-5 5" /></svg>',
  close: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="#353535" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>',
};

export function initDashboard() {
  const acc = loadAccount();
  const st = status();
  const refs = referrals();
  const list = mandates();
  const open = list.filter((m) => !m.closed);
  const check = checklist();
  const active = st === "approved" && refs.length > 0;
  const byId = (id) => MANDATES.find((m) => m.id === id);

  /* ---------- greeting ---------- */
  const h = new Date().getHours();
  document.querySelector("[data-hello]").textContent = active
    ? `Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}, Bisola`
    : "Welcome, Bisola";

  /* ---------- banner ---------- */
  const banner = document.querySelector("[data-banner]");
  if (st === "review") {
    const by = addWorkingDays(acc.sent || TODAY, 3);
    banner.innerHTML = `<div class="em-vb em-vb--review sc-banner"><span class="em-vb__icon sc-banner__clock">${ICON.clock}</span><p class="em-vb__text"><span class="em-vb__title">Your scout application is in review. We’ll email you by ${fmt(by)}.</span>We’re checking your CIPM membership, ID and references, usually within 3 working days.</p><a class="em-vb__link" href="/scout/apply.html">View application</a></div>`;
  } else if (st === "declined") {
    banner.innerHTML = `<div class="em-vb em-vb--declined sc-banner"><span class="em-vb__icon em-vb__icon--bad" aria-hidden="true">!</span><p class="em-vb__text"><span class="em-vb__title">We couldn’t approve your application.</span><span class="em-vb__reason">${esc(acc.reason || "Check your details and send it again.")}</span></p><a class="em-vb__fix" href="/scout/apply.html?step=2">Fix and resubmit</a></div>`;
  } else if (st === "approved" && !acc.welcomed && !active) {
    banner.innerHTML = `<div class="em-vb em-vb--ok sc-banner"><span class="em-vb__icon em-vb__icon--ok">${ICON.tick}</span><p class="em-vb__text"><span class="em-vb__title">You’re approved. You can now refer candidates.</span>Browse confidential mandates and refer people you know.</p><button type="button" class="em-vb__close" aria-label="Close this message" data-close-banner>${ICON.close}</button></div>`;
    banner.querySelector("[data-close-banner]").addEventListener("click", () => {
      saveAccount({ welcomed: true });
      banner.innerHTML = "";
      document.querySelector("[data-hello]").closest("main").focus({ preventScroll: true });
    });
  }

  /* ---------- stats ---------- */
  const pending = refs.filter((r) => r.status === "hired" && !r.paid);
  const paid = refs.filter((r) => r.paid);
  const live = refs.filter(isLive);
  const stat = (icon, label, value, link, href, parked) =>
    `<li class="sc-stat"><p class="sc-stat__head"><span class="sc-stat__icon">${ICON[icon]}</span>${label}</p><p class="sc-stat__value">${value}</p><a class="sc-stat__link" href="${href}"${parked ? " data-parked" : ""}>${link}</a></li>`;
  const sum = (rs) => rs.reduce((n, r) => n + bountyOf(r), 0);
  document.querySelector("[data-stats]").innerHTML = [
    stat("brief", "New mandates", open.length, "View mandates", "/scout/mandates.html"),
    stat("referral", "Active referrals", live.length, "View referrals", "/scout/referrals.html"),
    stat("earn", "Pending bounties", naira(sum(pending)), "View payouts", "#", true),
    stat("done", "Paid to date", naira(sum(paid)), "View payouts", "#", true),
  ].join("");

  /* ---------- columns ---------- */
  const cols = document.querySelector("[data-cols]");
  if (active) {
    cols.innerHTML = needsCard(refs, open, byId) + comingUp(refs, byId);
  } else {
    const empty = st === "declined"
      ? ["Referrals start when you’re approved", "Fix your application and we’ll check it again."]
      : st === "approved"
        ? ["No referrals yet", "Pick a mandate and refer someone you know. Their progress shows here."]
        : ["No referrals yet", "Once you’re approved, pick a mandate and refer someone you know. Their progress shows here."];
    cols.innerHTML = `<section class="sc-card sc-empty" aria-labelledby="sc-refs-h"><h2 class="sc-card__head" id="sc-refs-h">Your referrals</h2><div class="sc-empty__body"><span class="sc-empty__icon">${ICON.inbox}</span><p class="sc-empty__title">${empty[0]}</p><p class="sc-empty__text">${empty[1]}</p></div></section>${setupCard(st, check)}`;
  }

  if (showPicker()) addPicker(DASH_FRAMES, acc.frame || (active ? "active" : st));
}

/* "Get ready to scout" (S0-01/02/03) and "You're ready to scout" (S0-02a) */
function setupCard(st, check) {
  const approved = st === "approved";
  const done = 1 + (check.payout ? 1 : 0) + (check.rules ? 1 : 0);
  const all = approved && done === 3;
  const item = (ok, title, sub) => ok
    ? `<li class="sc-step is-done"><span class="sc-step__dot">${ICON.tick}</span><span class="sc-step__copy"><span class="sc-step__title">${title}</span><span class="sr-only">, done</span></span></li>`
    : `<li><a class="sc-step" href="#" data-parked><span class="sc-step__dot"></span><span class="sc-step__copy"><span class="sc-step__title">${title}</span><span class="sc-step__sub">${sub}</span></span><span class="sc-step__chev">${ICON.chev}</span></a></li>`;
  return `<section class="sc-card sc-setup${all ? " is-all" : ""}" aria-labelledby="sc-setup-h">
    <div class="sc-setup__head"><h2 class="sc-setup__title" id="sc-setup-h">${all ? "You’re ready to scout" : "Get ready to scout"}</h2>
    <p class="sc-setup__sub">${all ? "All three done. Pick a mandate and refer someone you know." : "Two quick steps before your first referral."}</p>
    <div class="sc-setup__progress"><span class="sc-setup__track" aria-hidden="true"><i style="width:${(done / 3) * 100}%"></i></span><span class="sc-setup__count">${done} of 3 done</span></div></div>
    <ul class="sc-setup__list" role="list">
      ${item(true, approved ? "Application approved" : "Application submitted")}
      ${item(check.payout, check.payout ? "Payout account added" : "Add your payout account", "So we can pay your bounties")}
      ${item(check.rules, check.rules ? "Scout rules read" : "Read the scout rules", "Four short rules")}
    </ul>
    ${all ? '<a class="em-btn sc-setup__go" href="/scout/mandates.html">Browse mandates</a>' : ""}
  </section>`;
}

/* S0-04: Needs your attention */
function needsCard(refs, open, byId) {
  const rows = [];
  const to = (r) => `/scout/referral.html?id=${r.id}`;
  refs.filter((r) => r.status === "consent").forEach((r) => {
    rows.push({ icon: "reply", title: `Resend ${esc(first(r.name))}’s consent link`, sub: `${esc(roleOf(r))} · link expires ${fmt(linkEnds(r))}`, warn: true, href: to(r) });
  });
  refs.filter((r) => r.status === "expired").forEach((r) => {
    rows.push({ icon: "reply", title: `${esc(first(r.name))}’s consent link expired`, sub: `${esc(roleOf(r))} · refer again if still interested`, warn: true, href: to(r) });
  });
  refs.filter((r) => r.status === "hired" && !r.paid && !started(r)).forEach((r) => {
    rows.push({ icon: "hired", title: `${esc(r.name)} was hired`, sub: `${esc(roleOf(r))} · starts ${fmt(r.starts)}`, href: to(r) });
  });
  open.filter((m) => m.isNew).sort((a, b) => b.posted.localeCompare(a.posted)).forEach((m) => {
    rows.push({ icon: "done", title: `New mandate: ${esc(m.role)}`, sub: `${naira(m.bounty)} bounty · closes ${fmt(m.closes.slice(0, 10))}`, href: `/scout/mandates.html?id=${m.id}` });
  });
  return `<section class="sc-card sc-needs" aria-labelledby="sc-needs-h"><h2 class="sc-needs__title" id="sc-needs-h">Needs your attention</h2>
    <ul class="sc-needs__list" role="list">${rows.slice(0, 3).map((r) => `<li class="sc-need"><span class="sc-need__icon">${ICON[r.icon]}</span><span class="sc-need__copy"><span class="sc-need__title">${r.title}</span><span class="sc-need__sub${r.warn ? " is-warn" : ""}">${r.sub}</span></span><a class="sc-need__go" href="${r.href}"${r.parked ? " data-parked" : ""}>View<span class="sr-only">: ${r.title}</span></a></li>`).join("")}</ul></section>`;
}

/* S0-04: Coming up (the employer dashboard's date blocks) */
function comingUp(refs, byId) {
  const items = [];
  refs.filter((r) => r.status === "consent").forEach((r) => items.push({ date: linkEnds(r), title: `${esc(first(r.name))}’s consent link expires`, sub: esc(roleOf(r)) }));
  refs.filter((r) => r.status === "interviewing" && r.interviewing >= TODAY).forEach((r) => items.push({ date: r.interviewing, title: `${esc(first(r.name))} interviews with the client`, sub: esc(roleOf(r)) }));
  refs.filter((r) => r.status === "hired" && !r.paid).forEach((r) => {
    if (!started(r)) items.push({ date: r.starts, title: `${esc(r.name)} starts`, sub: esc(roleOf(r)) });
    items.push({ date: r.due, title: `Bounty due for ${esc(r.name)}`, sub: `${naira(bountyOf(r))} to your bank` });
  });
  items.sort((a, b) => a.date.localeCompare(b.date));
  return `<section class="em-dh-up sc-up" aria-labelledby="sc-up-h"><div class="em-dh-up__head"><h2 class="em-dh-up__title" id="sc-up-h">Coming up</h2><a class="em-dh-up__all" href="#" data-parked>See all</a></div>
    <ul class="em-dh-up__list" role="list">${items.slice(0, 3).map((it, i) => `<li class="em-dh-up__item"><span class="em-dh-date${i ? " is-later" : ""}"><span aria-hidden="true">${monthOf(it.date)}</span><strong aria-hidden="true">${dayOf(it.date)}</strong><span class="sr-only">${fmt(it.date)}</span></span><span class="em-dh-up__copy"><span class="sc-up__name">${it.title}</span><span class="sc-up__sub">${it.sub}</span></span></li>`).join("")}</ul></section>`;
}
