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
 *   note     — replaces "Licensed electrician, Yaba" on their card
 *   when     — the dates, when they differ from the usual line
 *   left / actions — the time left and the buttons inside the status card
 *   plain    — show the contractor as if they had added no photo, logo or cover
 *   body     — HTML for the cards under the status
 *
 * Wording (product owner): the contractor's name and photo show from the
 * start; the business shows once they accept. "Accept" is what the contractor
 * does; "confirm" only ever means the customer approving the finished work.
 * `m.back` is what a cancellation returns: everything before the contractor
 * accepts, the quote without the service fee after.
 */
import { checkActions, quote, reviewCard } from "./parts.js";
import { photoRow } from "./viewer.js";
import { REWIRE } from "./photos.js";

const BOOKING_REF = "HB-2611-0418";

const card = (title, body, { meta = "", tone = "" } = {}) =>
  `<section class="jb-card jb-panel ${tone}"><header class="jb-panel__head"><h3>${title}</h3>${meta}</header>${body}</section>`;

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
    `<p class="jb-text">When ${first} marks the job as done, you’ll check the work and confirm. Then we pay them.</p>`
  );
  const again = (kind, more = "") => card(
    "Need more work done?",
    `<p class="jb-text">Book ${first} again, or request quotes for something new.</p><div class="jb-actions"><a href="/contractors/results.html?add=${c.id}" class="jb-btn jb-btn--${kind}">Book again</a>${more}</div>`
  );
  const refund = (date) =>
    card("Refund", `<p class="jb-text">Refunds go back the way you paid and usually arrive within 5 to 10 working days, depending on your bank.</p><p class="jb-done-line"><i class="jb-ico jb-ico--check" aria-hidden="true"></i>Refund sent ${date}</p>`);
  const report = { kind: "help", title: "Need help with something?", sub: `Report a problem with the job or the contractor · Booking ${BOOKING_REF}` };

  const all = {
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
        card("Your request", `<p class="jb-text">Full rewire, new distribution board and about 30 socket and light points. Fittings already bought.</p>${photoRow(REWIRE.before, { title: "Your photos" })}`),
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
      title: `${first} is working on your job`,
      sub: "Day 2 of 3. They should finish on Sat 21 Nov.",
      money: `${m.quote} held by Hilora`,
      help: report,
      message: true,
      body:
        card(
          "Latest update",
          `<p class="jb-text jb-text--ink">First fix done in all three bedrooms and the kitchen. New board is mounted. Tomorrow we fit sockets and switches.</p>${photoRow(REWIRE.site, { title: "Latest update" })}<div class="jb-actions"><a href="/contractors/messages.html?thread=${c.id}&job=rewire" class="jb-btn jb-btn--primary">Reply</a><a href="/contractors/messages.html?thread=${c.id}&job=rewire" class="jb-btn jb-btn--soft">All messages</a></div>`,
          { meta: `<p class="jb-meta">Today, 4:40pm</p>` }
        ) + updatesWhatsNext,
    },
    "working-empty": {
      label: "Work in progress, no updates yet",
      reveal: true,
      track: { booked: "done", working: "now", check: "todo", done: "todo" },
      title: `${first} has started your job`,
      sub: "Day 1 of 3. They should finish on Sat 21 Nov.",
      money: `${m.quote} held by Hilora`,
      help: report,
      message: true,
      body:
        card(
          "Latest update",
          `<div class="jb-empty"><span class="jb-empty__icon"><i class="jb-ico jb-ico--chat" aria-hidden="true"></i></span><p class="jb-empty__title">No updates yet</p><p class="jb-empty__text">${first} can post progress and photos here while they work. Updates also show in your messages.</p></div>`
        ) + updatesWhatsNext,
    },
    check: {
      label: "Check the work",
      reveal: true,
      track: { booked: "done", working: "done", check: "now", done: "todo" },
      title: `${first} says the job is done`,
      sub: "Check the work and reply by Mon 23 Nov, 5:10pm.",
      left: "47 hours left",
      actions: checkActions(first),
      when: "Thu 19 to Sat 21 Nov",
      money: `${m.quote} held by Hilora`,
      help: report,
      message: true,
      body:
        card("Final update", `<p class="jb-text jb-text--ink">All sockets and switches fitted and tested.</p>${photoRow(REWIRE.final, { title: "Final update" })}`, {
          meta: `<p class="jb-meta">Sat 21 Nov, 5:10pm</p>`,
        }),
    },
    problem: {
      label: "Problem reported",
      reveal: true,
      track: { booked: "done", working: "done", check: "alert", done: "todo" },
      title: "We’re reviewing your report",
      sub: "We’ll reply within 2 working days.",
      money: `${m.quote} on hold`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        card(
          "Your report",
          `<p class="jb-text">${first} can add their side and photos. We look at both before deciding.</p>${quote("Two sockets in bedroom 2 don’t work and the board cover is loose.")}<div class="jb-actions"><a href="/contractors/messages.html?thread=${c.id}&job=rewire" class="jb-btn jb-btn--primary">Add more details</a><a href="/contractors/messages.html?thread=${c.id}&job=rewire" class="jb-btn jb-btn--soft">View messages</a></div>`,
          { meta: `<p class="jb-meta">Sent Mon 23 Nov</p>` }
        ) +
        card("What happens next", `<p class="jb-text">We may release the payment, refund you in full or refund part of it. We’ll explain the decision either way.</p>`),
    },
    "done-review": {
      label: "Done, leave a review",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: `Your job is done and ${first} has been paid`,
      sub: "You confirmed it on Sun 22 Nov.",
      money: `${m.quote} paid to ${first}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body: reviewCard(first) + again("soft"),
    },
    "done-reviewed": {
      label: "Done, reviewed",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: `Your job is done and ${first} has been paid`,
      sub: "You confirmed it on Sun 22 Nov.",
      money: `${m.quote} paid to ${first}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        card("Your review", `<span class="stars stars--gold" style="--rating: 5" role="img" aria-label="5 out of 5"></span>${quote("Great job on the project! Everything was completed on schedule, and they took the time to thoroughly explain each step of the process.")}`, {
          meta: `<p class="jb-meta">Sun 22 Nov</p>`,
        }) +
        again("primary", `<button type="button" class="jb-btn jb-btn--soft" data-receipt>View receipt</button>`),
    },
    "done-auto": {
      label: "Done automatically",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: `Your job is done and ${first} has been paid`,
      sub: "You didn’t reply within 48 hours, so we paid them on Mon 23 Nov.",
      money: `${m.quote} paid to ${first}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        reviewCard(first, { open: true }) +
        card("Something not right?", `<p class="jb-text">You can still report a problem within 7 days of the job being done.</p><div class="jb-actions"><button type="button" class="jb-btn jb-btn--soft" data-report="job">Report a problem</button></div>`),
    },
    resolved: {
      label: "Resolved after a report",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "We refunded part of your payment",
      sub: `₦25,000 is going back to your Visa ending 4417. ${first} was paid ${m.rest}.`,
      money: "₦25,000 refunded to you",
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: true,
      body:
        card("Our decision", `<p class="jb-text jb-text--ink">We encountered two sockets that required rework, which ${first} unfortunately did not complete. As a result, we decided to refund the cost associated with that portion of the job to ensure customer satisfaction.</p><div class="jb-actions"><button type="button" class="jb-btn jb-btn--primary" data-decision>View full decision</button></div>`, {
          meta: `<p class="jb-meta">Fri 27 Nov</p>`,
        }) + reviewCard(first, { soft: true }),
    },
    cancelled: {
      label: "Cancelled by you",
      reveal: false,
      track: { booked: "off", working: "off", check: "off", done: "off" },
      title: "You cancelled this booking",
      sub: m.back === m.total ? `${first} hadn’t accepted it yet, so you got a full refund.` : `${first} had already accepted, so the ₦1,500 service fee isn’t refunded.`,
      note: m.back === m.total ? "Cancelled before they accepted" : "Cancelled before the work started",
      money: `${m.back} refunded to you`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: false,
      body:
        card("Still need this done?", `<p class="jb-text">Your other quotes may still be open, or you can send a new request.</p><div class="jb-actions"><a href="/contractors/quotes.html?quotes=3" class="jb-btn jb-btn--primary">See other quotes</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`) +
        refund("Tue 17 Nov"),
    },
    "not-confirmed": {
      label: "Contractor didn’t accept",
      reveal: false,
      track: { booked: "off", working: "off", check: "off", done: "off" },
      title: `${first} didn’t accept your booking`,
      sub: "You got a full refund to your Visa ending 4417.",
      note: "Didn’t accept in time",
      money: `${m.total} refunded to you`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      message: false,
      body:
        card("Book someone else", `<p class="jb-text">You had 2 other quotes for this job. Pick one, or send a new request.</p><div class="jb-actions"><a href="/contractors/quotes.html?quotes=3" class="jb-btn jb-btn--primary">See other quotes</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`) +
        refund("Wed 18 Nov"),
    },
  };
  /* J12-06b2: the same page for a contractor with no photo, logo or cover */
  all["booked-plain"] = { ...all.booked, label: "Booked, no photo or logo added", plain: true };
  return all;
}

/**
 * PAYMENT DETAILS (J12-16a–e) — what the Payment row opens, per booking state.
 * Returns { label, amount, badge: { text, tone }, steps: [{ title, sub, mode }],
 * rows: [[label, value]], total: [label, value] }. mode: done | now | hold | todo.
 * `hold` (from a contractor report with "hold my payment") forces "on hold".
 */
export function payment(state, c, m, { hold = false } = {}) {
  return { ref: BOOKING_REF, paid: "Tue 17 Nov, 9:41am", title: "Full rewire of a 3-bedroom flat", business: c.business, ...breakdown(state, c, m, hold) };
}
function breakdown(state, c, m, hold) {
  const { first } = c;
  const paid = { title: "Paid", sub: "Tue 17 Nov, 9:41am", mode: "done" };
  const charges = [["Quote", m.quote], ["Hilora service fee", "₦1,500"]];
  const refundBack = "back to Visa ending 4417, usually within 5 to 10 working days";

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
        { title: "Refund sent", sub: `Back the way you paid, usually within 5 to 10 working days`, mode: "done" },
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
