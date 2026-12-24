/**
 * F7 ANSWER A CONTACT REQUEST: the P7-03 "Share your details with …?" and
 * P7-04 "Decline …?" dialogs (partials/pro-answer.html), used by the request
 * page (P7-02) and the dashboard's request cards (P6-01).
 *
 * Accept saves home.answers[id] = { status: "Accepted", on } and the employer
 * gets Amaka's phone, email and salary and a conversation in Messages.
 * Decline saves the reason chip if one was picked (only Hilora sees it).
 * onDone(request, status) runs after the dialog closes.
 */
import { loadPro, savePro } from "./account.js";
import { esc } from "./profile.js";
import { PENDING, ANSWER_DAY, sharedDetails } from "./home-data.js";

const REASONS = ["Not looking right now", "Wrong location", "Salary too low", "Not the right role"];
const TICK = '<img src="/assets/pro/talk/chip-check.svg" width="16" height="16" alt="" />';

export function initAnswer({ onDone }) {
  const accept = document.querySelector("[data-accept-dialog]");
  const decline = document.querySelector("[data-decline-dialog]");
  const why = decline.querySelector("[data-decline-why]");
  let req = null;
  let opener = null;

  for (const d of [accept, decline]) {
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-close]")) d.close();
    });
    d.addEventListener("close", () => {
      if (d.returnValue === "done") {
        d.returnValue = "";
        onDone(req, d === accept ? "Accepted" : "Declined");
      } else opener?.isConnected && opener.focus();
    });
  }

  /* one reason at most; pressing it again clears it */
  why.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-why]");
    if (!chip) return;
    const on = chip.getAttribute("aria-pressed") !== "true";
    why.querySelectorAll("[data-why]").forEach((c) => c.setAttribute("aria-pressed", "false"));
    chip.setAttribute("aria-pressed", String(on));
  });

  function save(status, reason) {
    const pro = loadPro();
    const home = pro.home;
    savePro({ home: { ...home, answers: { ...home.answers, [req.id]: { status, on: ANSWER_DAY, ...(reason ? { reason } : {}) } } } });
  }

  accept.querySelector("[data-accept-yes]").addEventListener("click", () => {
    save("Accepted");
    accept.close("done");
  });
  decline.querySelector("[data-decline-yes]").addEventListener("click", () => {
    save("Declined", why.querySelector('[aria-pressed="true"]')?.dataset.why);
    decline.close("done");
  });

  return {
    open(kind, id, from) {
      req = PENDING.find((r) => r.id === id);
      if (!req) return;
      opener = from || document.activeElement;
      if (kind === "accept") {
        accept.querySelector("[data-accept-title]").textContent = `Share your details with ${req.company}?`;
        accept.querySelector("[data-accept-text]").textContent = `${req.contact} will see your phone, email and ${sharedDetails(loadPro())[2][0].toLowerCase()}, and you can message each other here.`;
        accept.querySelector("[data-accept-shared]").innerHTML = sharedDetails(loadPro())
          .map(([k, v]) => `<div class="pt-shared__row"><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
          .join("");
        accept.showModal();
        accept.querySelector("[data-accept-yes]").focus();
      } else {
        decline.querySelector("[data-decline-title]").textContent = `Decline ${req.company}?`;
        why.innerHTML = REASONS.map((t) => `<button type="button" class="bz-chip pt-chip" aria-pressed="false" data-why="${t}">${TICK}${t}</button>`).join("");
        decline.showModal();
        why.querySelector("button").focus();
      }
    },
  };
}
