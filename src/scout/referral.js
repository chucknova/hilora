/**
 * S4 REFERRAL (Figma Scout page, S4-02 to S4-10)
 *
 *   S4-02   waiting for consent      S4-02a  we're checking details   S4-02b  presented
 *   S4-02c  interviewing             S4-03   declined                 S4-04   link expired
 *   S4-05   not selected             S4-06   hired                    S4-08   not taken forward
 *   S4-10   withdrawn
 *   S4-02d  Referral details open    S4-02e  Activity panel           S4-09   Withdraw dialog
 * Opened from the Referrals list with ?id=. ?state= shows Chinedu in another state (preview only,
 * nothing is saved). Withdraw and Resend link do change the stored referral.
 */
import { referrals, updateReferral } from "./account.js";
import { TODAY, NOW } from "./data.js";
import { esc, fmt, first, naira, addPicker, showPicker, reduce } from "./shell.js";
import { scToast } from "./toast.js";
import {
  steps, copy, bountyLink, detailsNote, activity, roleOf, bountyOf, initials, linkEnds, short, pr, canWithdraw, needsYou,
  withState, PREVIEW_STATES, LINK_DAYS, nowTime,
} from "./referral-model.js";

const FRAMES = [
  ["consent", "S4-02 Waiting for consent", "/scout/referral.html?scout=referred&id=chinedu"],
  ["review", "S4-02a Checking details", "/scout/referral.html?scout=referred&id=chinedu&state=review"],
  ["presented", "S4-02b Presented", "/scout/referral.html?scout=referred&id=chinedu&state=presented"],
  ["interviewing", "S4-02c Interviewing", "/scout/referral.html?scout=referred&id=adaeze"],
  ["details", "S4-02d Details open", "/scout/referral.html?scout=referred&id=chinedu&open=details"],
  ["activity", "S4-02e Activity", "/scout/referral.html?scout=referred&id=chinedu&open=activity"],
  ["declined", "S4-03 Declined", "/scout/referral.html?scout=referred&id=chinedu&state=declined"],
  ["expired", "S4-04 Link expired", "/scout/referral.html?scout=referred&id=chinedu&state=expired"],
  ["notselected", "S4-05 Not selected", "/scout/referral.html?id=ifeoma"],
  ["hired", "S4-06 Hired", "/scout/referral.html?id=kelechi"],
  ["notfit", "S4-08 Not taken forward", "/scout/referral.html?scout=referred&id=chinedu&state=notfit"],
  ["withdraw", "S4-09 Withdraw", "/scout/referral.html?scout=referred&id=chinedu&open=withdraw"],
  ["withdrawn", "S4-10 Withdrawn", "/scout/referral.html?scout=referred&id=chinedu&state=withdrawn"],
];
const DAY = 86400000;
const ICONS = { mail: "mail", eye: "eye", person: "person", done: "done", check: "check" };
/* the white icon shown on a lit (orange or red) circle, the grey one on a step still to come */
const ON = { mail: "mail", eye: "eye-on", person: "person-on", done: "check", check: "check" };
const asset = (n) => `/assets/scout/s4/${n}.svg`;

export function initReferral() {
  const $ = (s, root = document) => root.querySelector(s);
  const q = new URLSearchParams(location.search);
  const box = $("[data-detail]");
  const stored = referrals().find((x) => x.id === q.get("id"));

  if (!stored) {
    $("[data-title]").textContent = "Referral";
    box.innerHTML = `<div class="sc-card"><div class="sc-empty__body"><h2 class="sc-empty__title">We couldn’t find that referral</h2><p class="sc-empty__text">It may have been removed. Your other referrals are on the Referrals page.</p><a class="sc-btn sc-btn--fill" href="/scout/referrals.html">Back to referrals</a></div></div>`;
    return;
  }
  const preview = PREVIEW_STATES.includes(q.get("state"));
  let r = preview ? withState(stored, q.get("state")) : stored;
  const n = first(r.name);
  document.title = `${r.name} · Referral · Hilora Scouts`;
  $("[data-title]").textContent = r.name;
  if (showPicker()) {
    const cur = q.get("open") === "details" ? "details" : q.get("open") === "activity" ? "activity" : q.get("open") === "withdraw" ? "withdraw" : preview ? q.get("state") : r.id === "chinedu" ? "consent" : r.status;
    addPicker(FRAMES, cur);
  }

  /* ---------- the tracker ---------- */
  const circle = (s) => {
    const icon = s.state === "done" ? asset("check") : s.state === "failed" ? asset("x") : s.state === "current" ? asset(ON[s.icon] || "check") : asset(ICONS[s.icon] === "mail" ? "eye" : ICONS[s.icon] || "eye");
    return `<span class="sc-step__dot"><img src="${icon}" width="18" height="18" alt="" /></span>`;
  };
  const track = () => {
    const t = steps(r);
    const items = t.list.map((s) => {
      const word = { done: "done", current: "current step", failed: "didn’t go ahead", todo: "not reached" }[s.state];
      return `<li class="sc-step" data-state="${s.state}"${s.warn ? " data-warn" : ""}${s.state === "current" ? ' aria-current="step"' : ""}>${circle(s)}<span class="sc-step__name">${s.label}<span class="sr-only"> (${word})</span></span>${s.note ? `<span class="sc-step__note">${esc(s.note)}</span>` : ""}</li>`;
    }).join("");
    return `<ol class="sc-track" role="list" style="--lit:${t.lit}" aria-label="Progress">${items}</ol>`;
  };

  /* ---------- the expiry bar (consent only) ---------- */
  const expiry = () => {
    const from = r.resent || r.sent;
    const done = Math.min(1, Math.max(0, (NOW - new Date(`${from}T10:00:00`)) / (LINK_DAYS * DAY)));
    return `<div class="sc-expiry"><div class="sc-expiry__bar" role="img" aria-label="${Math.round(done * 100)}% of the ${LINK_DAYS} days gone"><i style="--w:${(done * 100).toFixed(0)}%"></i></div><div class="sc-expiry__dates"><span>Sent ${fmt(from)}</span><span>Expires ${fmt(linkEnds(r))}</span></div></div>`;
  };

  /* ---------- the action in the status card ---------- */
  const referAgain = r.mandate ? `/scout/mandates.html?id=${r.mandate}` : "/scout/mandates.html";
  const actions = () => {
    const st = r.status;
    if (st === "consent") return `<div class="sc-status__acts"><button type="button" class="sc-btn sc-btn--fill sc-btn--pill" data-resend>Resend consent link</button><button type="button" class="sc-link" data-copy>Copy link</button></div>`;
    if (st === "expired" || st === "withdrawn") return `<div class="sc-status__acts"><a class="sc-btn sc-btn--fill sc-btn--pill" href="${referAgain}">Refer ${pr(r).him} again</a></div>`;
    if (st === "declined" || st === "notselected" || st === "notfit") return `<div class="sc-status__acts"><a class="sc-btn sc-btn--fill sc-btn--pill" href="/scout/mandates.html">See open mandates</a></div>`;
    return "";
  };

  /* ---------- the page ---------- */
  const c = copy(r);
  const [bt, bs] = bountyLink(r);
  const details = [["Name", r.name], ["Email", r.email], ["Phone", r.phone], ["Reference", r.ref], ["Sent", fmt(r.sent)]];
  const chev = (name) => `<img src="${asset(name)}" width="22" height="22" alt="" />`;
  const help = canWithdraw(r)
    ? `<button type="button" class="sc-lcard" data-wd-open><span><strong>Need help with something?</strong><span>Withdraw the referral or contact Hilora</span></span>${chev("chev-right")}</button>`
    : `<a href="#" class="sc-lcard" data-parked><span><strong>Need help with something?</strong><span>Contact Hilora about this referral</span></span>${chev("chev-right")}</a>`;

  box.innerHTML = `
    <section class="sc-status" aria-labelledby="sc-status-h">
      <div class="sc-status__top">
        <span class="sc-ref__av sc-ref__av--sm" aria-hidden="true">${initials(r.name)}</span>
        <span class="sc-status__role">${esc(roleOf(r))}</span>
      </div>
      <div class="sc-status__text">
        ${c.pill ? `<span class="sc-pill"><i></i>${c.pill}</span>` : ""}
        <h2 id="sc-status-h" class="sc-status__h">${esc(c.title)}</h2>
        <p class="sc-status__sub">${esc(c.sub)}</p>
      </div>
      ${track()}
      ${r.status === "consent" ? expiry() : ""}
      ${actions()}
      <div class="sc-status__rule"></div>
      <button type="button" class="sc-link sc-status__act" data-act-open>View activity<img src="${asset("chev-down-blue")}" width="22" height="22" alt="" /></button>
    </section>

    <section class="sc-lcard sc-lcard--open" data-details>
      <button type="button" class="sc-details__toggle" aria-expanded="false" aria-controls="sc-details-body" data-details-toggle>
        <span><strong>Referral details</strong><span>${esc(r.name)} · ${esc(r.ref)}</span></span>${chev("chev-down")}
      </button>
      <div class="sc-details__body" id="sc-details-body" hidden>
        <dl class="sc-dl">${details.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        <p class="sc-details__note">${esc(detailsNote(r))}</p>
      </div>
    </section>

    <a href="/scout/payouts.html" class="sc-lcard"><span><strong>${esc(bt)}</strong><span>${esc(bs)}</span></span>${chev("chev-right")}</a>
    ${help}`;

  /* ---------- Referral details (S4-02d) ---------- */
  const dBody = $("[data-details-body]") || $("#sc-details-body");
  const dBtn = $("[data-details-toggle]");
  const setDetails = (open) => {
    dBtn.setAttribute("aria-expanded", String(open));
    dBody.hidden = !open;
    dBtn.closest("[data-details]").classList.toggle("is-open", open);
  };
  dBtn.addEventListener("click", () => setDetails(dBtn.getAttribute("aria-expanded") !== "true"));
  if (q.get("open") === "details") setDetails(true);

  /* ---------- resend / copy ---------- */
  box.addEventListener("click", async (e) => {
    if (e.target.closest("[data-resend]")) {
      r = preview ? { ...r, resent: TODAY } : updateReferral(r.id, { resent: TODAY, resentAt: nowTime() });
      /* the dates and the bar move; the rest of the page stays as it is */
      const c2 = copy(r);
      $(".sc-track").outerHTML = track();
      $(".sc-expiry").outerHTML = expiry();
      $(".sc-status__sub").textContent = c2.sub;
      scToast({ title: `Consent link sent to ${n}`, text: `The new link works for ${LINK_DAYS} days.` });
      return;
    }
    if (e.target.closest("[data-copy]")) {
      const url = `https://hilora.com/consent/${r.ref.toLowerCase()}`;
      try { await navigator.clipboard.writeText(url); } catch {}
      scToast({ title: "Link copied", text: `Paste it into a message to ${n}.` });
    }
  });

  /* ---------- Activity panel (S4-02e) ---------- */
  const act = $("[data-act]");
  let opener;
  const openAct = (from) => {
    opener = from;
    const { rows, next } = activity(r);
    $("[data-act-sub]").textContent = `${r.name} · ${roleOf(r)}`;
    $("[data-act-list]").innerHTML = (next ? `<li class="sc-tl__item is-next"><span class="sc-tl__dot"></span><div><p class="sc-tl__t">${esc(next[0])}</p><p class="sc-tl__m">${esc(next[1])}</p></div></li>` : "")
      + rows.map((x) => `<li class="sc-tl__item"><span class="sc-tl__dot"></span><div><p class="sc-tl__t">${esc(x.text)}</p><p class="sc-tl__m">${esc(x.meta)}</p></div></li>`).join("");
    act.showModal();
  };
  const closeDialog = (dlg, back) => {
    if (!dlg.open) return;
    const done = () => { dlg.close(); dlg.classList.remove("is-leaving"); (back?.isConnected ? back : $("[data-act-open]"))?.focus(); };
    if (reduce()) return done();
    dlg.classList.add("is-leaving");
    setTimeout(done, 200);
  };
  $("[data-act-open]").addEventListener("click", (e) => openAct(e.currentTarget));
  act.addEventListener("cancel", (e) => { e.preventDefault(); closeDialog(act, opener); });
  act.addEventListener("click", (e) => { if (e.target === act || e.target.closest("[data-act-close]")) closeDialog(act, opener); });

  /* ---------- Withdraw (S4-09) ---------- */
  const wd = $("[data-wd]");
  const wdOpen = $("[data-wd-open]");
  if (wdOpen) {
    $("[data-wd-title]").textContent = `Withdraw ${n}’s referral?`;
    $("[data-wd-text]").textContent = `We’ll close the referral and let ${n} know. You won’t earn a bounty for it. You can refer ${pr(r).him} again while the mandate is open.`;
    wdOpen.addEventListener("click", () => wd.showModal());
    wd.addEventListener("click", (e) => { if (e.target === wd || e.target.closest("[data-wd-cancel]")) { wd.close(); wdOpen.focus(); } });
    $("[data-wd-go]").addEventListener("click", () => {
      wd.close();
      if (!preview) updateReferral(r.id, { status: "withdrawn", consent: r.consent || TODAY, closed: TODAY, updated: TODAY });
      /* the page reloads as the closed referral, with the confirmation */
      const u = new URL(location.href);
      u.searchParams.delete("open");
      u.searchParams.set("withdrew", "1");
      if (preview) { u.searchParams.set("state", "withdrawn"); }
      location.href = u.toString();
    });
  }
  if (q.get("open") === "activity") requestAnimationFrame(() => openAct($("[data-act-open]")));
  if (q.get("open") === "withdraw" && wdOpen) requestAnimationFrame(() => wd.showModal());
  if (q.get("withdrew")) {
    scToast({ title: `You withdrew ${n}’s referral`, text: `We’ve let ${n} know.` });
    history.replaceState(null, "", `?id=${encodeURIComponent(r.id)}`);
  }
}
