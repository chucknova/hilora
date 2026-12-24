/**
 * BOOKING STATES (J12-06a–k) — the wording and layout of every state in one place.
 *
 * Each state returns, for a contractor `c` (see data.js) and money `m`:
 *   reveal   — are the business name, logo, cover and phone shown? (only once the
 *              contractor accepts; see parts.js)
 *   track    — the 4-step tracker: { booked, working, check, done } each one of
 *              "done" | "now" | "alert" | "todo" | "off"
 *   title / sub — the status card
 *   money    — the third fact under the tracker (after the dates and address)
 *   help     — the row under Payment: { kind: "cancel" | "help", title, sub }
 *   message  — can the contractor be messaged from their card?
 *   body     — HTML for the cards under the status
 *
 * Wording (product owner): the contractor's name and photo show from the
 * start; the business shows once they accept. "Accept" is what the contractor
 * does; "confirm" only ever means the customer approving the finished work.
 * `m.back` is what a cancellation returns: everything before the contractor
 * accepts, the quote without the service fee after.
 */
import { photoRow } from "./parts.js";
import { WORK, OWN_WORK } from "./photos.js";

const BOOKING_REF = "HB-2611-0418";

const el = WORK.electrician;
export const REQUEST_PHOTOS = [el[1], el[4], el[3]]; // the customer's own photos of the job
const UPDATE_PHOTOS = [el[0], OWN_WORK.chinedu[0], el[6]];
const FINAL_PHOTOS = [OWN_WORK.chinedu[0], OWN_WORK.chinedu[2], el[2]];
const card = (title, body, { meta = "", tone = "" } = {}) =>
  `<section class="jb-card jb-panel ${tone}"><header class="jb-panel__head"><h3>${title}</h3>${meta}</header>${body}</section>`;
const reviewCard = (name) =>
  card(
    `How did ${name} do?`,
    `<p class="jb-text">Your review helps other customers choose. Only people who booked can leave one.</p>
     <form class="jb-review" novalidate>
       <fieldset class="jb-stars"><legend class="sr-only">Your rating</legend>
         ${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}" class="sr-only" /><span aria-hidden="true">★</span><span class="sr-only">${n} star${n > 1 ? "s" : ""}</span></label>`).join("")}
       </fieldset>
       <p class="jb-stars__word" aria-live="polite">Tap a star to rate</p>
       <label class="qr-field jb-review__text" hidden><span class="qr-field__label">Tell others about the job <span class="qr-field__opt">(optional)</span></span><textarea name="text" rows="3" placeholder="What went well? Anything they could do better?"></textarea></label>
       <p class="jb-review__as" hidden>Shown as “Funke, Yaba” · Verified booking</p>
       <button type="submit" class="jb-btn jb-btn--primary" disabled>Post review</button>
     </form>`
  );

/** The three steps after a contractor accepts (also used by job-other.js). */
export const nextSteps = (first) => `<ol class="jb-next">
    <li>Message ${first} to agree any last details.</li>
    <li>${first} posts updates here while they work.</li>
    <li>You check the finished work and confirm. Then we pay ${first}.</li>
  </ol>`;

export function states(c, m) {
  const { first } = c;

  const updatesWhatsNext = card(
    "What happens next",
    `<p class="jb-text">When ${first} marks the job as done, you’ll have 48 hours to check it before we pay them.</p>`
  );
  const anotherJob = card(
    "Need more work done?",
    `<p class="jb-text">Book ${first} again, or request quotes for something new.</p><div class="jb-actions"><a href="/contractors/results.html?add=${c.id}" class="jb-btn jb-btn--primary">Book again</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`
  );
  const refund = (date, amount) =>
    card("Refund", `<p class="jb-text"><strong>${amount}</strong> back to Visa ending 4417. Refunds usually reach your card in 3–5 working days.</p><p class="jb-done-line">Refund sent ${date}</p>`);

  return {
    waiting: {
      label: "Waiting for the contractor to accept",
      reveal: false,
      track: { booked: "now", working: "todo", check: "todo", done: "todo" },
      title: `Waiting for ${first} to accept`,
      sub: "This usually takes a few hours. If they don’t accept, you’ll get a full refund.",
      money: `${m.quote} held by Hilora`,
      help: { kind: "cancel", title: "Cancel booking", sub: `Free until ${first} accepts` },
      message: true,
      body:
        card("What happens next", `<p class="jb-text">Once ${first} accepts, you’ll see the business name and phone number.</p>`) +
        card("Your request", `<p class="jb-text">Full rewire, new distribution board and about 30 socket and light points. Fittings already bought.</p>${photoRow(REQUEST_PHOTOS)}`),
    },
    booked: {
      label: "Booked, starts soon",
      reveal: true,
      track: { booked: "now", working: "todo", check: "todo", done: "todo" },
      title: `${first} has accepted your booking`,
      sub: "They’ll start on Thu 19 Nov at 8am.",
      money: `${m.quote} held by Hilora`,
      help: { kind: "cancel", title: "Cancel booking", sub: "Check the cancellation rules before you cancel" },
      message: true,
      body: card("What happens next", nextSteps(first)),
    },
    working: {
      label: "Work in progress",
      reveal: true,
      track: { booked: "done", working: "now", check: "todo", done: "todo" },
      title: "Work is in progress",
      sub: "Day 2 of 3. Finishes Sat 21 Nov.",
      money: `${m.quote} held by Hilora`,
      help: { kind: "help", title: "Need help with something?", sub: "Report a problem with the work" },
      message: true,
      body:
        card(
          `Latest update from ${first}`,
          `<p class="jb-text jb-text--ink">First fix done in all three bedrooms and the kitchen. The new board is mounted. Sockets and lights tomorrow.</p>${photoRow(UPDATE_PHOTOS)}<div class="jb-actions"><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--primary">Reply</a><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--soft">All messages</a></div>`,
          { meta: `<p class="jb-meta">Today, 4:40pm</p>` }
        ) + updatesWhatsNext,
    },
    "working-empty": {
      label: "Work in progress, no updates yet",
      reveal: true,
      track: { booked: "done", working: "now", check: "todo", done: "todo" },
      title: "Work is in progress",
      sub: "Day 2 of 3. Finishes Sat 21 Nov.",
      money: `${m.quote} held by Hilora`,
      help: { kind: "help", title: "Need help with something?", sub: "Report a problem with the work" },
      message: true,
      body:
        card(
          `Latest update from ${first}`,
          `<div class="jb-empty"><i class="jb-ico jb-ico--img" aria-hidden="true"></i><p class="jb-empty__title">No updates yet</p><p class="jb-text">${first} can post progress photos and notes here.</p><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--primary">Message ${first}</a></div>`
        ) + updatesWhatsNext,
    },
    check: {
      label: "Check the work",
      reveal: true,
      track: { booked: "done", working: "done", check: "now", done: "todo" },
      title: "Check the work",
      sub: `${first} marked the job as done on Sat 21 Nov, 5:10pm.`,
      money: `${m.quote} held by Hilora`,
      help: { kind: "help", title: "Need help with something?", sub: `Report a problem with the job or the contractor · Booking ${BOOKING_REF}` },
      message: true,
      body:
        card(
          "Is the job done properly?",
          `<p class="jb-text">Confirm to pay ${first}. If you don’t respond within 48 hours, we’ll pay them automatically.</p><div class="jb-actions"><button type="button" class="jb-btn jb-btn--primary" data-go="done-review" data-toast="Thanks. ${first} has been paid.">Confirm job is done</button><button type="button" class="jb-btn jb-btn--soft" data-report="job">Report a problem</button></div>`,
          { meta: `<p class="jb-countdown">47 hours left</p>` }
        ) +
        card(`Final update from ${first}`, `<p class="jb-text jb-text--ink">All sockets and switches fitted and tested. The test certificate is in the photos.</p>${photoRow(FINAL_PHOTOS)}`, {
          meta: `<p class="jb-meta">Sat 21 Nov, 5:10pm</p>`,
        }),
    },
    problem: {
      label: "Problem reported",
      reveal: true,
      track: { booked: "done", working: "done", check: "alert", done: "todo" },
      title: "Problem reported",
      sub: "Hilora is reviewing it. We’ll reply within 2 working days.",
      money: `${m.quote} stays held by Hilora`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        card(
          "Your report",
          `<p class="jb-text jb-text--ink">Two sockets in bedroom 2 don’t work, and the kitchen light flickers.</p><p class="jb-text">${first} can add their side. We’ll look at both, plus any photos.</p><div class="jb-actions"><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--primary">Add more details</a><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--soft">View messages</a></div>`,
          { meta: `<p class="jb-meta">Sent Mon 23 Nov</p>` }
        ) +
        card("What happens next", `<p class="jb-text">We may release the payment, refund you, or split it, depending on what we find.</p>`),
    },
    "done-review": {
      label: "Done, leave a review",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "Job done!",
      sub: `You confirmed on Sun 22 Nov. ${first} has been paid.`,
      money: `${m.quote} paid to ${first}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body: reviewCard(first) + anotherJob,
    },
    "done-reviewed": {
      label: "Done, reviewed",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "Job done!",
      sub: `You confirmed on Sun 22 Nov. ${first} has been paid.`,
      money: `${m.quote} paid to ${first}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        card("Your review", `<span class="stars stars--gold" style="--rating: 5" role="img" aria-label="5 out of 5"></span><p class="jb-text jb-text--ink">Neat work and finished on time. Explained everything he changed.</p><p class="jb-review__as">Shown as “Funke, Yaba” · Verified booking</p>`, {
          meta: `<p class="jb-meta">Sun 22 Nov</p>`,
        }) +
        anotherJob.replace("</div></section>", `<a href="#" class="jb-btn jb-btn--soft">View receipt</a></div></section>`),
    },
    "done-auto": {
      label: "Done automatically",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "Job done!",
      sub: `You didn’t respond within 48 hours, so we paid ${first} on Mon 23 Nov.`,
      money: `${m.quote} paid to ${first}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        reviewCard(first) +
        card("Something not right?", `<p class="jb-text">You can still report a problem within 7 days of the job.</p><div class="jb-actions"><button type="button" class="jb-btn jb-btn--soft" data-report="job">Report a problem</button></div>`),
    },
    resolved: {
      label: "Resolved after a report",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "Resolved: partly refunded",
      sub: `We refunded ₦25,000 to your Visa and paid ₦160,000 to ${first}.`,
      money: `₦25,000 refunded · ₦160,000 paid to ${first}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        card("Our decision", `<p class="jb-text jb-text--ink">Two sockets needed rework that wasn’t finished. We refunded ₦25,000 for the remaining work and paid the rest to ${first}.</p><div class="jb-actions"><a href="#" class="jb-btn jb-btn--soft">View full decision</a></div>`, {
          meta: `<p class="jb-meta">Fri 27 Nov</p>`,
        }) + reviewCard(first),
    },
    cancelled: {
      label: "Cancelled by you",
      reveal: false,
      track: { booked: "off", working: "off", check: "off", done: "off" },
      title: "You cancelled this booking",
      sub: `Cancelled before the work started. ${m.back === m.total ? "Your full refund is on its way." : "Your refund is on its way, without the ₦1,500 service fee."}`,
      money: `${m.back} refunded`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: false,
      body:
        card("Still need this done?", `<p class="jb-text">Your other quotes may still be open.</p><div class="jb-actions"><a href="/contractors/quotes.html?quotes=3" class="jb-btn jb-btn--primary">See other quotes</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`) +
        refund("Tue 17 Nov", m.back),
    },
    "not-confirmed": {
      label: "Contractor didn’t accept",
      reveal: false,
      track: { booked: "off", working: "off", check: "off", done: "off" },
      title: `${first} didn’t accept in time`,
      sub: `We refunded ${m.total} in full to your Visa.`,
      money: `${m.total} refunded`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: false,
      body:
        card("Book someone else", `<p class="jb-text">You had 2 other quotes for this job.</p><div class="jb-actions"><a href="/contractors/quotes.html?quotes=3" class="jb-btn jb-btn--primary">See other quotes</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`) +
        refund("Wed 18 Nov", m.total),
    },
  };
}

/**
 * PAYMENT DETAILS (J12-16a–e) — what the Payment row opens, per booking state.
 * Returns { label, amount, badge: { text, tone }, steps: [{ title, sub, mode }],
 * rows: [[label, value]], total: [label, value] }. mode: done | now | hold | todo.
 * `hold` (from a contractor report with "hold my payment") forces "on hold".
 */
export function payment(state, c, m, { hold = false } = {}) {
  const { first } = c;
  const paid = { title: "Paid", sub: "Tue 17 Nov, 9:41am", mode: "done" };
  const charges = [["Quote", m.quote], ["Hilora service fee", "₦1,500"]];
  const refundBack = "back to Visa ending 4417, usually within 3–5 working days";

  if (hold || state === "problem")
    return {
      label: "Held for this job", amount: m.quote, badge: { text: "On hold", tone: "hold" },
      steps: [paid, { title: "On hold while we review your report", sub: "Reported Mon 23 Nov. We’ll reply within 2 working days.", mode: "hold" }, { title: "Released, refunded or split", sub: "Depends on our decision", mode: "todo" }],
      rows: charges, total: ["Total paid", m.total],
    };
  if (["done-review", "done-reviewed", "done-auto"].includes(state))
    return {
      label: `Paid to ${first}`, amount: m.quote, badge: { text: "Released", tone: "ok" },
      steps: [paid, { title: "Held by Hilora", sub: "Tue 17 to Sun 22 Nov", mode: "done" }, { title: `Paid to ${first}`, sub: state === "done-auto" ? "Mon 23 Nov, 48 hours after they marked it done" : "Sun 22 Nov, after you confirmed the job", mode: "done" }],
      rows: charges, total: ["Total paid", m.total],
    };
  if (state === "resolved") {
    const refund = 25000;
    const toThem = c.price - refund;
    return {
      label: "Refunded to you", amount: "₦25,000", badge: { text: "Partly refunded", tone: "muted" },
      steps: [paid, { title: "Held while we reviewed your report", sub: "Mon 23 to Fri 27 Nov", mode: "done" }, { title: "Resolved", sub: `Fri 27 Nov. ₦25,000 ${refundBack}`, mode: "done" }],
      rows: [["Total paid", m.total], [`Paid to ${first}`, `₦${toThem.toLocaleString("en-NG")}`], ["Hilora service fee", "₦1,500"]],
      total: ["Refunded to you", "₦25,000"],
    };
  }
  if (state === "cancelled" || state === "not-confirmed")
    return {
      label: "Refunded to you", amount: state === "cancelled" ? m.back : m.total, badge: { text: "Refunded", tone: "muted" },
      steps: [
        paid,
        state === "cancelled"
          ? { title: "Booking cancelled", sub: "Tue 17 Nov, before the work started", mode: "done" }
          : { title: `${first} didn’t accept in time`, sub: "Wed 18 Nov, so we cancelled the booking", mode: "done" },
        { title: "Refund sent", sub: `Back the way you paid, usually within 3–5 working days`, mode: "done" },
      ],
      rows: [["Total paid", m.total], ...(state === "cancelled" && m.back !== m.total ? [["Hilora service fee, not refunded", "₦1,500"]] : [])],
      total: ["Refunded to you", state === "cancelled" ? m.back : m.total],
    };
  return {
    label: "Held for this job", amount: m.quote, badge: { text: "Held by Hilora", tone: "ok" },
    steps: [paid, { title: "Held by Hilora", sub: "Safe with us while the work is done", mode: "now" }, { title: `Paid to ${first}`, sub: "When you confirm the job is done, or automatically 48 hours after they mark it done", mode: "todo" }],
    rows: charges, total: ["Total paid", m.total],
  };
}
