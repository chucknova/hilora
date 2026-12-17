/**
 * S4 REFERRALS (Figma Scout page, S4-01 to S4-01b, S4-07)
 *
 *   S4-01   In progress tab: one card per referral, with a five-step bar and the next step
 *   S4-01a  Hired tab
 *   S4-01b  Closed tab
 *   S4-07   no referrals yet
 * Tabs, sort (Latest by default) and the counts are live. "Resend link" here is the same
 * action as on the detail page (referral.js).
 */
import { referrals, updateReferral } from "./account.js";
import { TODAY } from "./data.js";
import { esc, naira, first, addPicker, showPicker } from "./shell.js";
import { scToast } from "./toast.js";
import { tabOf, bars, listLine, metaLine, bountyOf, copy, needsYou, initials, nowTime } from "./referral-model.js";

const FRAMES = [
  ["s4-01", "S4-01 In progress", "/scout/referrals.html?scout=referred"],
  ["s4-01a", "S4-01a Hired", "/scout/referrals.html?scout=referred&tab=hired"],
  ["s4-01b", "S4-01b Closed", "/scout/referrals.html?scout=referred&tab=closed"],
  ["s4-07", "S4-07 No referrals yet", "/scout/referrals.html?scout=none"],
  ["s4-02", "S4-02 Referral detail", "/scout/referral.html?scout=referred&id=chinedu"],
];
const TABS = [["progress", "In progress"], ["hired", "Hired"], ["closed", "Closed"]];
const SORTS = {
  latest: (a, b) => b.sent.localeCompare(a.sent),
  oldest: (a, b) => a.sent.localeCompare(b.sent),
  bounty: (a, b) => bountyOf(b) - bountyOf(a),
};

export function initReferrals() {
  const $ = (s) => document.querySelector(s);
  const tabsEl = $("[data-tabs]");
  const panel = $("[data-panel]");
  const sortEl = $("[data-sort]");
  const q = new URLSearchParams(location.search);
  let tab = TABS.some(([k]) => k === q.get("tab")) ? q.get("tab") : "progress";
  let sort = "latest";
  let list = referrals();
  if (showPicker()) addPicker(FRAMES, q.get("scout") === "none" ? "s4-07" : tab === "hired" ? "s4-01a" : tab === "closed" ? "s4-01b" : "s4-01");

  const drawTabs = () => {
    tabsEl.innerHTML = TABS.map(([k, label]) => `<button type="button" role="tab" class="sc-tab" id="sc-tab-${k}" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}" aria-controls="sc-panel" data-tab="${k}">${label}<span class="sc-tab__n">${list.filter((r) => tabOf(r) === k).length}</span></button>`).join("");
  };

  const bar = (b) => `<li class="sc-prog__step" data-tone="${b.tone}"${b.bold ? " data-bold" : ""}><span class="sc-prog__bar"></span><span class="sc-prog__label">${b.label}</span></li>`;
  const card = (r, i) => {
    const pill = needsYou(r) ? `<span class="sc-pill"><i></i>Needs you</span>` : "";
    const action = r.status === "consent"
      ? `<button type="button" class="sc-btn sc-btn--fill" data-resend="${r.id}" aria-label="Resend consent link to ${esc(first(r.name))}">Resend link</button>`
      : `<a class="sc-btn sc-btn--line" href="/scout/referral.html?id=${r.id}" aria-label="View ${esc(r.name)}’s referral">View referral</a>`;
    return `<li class="sc-ref" style="--i:${i}">
      <div class="sc-ref__top">
        <div class="sc-ref__who">
          <h2 class="sc-ref__name"><a href="/scout/referral.html?id=${r.id}">${esc(r.name)}</a>${pill}</h2>
          <p class="sc-ref__meta">${esc(metaLine(r))}</p>
        </div>
        <p class="sc-ref__bounty">${naira(bountyOf(r))} bounty</p>
      </div>
      <ol class="sc-prog" role="list" aria-label="Progress: ${esc(copy(r).title)}">${bars(r).map(bar).join("")}</ol>
      <div class="sc-ref__next">
        <span class="sc-ref__av" aria-hidden="true">${initials(r.name)}</span>
        <p class="sc-ref__line">${esc(listLine(r))}</p>
        ${action}
      </div>
    </li>`;
  };

  const empty = () => `<div class="sc-card"><div class="sc-empty__body">
    <span class="sc-empty__icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l2.5-7.5A2 2 0 0 1 8.4 4h7.2a2 2 0 0 1 1.9 1.5L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><path d="M4 13h4.5a1 1 0 0 1 1 1 2.5 2.5 0 0 0 5 0 1 1 0 0 1 1-1H20" /></svg></span>
    <h2 class="sc-empty__title">${list.length ? `Nothing in ${TABS.find(([k]) => k === tab)[1].toLowerCase()}` : "No referrals yet"}</h2>
    <p class="sc-empty__text">${list.length ? "Referrals show here as they move along." : "Pick a mandate and refer someone you know. Their progress shows here."}</p>
    <a class="sc-btn sc-btn--fill sc-empty__go" href="/scout/mandates.html">See open mandates</a>
  </div></div>`;

  const draw = (animate = true) => {
    list = referrals();
    drawTabs();
    const rows = list.filter((r) => tabOf(r) === tab).sort(SORTS[sort]);
    panel.setAttribute("aria-labelledby", `sc-tab-${tab}`);
    panel.id = "sc-panel";
    panel.classList.toggle("is-still", !animate);
    panel.innerHTML = rows.length ? `<ul class="sc-reflist" role="list">${rows.map(card).join("")}</ul>` : empty();
    sortEl.closest(".sc-sort").hidden = !list.length;
  };

  tabsEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b || b.dataset.tab === tab) return;
    tab = b.dataset.tab;
    draw();
  });
  /* arrow keys move between tabs */
  tabsEl.addEventListener("keydown", (e) => {
    const keys = TABS.map(([k]) => k);
    const i = keys.indexOf(tab);
    const next = e.key === "ArrowRight" ? keys[(i + 1) % keys.length] : e.key === "ArrowLeft" ? keys[(i + keys.length - 1) % keys.length] : e.key === "Home" ? keys[0] : e.key === "End" ? keys[keys.length - 1] : null;
    if (!next) return;
    e.preventDefault();
    tab = next;
    draw();
    tabsEl.querySelector(`[data-tab="${tab}"]`).focus();
  });
  sortEl.addEventListener("change", () => { sort = sortEl.value; draw(); });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-resend]");
    if (!b) return;
    const r = list.find((x) => x.id === b.dataset.resend);
    updateReferral(r.id, { resent: TODAY, resentAt: nowTime() });
    draw(false);
    scToast({ title: `Consent link sent to ${first(r.name)}`, text: "The new link works for 7 days." });
  });
  draw();
}
