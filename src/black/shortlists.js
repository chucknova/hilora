/**
 * J15-07f Shortlists (the list) and J15-07g no shortlists yet.
 * Shows the searches that have a shortlist. The CFO shortlist is Figma's, but that search is still on day 3
 * on its brief page, so it only joins the list with ?cfo (the preview) or once a candidate is hired from it.
 * ?black=empty shows 07g.
 */
import { loadAccount } from "./account.js";
import { LEADS } from "./data.js";
import { SHORTLISTS, myShortlists, stateOf } from "./shortlist-data.js";
import { esc, addPicker } from "./shell.js";

const $ = (s, r = document) => r.querySelector(s);
const PERSON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="8" r="3.6" fill="currentColor"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6H5z" fill="currentColor"/></svg>';

export function initShortlists() {
  const q = new URLSearchParams(location.search);
  const acc = loadAccount();
  const ids = q.has("empty") ? [] : myShortlists(acc, q.has("cfo"));
  const list = $("[data-list]");
  $("[data-empty]").hidden = ids.length > 0;
  list.hidden = ids.length === 0;

  list.innerHTML = ids.map((id) => {
    const sl = SHORTLISTS[id];
    const n = sl.candidates.length;
    const closed = sl.closed || !!acc.hire?.[id];
    const waiting = sl.candidates.filter((c) => ["new"].includes(stateOf(id, c, acc).state)).length;
    const needs = !closed;
    const shown = Math.min(n, 4);
    const av = Array.from({ length: shown }, () => `<span class="bk-sav">${PERSON}</span>`).join("") + (n > 4 ? `<span class="bk-sav bk-sav--n">+${n - 4}</span>` : "");
    return `<li><a class="bk-slrow" href="/black/shortlist.html?id=${encodeURIComponent(id)}">
      <span class="bk-slrow__t"><span class="bk-slrow__n"><strong>${esc(sl.title)}</strong>${closed ? '<span class="bk-pill bk-pill--grey">Closed</span>' : needs ? '<span class="bk-pill bk-pill--need">Needs you</span>' : ""}</span><span class="bk-slrow__s">${n} candidates shortlisted${waiting && !closed ? `  ·  ${waiting} waiting for your review` : ""}</span></span>
      <span class="bk-slrow__av" aria-hidden="true">${av}</span>
      <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><path d="M8.5 5l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </a></li>`;
  }).join("");

  addPicker([
    ["list", "J15-07f Shortlists", "/black/shortlists.html?black=default&cfo"],
    ["default", "Shortlists (as the briefs stand)", "/black/shortlists.html?black=default"],
    ["empty", "J15-07g No shortlists yet", "/black/shortlists.html?black=empty"],
  ], "");
}
