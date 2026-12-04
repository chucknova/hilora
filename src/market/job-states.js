/**
 * BOOKING STATES (J12-06a–k) — the wording and layout of every state in one place.
 *
 * Each state returns, for a contractor `c` (see data.js) and money `m`:
 *   reveal   — is the business name shown? (only once the booking is confirmed)
 *   track    — the 4-step tracker: { booked, working, check, done } each one of
 *              "done" | "now" | "alert" | "todo" | "off"
 *   title / sub / pill — the status card
 *   pay      — the Payment row's subline
 *   help     — the bottom-left row: { kind: "cancel" | "help", title, sub }
 *   calls    — show call / message buttons on the contractor card
 *   right    — HTML for the right-hand column
 *
 * Business rule (product owner): the business name (e.g. Bright Spark
 * Electrical) is hidden until the contractor confirms; after that it leads,
 * with the person's name as the subline.
 */
const BOOKING_REF = "HB-2611-0418";

const photos = (n, label = "Photo") =>
  `<ul class="jb-photos">${Array.from({ length: n }, (_, i) => `<li><i class="jb-ico jb-ico--img" aria-hidden="true"></i><span class="sr-only">${label} ${i + 1}</span></li>`).join("")}</ul>`;
const safe = (text) => `<p class="jb-safe">${text}</p>`;
const card = (title, body, { meta = "", tone = "" } = {}) =>
  `<section class="jb-card jb-panel ${tone}"><header class="jb-panel__head"><h3>${title}</h3>${meta}</header>${body}</section>`;
const reviewCard = (biz) =>
  card(
    `How did ${biz} do?`,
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

export function states(c, m) {
  const biz = c.business;
  const short = biz.split(" ").slice(0, 2).join(" ");
  const first = c.name.split(" ")[0];

  const updatesWhatsNext = card(
    "What happens next",
    `<p class="jb-text">When ${short} marks the job as done, you’ll have 48 hours to check it before we pay them.</p>${safe(`Your ${m.quote} is safe with Hilora`)}`
  );
  const anotherJob = card(
    "Need more work done?",
    `<p class="jb-text">Book ${short} again, or request quotes for something new.</p><div class="jb-actions"><a href="/contractors/results.html?add=${c.id}" class="jb-btn jb-btn--primary">Book again</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`
  );
  const refund = (date) =>
    card("Refund", `<p class="jb-text"><strong>${m.total}</strong> back to Visa ending 4417. Refunds usually reach your card in 3–5 working days.</p><p class="jb-done-line">Refund sent ${date}</p>`);

  return {
    waiting: {
      label: "Waiting for the contractor to confirm",
      reveal: false,
      track: { booked: "now", working: "todo", check: "todo", done: "todo" },
      title: "Waiting for the electrician to confirm",
      sub: "Usually within a few hours. If they don’t confirm in time, you get a full refund.",
      pill: `${m.quote} held by Hilora`,
      pay: `${m.quote} held by Hilora · Visa ending 4417`,
      help: { kind: "cancel", title: "Cancel booking", sub: "Free until the electrician confirms" },
      calls: false,
      right:
        card("What happens next", `<p class="jb-text">Once they confirm, you’ll see their business name and number here and can message them.</p>${safe(`Your ${m.quote} is safe with Hilora`)}`) +
        card("Your request", `<p class="jb-text jb-text--ink">Full rewire, new distribution board and about 30 socket and light points. The fittings are already bought.</p>${photos(3, "Your photo")}`),
    },
    booked: {
      label: "Booked, starts soon",
      reveal: true,
      track: { booked: "now", working: "todo", check: "todo", done: "todo" },
      title: "You’ve booked successfully",
      sub: `${short} starts on Thu 19 Nov at 8am.`,
      pay: `${m.quote} held by Hilora · Visa ending 4417`,
      help: { kind: "cancel", title: "Cancel booking", sub: "Check the cancellation rules before you cancel" },
      calls: true,
      right:
        card("Before the job starts", `<p class="jb-text">Agree any details with ${short} before the start date, and message them if anything changes.</p><div class="jb-actions"><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--primary">Message ${short}</a></div>`) +
        card("What happens next", `<p class="jb-text">${short} posts updates here as the work goes on.</p>${safe(`Your ${m.quote} is safe with Hilora`)}`),
    },
    working: {
      label: "Work in progress",
      reveal: true,
      track: { booked: "done", working: "now", check: "todo", done: "todo" },
      title: "Work is in progress",
      sub: "Day 2 of 3. Finishes Sat 21 Nov.",
      pay: `${m.quote} held by Hilora · Visa ending 4417`,
      help: { kind: "help", title: "Need help with something?", sub: "Report a problem with the work" },
      calls: true,
      right:
        card(
          `Latest update from ${short}`,
          `<p class="jb-text jb-text--ink">First fix done in all three bedrooms and the kitchen. The new board is mounted. Sockets and lights tomorrow.</p>${photos(3, "Work photo")}<div class="jb-actions"><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--primary">Reply</a><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--soft">All messages</a></div>`,
          { meta: `<p class="jb-meta">Today, 4:40pm</p>` }
        ) + updatesWhatsNext,
    },
    "working-empty": {
      label: "Work in progress, no updates yet",
      reveal: true,
      track: { booked: "done", working: "now", check: "todo", done: "todo" },
      title: "Work is in progress",
      sub: "Day 2 of 3. Finishes Sat 21 Nov.",
      pay: `${m.quote} held by Hilora · Visa ending 4417`,
      help: { kind: "help", title: "Need help with something?", sub: "Report a problem with the work" },
      calls: true,
      right:
        card(
          `Latest update from ${short}`,
          `<div class="jb-empty"><i class="jb-ico jb-ico--img" aria-hidden="true"></i><p class="jb-empty__title">No updates yet</p><p class="jb-text">${short} can post progress photos and notes here.</p><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--primary">Message ${short}</a></div>`
        ) + updatesWhatsNext,
    },
    check: {
      label: "Check the work",
      reveal: true,
      track: { booked: "done", working: "done", check: "now", done: "todo" },
      title: "Check the work",
      sub: `${short} marked the job as done on Sat 21 Nov, 5:10pm.`,
      pay: `${m.quote} held by Hilora · Visa ending 4417`,
      help: { kind: "help", title: "Need help with something?", sub: `Report a problem with the job or the contractor · Booking ${BOOKING_REF}` },
      calls: true,
      right:
        card(
          "Is the job done properly?",
          `<p class="jb-text">Confirm to pay ${short}. If you don’t respond within 48 hours, we’ll pay them automatically.</p><div class="jb-actions"><button type="button" class="jb-btn jb-btn--primary" data-go="done-review" data-toast="Thanks. ${short} has been paid.">Confirm job is done</button><button type="button" class="jb-btn jb-btn--soft" data-report="job">Report a problem</button></div>`,
          { meta: `<p class="jb-countdown">47 hours left</p>` }
        ) +
        card(`Final update from ${short}`, `<p class="jb-text jb-text--ink">All sockets and switches fitted and tested. The test certificate is in the photos.</p>${photos(3, "Work photo")}`, {
          meta: `<p class="jb-meta">Sat 21 Nov, 5:10pm</p>`,
        }),
    },
    problem: {
      label: "Problem reported",
      reveal: true,
      track: { booked: "done", working: "done", check: "alert", done: "todo" },
      title: "Problem reported",
      sub: "Hilora is reviewing it. We’ll reply within 2 working days.",
      pay: `${m.quote} stays held by Hilora`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      calls: true,
      right:
        card(
          "Your report",
          `<p class="jb-text jb-text--ink">Two sockets in bedroom 2 don’t work, and the kitchen light flickers.</p><p class="jb-text">${short} can add their side. We’ll look at both, plus any photos.</p><div class="jb-actions"><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--primary">Add more details</a><a href="/contractors/messages.html?thread=${c.id}" class="jb-btn jb-btn--soft">View messages</a></div>`,
          { meta: `<p class="jb-meta">Sent Mon 23 Nov</p>` }
        ) +
        card("What happens next", `<p class="jb-text">We may release the payment, refund you, or split it, depending on what we find.</p>${safe(`Your ${m.quote} stays held until we decide`)}`),
    },
    "done-review": {
      label: "Done, leave a review",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "Job done!",
      sub: `You confirmed on Sun 22 Nov. ${short} has been paid.`,
      pay: `${m.quote} paid to ${short}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      calls: true,
      right: reviewCard(short) + anotherJob,
    },
    "done-reviewed": {
      label: "Done, reviewed",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "Job done!",
      sub: `You confirmed on Sun 22 Nov. ${short} has been paid.`,
      pay: `${m.quote} paid to ${short}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      calls: true,
      right:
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
      sub: `You didn’t respond within 48 hours, so we paid ${short} on Mon 23 Nov.`,
      pay: `${m.quote} paid to ${short}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      calls: true,
      right:
        reviewCard(short) +
        card("Something not right?", `<p class="jb-text">You can still report a problem within 7 days of the job.</p><div class="jb-actions"><button type="button" class="jb-btn jb-btn--soft" data-report="job">Report a problem</button></div>`),
    },
    resolved: {
      label: "Resolved after a report",
      reveal: true,
      track: { booked: "done", working: "done", check: "done", done: "done" },
      title: "Resolved: partly refunded",
      sub: `We refunded ₦25,000 to your Visa and paid ₦160,000 to ${short}.`,
      pay: `₦25,000 refunded · ₦160,000 paid to ${short}`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      calls: true,
      right:
        card("Our decision", `<p class="jb-text jb-text--ink">Two sockets needed rework that wasn’t finished. We refunded ₦25,000 for the remaining work and paid the rest to ${short}.</p><div class="jb-actions"><a href="#" class="jb-btn jb-btn--soft">View full decision</a></div>`, {
          meta: `<p class="jb-meta">Fri 27 Nov</p>`,
        }) + reviewCard(short),
    },
    cancelled: {
      label: "Cancelled by you",
      reveal: false,
      track: { booked: "off", working: "off", check: "off", done: "off" },
      title: "You cancelled this booking",
      sub: "Cancelled before the work started. Your refund is on its way.",
      pay: `${m.total} refunded · Visa ending 4417`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      calls: false,
      whoNote: "Booking cancelled",
      right:
        card("Still need this done?", `<p class="jb-text">Your other quotes may still be open.</p><div class="jb-actions"><a href="/contractors/quotes.html?quotes=3" class="jb-btn jb-btn--primary">See other quotes</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`) +
        refund("Tue 17 Nov"),
    },
    "not-confirmed": {
      label: "Contractor didn’t confirm",
      reveal: false,
      track: { booked: "off", working: "off", check: "off", done: "off" },
      title: "The contractor didn’t confirm",
      sub: `We refunded ${m.total} in full to your Visa.`,
      pay: `${m.total} refunded · Visa ending 4417`,
      help: { kind: "help", title: "Need help with something?", sub: `Contact Hilora · Booking ${BOOKING_REF}` },
      calls: false,
      whoNote: "Didn’t confirm in time",
      right:
        card("Book someone else", `<p class="jb-text">You had 2 other quotes for this job.</p><div class="jb-actions"><a href="/contractors/quotes.html?quotes=3" class="jb-btn jb-btn--primary">See other quotes</a><a href="/contractors/results.html" class="jb-btn jb-btn--soft">New request</a></div>`) +
        refund("Wed 18 Nov"),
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
  const short = c.business.split(" ").slice(0, 2).join(" ");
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
      label: `Paid to ${short}`, amount: m.quote, badge: { text: "Released", tone: "ok" },
      steps: [paid, { title: "Held by Hilora", sub: "Tue 17 to Sun 22 Nov", mode: "done" }, { title: `Paid to ${short}`, sub: state === "done-auto" ? "Mon 23 Nov, 48 hours after they marked it done" : "Sun 22 Nov, after you confirmed the job", mode: "done" }],
      rows: charges, total: ["Total paid", m.total],
    };
  if (state === "resolved") {
    const refund = 25000;
    const toThem = c.price - refund;
    return {
      label: "Refunded to you", amount: "₦25,000", badge: { text: "Partly refunded", tone: "muted" },
      steps: [paid, { title: "Held while we reviewed your report", sub: "Mon 23 to Fri 27 Nov", mode: "done" }, { title: "Resolved", sub: `Fri 27 Nov. ₦25,000 ${refundBack}`, mode: "done" }],
      rows: [["Total paid", m.total], [`Paid to ${short}`, `₦${toThem.toLocaleString("en-NG")}`], ["Hilora service fee", "₦1,500"]],
      total: ["Refunded to you", "₦25,000"],
    };
  }
  if (state === "cancelled" || state === "not-confirmed")
    return {
      label: "Refunded to you", amount: m.total, badge: { text: "Refunded", tone: "muted" },
      steps: [
        paid,
        state === "cancelled"
          ? { title: "Booking cancelled", sub: "Tue 17 Nov, before the work started", mode: "done" }
          : { title: "The contractor didn’t confirm", sub: "Wed 18 Nov, so we cancelled the booking", mode: "done" },
        { title: "Refund sent", sub: `Back the way you paid, usually within 5 to 10 working days`, mode: "done" },
      ],
      rows: [["Total paid", m.total]], total: ["Refunded to you", m.total],
    };
  return {
    label: "Held for this job", amount: m.quote, badge: { text: "Held by Hilora", tone: "ok" },
    steps: [paid, { title: "Held by Hilora", sub: "Safe with us while the work is done", mode: "now" }, { title: `Paid to ${short}`, sub: "When you confirm the job is done, or automatically 48 hours after they mark it done", mode: "todo" }],
    rows: charges, total: ["Total paid", m.total],
  };
}
