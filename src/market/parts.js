/**
 * Pieces the booking page's two scripts share: job.js (the sample rewire) and
 * job-other.js (the other jobs on My jobs).
 *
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
 *   setupPayment({...})    the Payment dialog and its receipt, for any booking
 *   openInfo({...})        a small read-only dialog (our decision in full)
 *   setupCancel({...})     the "Cancel this booking?" dialog
 */
import { gsap } from "gsap";
import { plural } from "./contractors.js";
import { WORK } from "./photos.js";
import { SERVICE_FEE, naira } from "./data.js";
import { confirmFirst } from "../confirm.js";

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

export function paintContractor({ person, reveal, message, note, plain = !person.hasPhoto, job = "rewire" }) {
  const { first, business, name } = person;
  const cover = plain ? "" : person.id === "chinedu" ? "/assets/market/cover-chinedu.webp" : (WORK[person.trade] || [])[0]?.src;
  const mark = business.split(" ").filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join("").slice(0, 2);
  const el = document.querySelector(".jb-who");
  el.classList.toggle("is-open", reveal && !!cover);
  el.innerHTML = `
    <div class="jb-who__cover">${reveal && cover ? `<img src="${cover}" alt="" />` : ""}</div>
    ${plain ? `<span class="jb-who__photo jb-who__photo--none" aria-hidden="true">${name.replace(/^Dr /, "").split(" ").map((w) => w[0]).join("").slice(0, 2)}</span>` : `<img class="jb-who__photo" src="${person.id === "chinedu" ? "/assets/market/face-chinedu.webp" : person.photo}" width="104" height="104" alt="" />`}
    <div class="jb-who__copy">
      <h2 class="jb-who__name"><a href="/contractors/profile.html?id=${person.id}">${reveal ? first : shortName(name)}</a></h2>
      <p class="jb-who__meta"><span class="jb-star" aria-hidden="true">★</span> <strong>${person.rating}</strong> rating</p>
      <p class="jb-who__meta">${note || roleLine(person)}</p>
      ${reveal ? `<p class="jb-who__biz">${person.id === "chinedu" && !plain ? `<span class="jb-who__logo jb-who__logo--own" aria-hidden="true"><i class="jb-ico jb-ico--bolt"></i></span>` : `<span class="jb-who__logo" aria-hidden="true">${mark}</span>`}${business}</p>` : ""}
      ${message ? `<div class="jb-who__actions"><a href="/contractors/messages.html?thread=${person.id}&job=${job}" class="jb-btn jb-btn--primary">Message ${first}</a>${reveal ? `<a href="tel:+2348030000000" class="jb-round" aria-label="Call ${first}"><i class="jb-ico jb-ico--call" aria-hidden="true"></i></a>` : ""}</div>` : ""}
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

/** Before the money goes: "Confirm job is done" on the booking page and in My jobs. */
export const askPay = (first, amount) => confirmFirst({
  title: `Pay ${first} ${naira(amount)}?`,
  text: `Only confirm if the work is finished and you’re happy with it. We can’t take the money back once ${first} is paid.`,
  yes: "Yes, the job is done",
});

/** Before a request is cancelled, on the quotes page and in My jobs. */
export const askCancelRequest = () => confirmFirst({
  title: "Cancel this request?",
  text: "The contractors you asked will be told, and you’ll lose any quotes you’ve had. You can send a new request any time.",
  yes: "Cancel request", no: "Keep request", danger: true,
});

export const checkActions = (first) => `<p class="jb-status__ask">If you’re happy, confirm and we’ll pay ${first}. If you don’t reply in time, we’ll pay them automatically.</p>
  <div class="jb-actions"><button type="button" class="jb-btn jb-btn--primary" data-confirm>Confirm job is done</button><button type="button" class="jb-btn jb-btn--soft" data-report>Report a problem</button></div>`;

const WORDS = ["", "Poor", "Fair", "Okay", "Good", "Excellent"];
/** `open`: show the whole form straight away (P1, I2a and I2b). */
export const reviewCard = (first, { soft = false, open = false } = {}) => `<section class="jb-card jb-panel"><header class="jb-panel__head"><h3>How did ${first} do?</h3></header>
  <form class="jb-review${open ? " is-open" : ""}" novalidate>
    <div class="jb-review__rate">
      <fieldset class="jb-stars"><legend class="sr-only">Your rating</legend>
        ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}" class="sr-only" /><i aria-hidden="true"></i><span class="sr-only">${n} star${n > 1 ? "s" : ""}</span></label>`).join("")}
      </fieldset>
      <p class="jb-stars__word" aria-live="polite">${open ? "Tap a star to rate" : ""}</p>
    </div>
    ${soft || open ? "" : `<p class="jb-text jb-review__why">Your review helps other customers choose the right contractor.</p>`}
    <label class="jb-review__text"${open ? "" : " hidden"}><span class="sr-only">Tell others about the job (optional)</span><textarea name="text" rows="3" placeholder="Tell others about the job: what went well, anything to improve"></textarea></label>
    <div class="jb-review__foot">
      <p class="jb-review__as"${open ? "" : " hidden"}><i class="jb-ico jb-ico--shield" aria-hidden="true"></i>Shown as “Funke, Yaba” · Verified booking</p>
      <button type="submit" class="jb-btn jb-btn--${soft && !open ? "soft" : "primary"}"${open ? " disabled" : ""}>${open ? "Post review" : "Leave a review"}</button>
    </div>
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
    form.classList.add("is-open");
    form.querySelector(".jb-review__why")?.remove();
    button.textContent = "Post review";
    button.className = "jb-btn jb-btn--primary";
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.from(more, { autoAlpha: 0, y: 8, duration: 0.35, stagger: 0.06, ease: "power2.out", clearProps: "all" });
  };
  form.addEventListener("change", (e) => {
    if (e.target.name !== "stars") return;
    const n = Number(e.target.value);
    form.querySelectorAll(".jb-stars label").forEach((l, i) => l.classList.toggle("is-on", i < n));
    word.classList.add("is-set");
    word.textContent = WORDS[n];
    open();
    button.disabled = false;
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const stars = Number(form.stars.value);
    if (stars) return post({ stars, text: form.text.value.trim() });
    open();
    word.textContent = "Tap a star to rate";
    form.stars[0].focus();
    button.disabled = true; // until there is a star
  });
}

/**
 * The Payment dialog. `get()` returns what to show now: { label, amount, badge,
 * steps, rows, total } (see payment() in job-states.js), plus `ref`, `paid`,
 * `title` and `business` for the card line and the receipt.
 */
export function setupPayment(get) {
  const pd = document.querySelector(".pd");
  const $ = (s) => pd.querySelector(s);
  function open() {
    const p = get();
    $(".pd__label").textContent = p.label;
    $(".pd__num").textContent = p.amount;
    $(".pd__badge").textContent = p.badge.text;
    $(".pd__badge").dataset.tone = p.badge.tone;
    $(".pd-steps").innerHTML = p.steps
      .map((st) => `<li data-mode="${st.mode}"${st.mode === "now" || st.mode === "hold" ? ' aria-current="step"' : ""}><strong>${st.title}</strong><span>${st.sub}</span></li>`)
      .join("");
    $(".pd-sum").innerHTML =
      p.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") +
      `<div class="pd-sum__total"><dt>${p.total[0]}</dt><dd>${p.total[1]}</dd></div>`;
    $(".pd__card").lastChild.textContent = `Visa ending 4417 · Paid ${p.paid} · Booking ${p.ref}`;
    pd.showModal();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.from($(".pd-steps").children, { opacity: 0, x: -8, duration: 0.35, stagger: 0.08, delay: 0.1, ease: "power2.out", clearProps: "all" });
  }
  pd.addEventListener("click", (e) => {
    if (e.target === pd || e.target.closest("[data-close]")) pd.close();
  });
  // a simple printable receipt (HTML file) for the prototype
  $(".pd__receipt").addEventListener("click", () => {
    const p = get();
    const rows = [...p.rows, p.total].map(([k, v]) => `<tr><td>${k}</td><td style="text-align:right">${v}</td></tr>`).join("");
    const html = `<!doctype html><meta charset="utf-8"><title>Hilora receipt ${p.ref}</title><body style="font:16px/1.5 system-ui;max-width:560px;margin:40px auto;color:#0d0d5e"><h1 style="font-size:22px">Hilora receipt</h1><p>Booking ${p.ref} · ${esc(p.title)}<br>${p.business}<br>Visa ending 4417 · Paid ${p.paid}</p><p><strong>${p.label}: ${p.amount}</strong> (${p.badge.text})</p><table style="width:100%;border-collapse:collapse">${rows}</table></body>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = `hilora-receipt-${p.ref}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.querySelector(".jb-pay").addEventListener("click", open);
  return open;
}

/** A read-only dialog: a title and some HTML. Focus goes back on close. */
export function openInfo(title, html) {
  const dlg = document.createElement("dialog");
  dlg.className = "pd jb-info";
  dlg.setAttribute("aria-labelledby", "jb-info-title");
  dlg.innerHTML = `<header class="rp__head"><h2 class="rp__title" id="jb-info-title">${title}</h2><button type="button" class="rp__close" data-close aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></header>
    <div class="jb-info__body">${html}</div>
    <footer class="rp__foot"><button type="button" class="rp-btn rp-btn--primary" data-close>Close</button></footer>`;
  document.body.append(dlg);
  dlg.addEventListener("click", (e) => (e.target === dlg || e.target.closest("[data-close]")) && dlg.close());
  dlg.addEventListener("close", () => dlg.remove());
  dlg.showModal();
}

/** What the customer reported, what we found and who gets what. */
export const openDecision = ({ first, said, found, back, kept, date }) => openInfo("Our decision", `
  <p class="jb-info__date">${date}</p>
  <h3>What you reported</h3>${quote(said)}
  <h3>What ${first} said</h3>${quote("I had finished the rest of the job. I couldn’t agree a day to come back for these two points.")}
  <h3>What we found</h3><p>${found}</p>
  <dl class="pd-sum"><div><dt>Refunded to you</dt><dd>${back}</dd></div><div><dt>Paid to ${first}</dt><dd>${kept}</dd></div></dl>`);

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
