/**
 * Pieces the booking page's two scripts share: job.js (the sample rewire) and
 * job-other.js (the other jobs on My jobs).
 *
 *   photoRow(photos)       a row of up to three photos, { src, alt }
 *   paintFacts([...])      the quiet row under the tracker: dates, address, money
 *   paintContractor({...}) the card on the right. Before the contractor accepts
 *                          it has the Hilora pattern, their name and photo.
 *                          Once they accept it adds the business name and logo,
 *                          the cover photo and the call button.
 *   setupCancel({...})     the "Cancel this booking?" dialog
 */
import { plural } from "./contractors.js";
import { WORK } from "./photos.js";
import { SERVICE_FEE, naira } from "./data.js";

export const photoRow = (photos) =>
  `<ul class="jb-photos">${photos.map((p) => `<li><img src="${p.src}" alt="${p.alt}" loading="lazy" /></li>`).join("")}</ul>`;

/** "Licensed electrician, Yaba" */
export function roleLine(p) {
  const one = plural(p.trade, 1);
  return `${p.verify.includes("licence") && p.trade !== "generator" ? `Licensed ${one}` : one[0].toUpperCase() + one.slice(1)}, ${p.area}`;
}
/** "Chinedu O." until they accept */
export const shortName = (name) => name.split(" ").map((w, i) => (i ? `${w[0]}.` : w)).join(" ");

export function paintFacts([when, where, money]) {
  document.querySelector(".jb-facts-row").innerHTML = [["cal", "When", when], ["loc", "Where", where], ["shield", "Payment", money]]
    .filter(([, , v]) => v)
    .map(([icon, k, v]) => `<li><i class="jb-ico jb-ico--${icon}" aria-hidden="true"></i><span><span class="sr-only">${k}: </span>${v}</span></li>`)
    .join("");
}

export function paintContractor({ person, reveal, message, thread = person.id }) {
  const { first, business } = person;
  const cover = person.id === "chinedu" ? "/assets/market/cover-chinedu.webp" : (WORK[person.trade] || [])[0]?.src;
  const mark = business.split(" ").filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join("").slice(0, 2);
  const el = document.querySelector(".jb-who");
  el.classList.toggle("is-open", reveal);
  el.innerHTML = `
    <div class="jb-who__cover">${reveal && cover ? `<img src="${cover}" alt="" />` : ""}</div>
    <img class="jb-who__photo" src="${person.id === "chinedu" ? "/assets/market/face-chinedu.webp" : person.photo}" width="104" height="104" alt="" />
    <div class="jb-who__copy">
      <h2 class="jb-who__name">${reveal ? first : shortName(person.name)}</h2>
      <p class="jb-who__meta"><span class="jb-star" aria-hidden="true">★</span> <strong>${person.rating}</strong> rating</p>
      <p class="jb-who__meta">${roleLine(person)}</p>
      ${reveal ? `<p class="jb-who__biz"><span class="jb-who__logo" aria-hidden="true">${person.id === "chinedu" ? `<img src="/assets/market/i-bolt.svg" width="16" height="16" alt="" />` : mark}</span>${business}</p>` : ""}
      ${message ? `<div class="jb-who__actions"><a href="/contractors/messages.html?thread=${thread}" class="jb-btn jb-btn--primary">Message ${first}</a>${reveal ? `<a href="tel:+2348030000000" class="jb-round" aria-label="Call ${first}"><i class="jb-ico jb-ico--call" aria-hidden="true"></i></a>` : ""}</div>` : ""}
    </div>`;
}

/**
 * Cancelling is free until the contractor accepts; after that the service fee
 * isn't refunded. `open(first, quote, accepted)` shows the dialog;
 * `onCancel(accepted)` runs when the customer goes ahead.
 */
export function setupCancel(onCancel) {
  const dlg = document.querySelector(".jb-cancel");
  const form = dlg.querySelector("form");
  const go = form.querySelector('[value="cancel"]');
  let accepted = false;
  form.addEventListener("change", () => (go.disabled = !form.reason.value));
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close("keep"); });
  dlg.addEventListener("close", () => { if (dlg.returnValue === "cancel") onCancel(accepted); });
  return function open(first, quote, hasAccepted) {
    accepted = hasAccepted;
    form.reset();
    go.disabled = true;
    dlg.returnValue = "";
    form.more.placeholder = `${first} only sees that the booking was cancelled.`;
    dlg.querySelector(".jb-cancel__refund span").innerHTML = accepted
      ? `You’ll get <strong>${naira(quote)}</strong> back, the way you paid, within 5 working days. The ${naira(SERVICE_FEE)} service fee isn’t refunded.`
      : `You’ll get the full <strong>${naira(quote + SERVICE_FEE)}</strong> back, the way you paid, within 5 working days.`;
    dlg.showModal();
  };
}
