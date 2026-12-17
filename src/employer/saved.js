/**
 * E1-06 SAVED SEARCHES (employer/saved-searches.html)
 * Folake's three sample searches, plus any saved from E1-05 (newest first).
 */
import { loadAccount } from "./account.js";
import { SAVED, SEARCH_FRAMES } from "./talent.js";
import { addPicker, esc } from "./shell.js";

export function initSaved() {
  const list = [...(loadAccount().saved || []), ...(loadAccount().fresh ? [] : SAVED)]; /* "fresh": a new account (E10-02) */
  document.querySelector("[data-saved]").innerHTML = list
    .map(
      (s) => `<li class="em-saved__row">
        <div class="em-saved__copy">
          <h2 class="em-saved__name"><a href="${esc(s.url)}">${esc(s.name)}</a>${s.fresh ? `<span class="em-saved__new">${s.fresh} new</span>` : ""}</h2>
          <p class="em-saved__sum">${esc(s.summary || "All verified professionals")}</p>
        </div>
        <p class="em-saved__alerts"><span>Email alerts</span><strong>${esc(s.alerts)}</strong></p>
        <a class="em-small-btn em-saved__run" href="${esc(s.url)}" aria-hidden="true" tabindex="-1">Run search</a>
        <img class="em-saved__chev" src="/assets/employer/s/right.svg" width="18" height="18" alt="" />
      </li>`,
    )
    .join("");
  if (import.meta.env?.DEV || new URLSearchParams(location.search).has("preview")) addPicker(SEARCH_FRAMES, "e1-06");
}
