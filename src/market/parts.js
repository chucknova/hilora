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
 *                          Without a photo, their initials and the pattern stay.
 *   paintExtra({...})      the time left and the actions inside the status card.
 *                          With actions there, the facts move to a last card
 *   reviewCard / setupReview   "How did they do?": pick stars or press "Leave a
 *                          review", add some words, post
 *   quote(text)            someone's own words in a soft box
 *   setupCancel({...})     the "Cancel this booking?" dialog
 */
import { gsap } from "gsap";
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

export function paintContractor({ person, reveal, message, note, plain = !person.hasPhoto, thread = person.id }) {
  const { first, business, name } = person;
  const cover = plain ? "" : person.id === "chinedu" ? "/assets/market/cover-chinedu.webp" : (WORK[person.trade] || [])[0]?.src;
  const mark = business.split(" ").filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join("").slice(0, 2);
  const el = document.querySelector(".jb-who");
  el.classList.toggle("is-open", reveal && !!cover);
  el.innerHTML = `
    <div class="jb-who__cover">${reveal && cover ? `<img src="${cover}" alt="" />` : ""}</div>
    ${plain ? `<span class="jb-who__photo jb-who__photo--none" aria-hidden="true">${name.replace(/^Dr /, "").split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>` : `<img class="jb-who__photo" src="${person.id === "chinedu" ? "/assets/market/face-chinedu.webp" : person.photo}" width="104" height="104" alt="" />`}
    <div class="jb-who__copy">
      <h2 class="jb-who__name">${reveal ? first : shortName(name)}</h2>
      <p class="jb-who__meta"><span class="jb-star" aria-hidden="true">★</span> <strong>${person.rating}</strong> rating</p>
      <p class="jb-who__meta">${note || roleLine(person)}</p>
      ${reveal ? `<p class="jb-who__biz">${person.id === "chinedu" && !plain ? `<span class="jb-who__logo jb-who__logo--own" aria-hidden="true"><i class="jb-ico jb-ico--bolt"></i></span>` : `<span class="jb-who__logo" aria-hidden="true">${mark}</span>`}${business}</p>` : ""}
      ${message ? `<div class="jb-who__actions"><a href="/contractors/messages.html?thread=${thread}" class="jb-btn jb-btn--primary">Message ${first}</a>${reveal ? `<a href="tel:+2348030000000" class="jb-round" aria-label="Call ${first}"><i class="jb-ico jb-ico--call" aria-hidden="true"></i></a>` : ""}</div>` : ""}
    </div>`;
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const quote = (text) => `<p class="jb-quote">${esc(text)}</p>`;

export function paintExtra({ left = "", html = "" }) {
  const pill = document.querySelector(".jb-status .jb-countdown");
  pill.hidden = !left;
  pill.textContent = left;
  const extra = document.querySelector(".jb-status__extra");
  extra.hidden = !html;
  extra.innerHTML = html;
  const facts = document.querySelector(".jb-facts-row");
  const last = document.querySelector(".jb-facts-card");
  last.hidden = !html;
  (html ? last : document.querySelector(".jb-status")).append(facts);
}

export const checkActions = (first) => `<p class="jb-status__ask">If you’re happy, confirm and we’ll pay ${first}. If you don’t reply in time, we’ll pay them automatically.</p>
  <div class="jb-actions"><button type="button" class="jb-btn jb-btn--primary" data-confirm>Confirm job is done</button><button type="button" class="jb-btn jb-btn--soft" data-report>Report a problem</button></div>`;

const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
export const reviewCard = (first, { soft = false } = {}) => `<section class="jb-card jb-panel"><header class="jb-panel__head"><h3>How did ${first} do?</h3></header>
  <form class="jb-review" novalidate>
    <div class="jb-review__rate">
      <fieldset class="jb-stars"><legend class="sr-only">Your rating</legend>
        ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}" class="sr-only" /><i aria-hidden="true"></i><span class="sr-only">${n} star${n > 1 ? "s" : ""}</span></label>`).join("")}
      </fieldset>
      <p class="jb-stars__word" aria-live="polite"></p>
    </div>
    ${soft ? "" : `<p class="jb-text">Your review helps other customers choose the right contractor.</p>`}
    <label class="qr-field jb-review__text" hidden><span class="qr-field__label">Tell others about the job <span class="qr-field__opt">(optional)</span></span><textarea name="text" rows="3" placeholder="What went well? Anything they could do better?"></textarea></label>
    <p class="jb-review__as" hidden>Shown as “Funke, Yaba” · Verified booking</p>
    <button type="submit" class="jb-btn jb-btn--${soft ? "soft" : "primary"}">Leave a review</button>
  </form></section>`;

/** `post({ stars, text })` runs once there is a rating. */
export function setupReview(post) {
  const form = document.querySelector(".jb-review");
  if (!form) return;
  const word = form.querySelector(".jb-stars__word");
  const button = form.querySelector('[type="submit"]');
  const more = [form.querySelector(".jb-review__text"), form.querySelector(".jb-review__as")];
  const open = () => {
    if (!more[0].hidden) return;
    more.forEach((el) => (el.hidden = false));
    button.textContent = "Post review";
    button.className = "jb-btn jb-btn--primary";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.from(more, { autoAlpha: 0, y: 8, duration: 0.35, stagger: 0.06, ease: "power2.out", clearProps: "all" });
  };
  form.addEventListener("change", (e) => {
    if (e.target.name !== "stars") return;
    const n = Number(e.target.value);
    form.querySelectorAll(".jb-stars label").forEach((l, i) => l.classList.toggle("is-on", i < n));
    word.classList.remove("is-error");
    word.textContent = WORDS[n];
    open();
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const stars = Number(form.stars.value);
    if (stars) return post({ stars, text: form.text.value.trim() });
    const first = more[0].hidden;
    open();
    word.textContent = first ? "Pick a star to rate" : "Pick a star rating first";
    word.classList.toggle("is-error", !first);
    form.stars[0].focus();
  });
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
      ? `You’ll get <strong>${naira(quote)}</strong> back, the way you paid, within 5 to 10 working days. The ${naira(SERVICE_FEE)} service fee isn’t refunded.`
      : `You’ll get the full <strong>${naira(quote + SERVICE_FEE)}</strong> back, the way you paid, within 5 to 10 working days.`;
    dlg.showModal();
  };
}
