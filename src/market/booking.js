/**
 * COMPARE QUOTES (J12-04) and BOOK AND PAY (J12-05)
 *
 * Quotes page
 *   - Cards are built from data.js. Quotes "arrive" over time (data-arrive, in
 *     seconds) to show the real wait: a dashed "Waiting for a quote" card turns
 *     into the quote — the placeholder fades, the quote rises in and the price
 *     counts up. The heading and subline update ("2 of 3 quotes in" …).
 *   - Tags are worked out from the quotes that are in (only once there are 2+
 *     to compare): Lowest price, Earliest start, Highest rated. A card can hold
 *     more than one.
 *   - `?job=<id>` shows any other request (requests.js): the samples on My jobs
 *     and the ones sent from the quote dialog. Default: the rewire. This is the
 *     page My jobs opens until a job is booked, so it also covers a request with
 *     no quotes yet, one already booked, a cancelled one and an expired one.
 *   - Quotes that came in are remembered, so My jobs moves to "Quotes received".
 *   - `?quotes=0|1|2|3` jumps to that state, as does the "Preview state" picker.
 *   - "Learn how payment works" opens the three-step explainer in place.
 *   - Book and pay → checkout.html?q=<id>.
 *
 * Checkout
 *   - Fills the booking from data.js (`?q=` picks the quote).
 *   - Card / Bank transfer / USSD is a radio group (click or arrow keys); the
 *     panel below swaps its icon and wording.
 *   - Continue to pay: the button shows a spinner (stands in for Paystack's
 *     window), then the form gives way to "Payment received", with the money
 *     held by Hilora and the next step (the contractor accepting).
 *
 * Reduced motion: same states, no movement or count-up.
 */
import { gsap } from "gsap";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";
import { againHref, bookedWith, drop, quoteOf, quotesIn, requestFor, saveQuotesIn } from "./requests.js";
import { savedOther } from "./job-other.js";
import { BOOKING_STEPS, previewPicker } from "./preview.js";
import { photoRow } from "./viewer.js";
import { byId } from "./contractors.js";
import { openInfo } from "./parts.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const icon = { price: "/assets/market/i-sell.svg", start: "/assets/market/i-event.svg", rated: "/assets/market/i-star-rounded.svg" };
const tagText = { price: "Lowest price", start: "Earliest start", rated: "Highest rated" };

/* =============================== QUOTES =============================== */
export function initQuotes() {
  const params = new URLSearchParams(location.search);
  const key = params.get("job") || "rewire";
  const job = requestFor(key);
  if (!job) return noRequest();
  document.title = `${job.title} · Quotes · Hilora`;
  document.querySelectorAll('[data-job="title"]').forEach((el) => (el.textContent = job.title));
  ["text", "need", "by"].forEach((k) => (document.querySelector(`[data-job="${k}"]`).textContent = job[k]));
  document.querySelector(".qt__job-photos").innerHTML = photoRow(job.photos, { title: "Your photos", small: true });
  document.querySelector(".qt__cards").innerHTML = job.quotes.map(([id, wait]) => `<li class="qcard" data-id="${id}" data-arrive="${wait ?? ""}"></li>`).join("");
  const cards = [...document.querySelectorAll(".qcard")];
  const title = document.querySelector(".qt__title");
  const sub = document.querySelector(".qt__sub");
  const total = cards.length;
  const most = job.quotes.filter(([, wait]) => wait !== null).length;
  const forced = params.has("quotes") ? Math.min(Number(params.get("quotes")) || 0, most) : null;
  const arrived = new Set();
  /* booked, unless that booking was cancelled or never accepted */
  const booked = ["cancelled", "not-confirmed"].includes(savedOther()[key]) ? null : bookedWith(key);
  const closed = job.status !== "open";

  const waitingHTML = (q) => `
    <div class="qcard__who"><img src="${q.photo}" alt="" /><div><p class="qcard__name"><a href="/contractors/profile.html?id=${q.id}">${q.name}</a></p><p class="qcard__meta">${q.area} · ${q.jobs} jobs done</p></div></div>
    <span class="qcard__waiting${closed ? " is-off" : ""}">${job.status === "cancelled" ? "Request cancelled" : closed ? "Didn’t send a quote" : "Waiting for a quote"}</span>`;
  const quoteHTML = (id, q) => `
    <div class="qcard__who"><img src="${q.photo}" alt="" /><div><p class="qcard__name"><a href="/contractors/profile.html?id=${q.id}">${q.name}</a></p><p class="qcard__meta">${q.area} · ${q.jobs} jobs done</p></div></div>
    <div class="qcard__body">
      <div><p class="qcard__price" data-price="${q.price}">${naira(q.price)}</p><ul class="qcard__tags" aria-label="Highlights"></ul></div>
      <dl class="qcard__rows"><div><dt>I can start</dt><dd>${q.start}</dd></div><div><dt>${q.takesLabel || "It will take"}</dt><dd>${q.takes}</dd></div></dl>
      <div class="qcard__note"><p class="qcard__note-label">Note from contractor</p><p class="qcard__note-text">“${q.note}”</p></div>
    </div>
    <div class="qcard__actions">
      ${booked === id ? `<a class="qcard__book" href="/contractors/booking.html?job=${key}">View booking</a>` : booked || closed ? "" : `<a class="qcard__book" href="/contractors/checkout.html?q=${id}${key === "rewire" ? "" : `&job=${key}`}">Book and pay<span class="sr-only"> with ${q.name}</span></a>`}
      ${closed ? "" : `<a class="qcard__msg" href="/contractors/messages.html?thread=${id}&job=${key}">Message<span class="sr-only"> ${q.name}</span></a>`}
    </div>`;

  function paintHead() {
    const n = arrived.size;
    const left = total - n;
    const people = total === 1 ? "1 " + job.trade.replace("nannies", "nanny").replace(/s$/, "") : `${total} ${job.trade}`;
    if (job.status === "cancelled") return void ((title.textContent = "You cancelled this request"), (sub.textContent = `We’ve told the ${people}. Nothing was paid.`));
    if (job.status === "expired") return void ((title.textContent = "This request expired"), (sub.textContent = `You sent it to ${people} on ${job.sent}. None of them sent a quote, and nothing was paid.`));
    if (booked) return void ((title.textContent = `You booked ${quoteOf(key, booked).name}`), (sub.textContent = "These are the quotes you got for this job."));
    if (!n) return void ((title.textContent = "Waiting for quotes"), (sub.textContent = `You sent this request to ${people}. We’ll text you when a quote comes in.`));
    title.textContent = n === total ? (n === 1 ? "Your quote is in" : "Your quotes are in") : `${n} of ${total} quotes in`;
    sub.textContent =
      n === total
        ? `You sent this request to ${people}. ${total === 1 ? "Their quote is in" : "All quotes are in"}.`
        : `You sent this request to ${people}. Waiting on ${left} more. You can book now or wait.`;
  }

  function paintTags() {
    cards.forEach((c) => c.querySelector(".qcard__tags")?.replaceChildren());
    if (arrived.size < 2) return;
    const ids = [...arrived];
    const best = (score) => ids.reduce((a, b) => (score(quoteOf(key, b)) < score(quoteOf(key, a)) ? b : a));
    const winners = { price: best((q) => q.price), start: best((q) => q.startRank), rated: best((q) => -q.rating) };
    Object.entries(winners).forEach(([kind, id]) => {
      const ul = cards.find((c) => c.dataset.id === id).querySelector(".qcard__tags");
      const li = document.createElement("li");
      li.className = `qtag qtag--${kind}`;
      li.innerHTML = `<img src="${icon[kind]}" alt="" />${tagText[kind]}`;
      ul.appendChild(li);
      if (!reduce) gsap.from(li, { scale: 0.7, autoAlpha: 0, duration: 0.35, ease: "back.out(2.4)", delay: 0.5 });
    });
  }

  function arrive(card, { instant = false } = {}) {
    const id = card.dataset.id;
    const q = { id, ...quoteOf(key, id) };
    arrived.add(id);
    keep();
    const swap = () => {
      card.classList.remove("is-waiting");
      card.innerHTML = quoteHTML(id, q);
      paintHead();
      paintTags();
    };
    if (instant || reduce) return swap();
    gsap.to(card.children, {
      autoAlpha: 0,
      y: -8,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => {
        swap();
        gsap.from(card.children, { autoAlpha: 0, y: 14, duration: 0.5, stagger: 0.07, ease: "power3.out", clearProps: "all" });
        const price = card.querySelector(".qcard__price");
        const v = { n: 0 };
        gsap.to(v, { n: q.price, duration: 0.9, ease: "power3.out", onUpdate: () => (price.textContent = naira(Math.round(v.n / 500) * 500)) });
      },
    });
  }

  /* the rewire starts over on each visit; the others are remembered */
  const keep = () => {
    if (key !== "rewire") saveQuotesIn(key, arrived.size);
    syncPicker();
  };
  const already = forced ?? (key === "rewire" ? 1 : quotesIn(key));
  const first = job.quotes[already]?.[1] || 0;
  cards.forEach((card, i) => {
    const id = card.dataset.id;
    if (i < already) {
      arrived.add(id);
      card.innerHTML = quoteHTML(id, { id, ...quoteOf(key, id) });
      return;
    }
    const p = byId(id);
    card.classList.add("is-waiting");
    card.innerHTML = waitingHTML({ id, name: p.name, area: p.area, jobs: p.jobs, photo: p.photo });
    if (forced !== null || closed || booked || !card.dataset.arrive) return;
    /* coming back later: the next one shouldn't take longer than it did at first */
    const wait = already && key !== "rewire" ? Number(card.dataset.arrive) - first + 6 : Number(card.dataset.arrive);
    setTimeout(() => arrive(card), wait * 1000);
  });
  if (forced !== null && key !== "rewire") saveQuotesIn(key, forced);

  /* cancel the request, or send it again */
  const act = document.querySelector(".qt__job-act");
  if (closed) act.innerHTML = `<a href="${againHref(job)}" class="jb-btn jb-btn--primary">Request again</a>`;
  else if (key !== "rewire" && !booked) act.innerHTML = `<button type="button" class="jb-btn jb-btn--soft">Cancel request</button>`;
  act.querySelector("button")?.addEventListener("click", () => {
    drop(key);
    location.href = "/contractors/jobs.html?tab=past";
  });

  /* prototype-only: every step without the wait */
  const words = (n) => (n === 0 ? "Getting quotes" : n === most && most === total ? (total === 1 ? "Quote received" : "All quotes received") : `${n} quote${n === 1 ? "" : "s"} received`);
  const picker = closed ? null : previewPicker(
    [["Quotes", Array.from({ length: most + 1 }, (_, n) => [`quotes:${n}`, words(n)])], ...(key === "rewire" ? [["Booking", BOOKING_STEPS]] : [])],
    `quotes:${arrived.size}`,
    (v) => (location.href = v.startsWith("quotes:") ? `?${key === "rewire" ? "" : `job=${key}&`}quotes=${v.slice(7)}` : `/contractors/booking.html?state=${v}`)
  );
  function syncPicker() { picker?.set(`quotes:${arrived.size}`); }

  paintHead();
  paintTags();

  // "Learn how payment works" opens the explainer in place
  const how = document.querySelector(".qt__how-btn");
  const steps = how && document.getElementById(how.getAttribute("aria-controls"));
  how?.addEventListener("click", () => {
    const open = how.getAttribute("aria-expanded") !== "true";
    how.setAttribute("aria-expanded", String(open));
    steps.hidden = !open;
    if (open && !reduce) gsap.from(steps.children, { autoAlpha: 0, x: -8, duration: 0.35, stagger: 0.08, ease: "power2.out", clearProps: "all" });
  });
}

function noRequest() {
  document.title = "Request not found · Hilora";
  document.querySelectorAll('[data-job="title"]').forEach((el) => (el.textContent = "Request not found"));
  document.querySelector(".qt__title").textContent = "We couldn’t find this request";
  document.querySelector(".qt__sub").innerHTML = `It may have been removed, or the link is incomplete. <a href="/contractors/jobs.html" class="qt__back">Go to My jobs</a>`;
  document.querySelector(".qt__job-body").innerHTML = "";
}

/* =============================== CHECKOUT =============================== */
const METHODS = {
  card: { title: "Pay with your card in Paystack’s secure window", text: "Visa, Mastercard and Verve. Your bank may send you a one-time code to approve it." },
  bank: { title: "Paystack gives you a one-time account number", text: (t) => `Transfer exactly ${t} from any Nigerian bank app. We confirm it automatically, usually within a few minutes.` },
  ussd: { title: "Paystack shows you a code to dial", text: "Choose your bank, dial the code on the phone linked to your account and follow the prompts. No internet needed." },
};

export function initCheckout() {
  const params = new URLSearchParams(location.search);
  let id = params.get("q");
  let key = params.get("job") || QUOTES[id]?.job || "rewire";
  let q = requestFor(key) && quoteOf(key, id);
  if (!q) [id, key, q] = ["chinedu", "rewire", QUOTES.chinedu];
  const job = requestFor(key);
  const totalText = naira(q.price + SERVICE_FEE);
  const bind = (key, value) => document.querySelectorAll(`[data-bind="${key}"]`).forEach((el) => (el.textContent = value));
  bind("name", q.name);
  bind("first", q.name.split(" ")[0]);
  bind("job", job.short);
  bind("address", job.address);
  bind("start", q.startTime);
  bind("quote", naira(q.price));
  bind("total", totalText);

  if (key !== "rewire") {
    document.querySelector(".co-back").href = `/contractors/quotes.html?job=${key}`;
    document.querySelector(".co-done .co-cta").href = `/contractors/booking.html?job=${key}`;
  }

  /* the rules, in the words used on the booking page */
  document.querySelector("[data-rules]").addEventListener("click", () => openInfo("Cancellation rules", `
    <h3>Before ${q.name.split(" ")[0]} accepts</h3><p>Cancelling is free. You get the full ${totalText} back.</p>
    <h3>After they accept, before work starts</h3><p>You get ${naira(q.price)} back. The ${naira(SERVICE_FEE)} service fee isn’t refunded.</p>
    <h3>If they don’t accept</h3><p>We cancel the booking and you get the full ${totalText} back.</p>
    <h3>Once work has started</h3><p>Report a problem on the booking page. We hold your payment while we look at both sides.</p>
    <p>Refunds go back the way you paid and usually arrive within 5 to 10 working days.</p>`));

  // payment method: a radio group
  const radios = [...document.querySelectorAll(".co-method")];
  const next = document.querySelector(".co-next");
  function choose(btn, { focus = false } = {}) {
    radios.forEach((r) => {
      const on = r === btn;
      r.setAttribute("aria-checked", String(on));
      r.tabIndex = on ? 0 : -1;
    });
    if (focus) btn.focus();
    const m = METHODS[btn.dataset.method];
    next.querySelector(".co-ico").className = `co-ico co-ico--${btn.dataset.method}`;
    next.querySelector(".co-next__title").textContent = m.title;
    next.querySelector(".co-next__text").textContent = typeof m.text === "function" ? m.text(totalText) : m.text;
    if (!reduce) gsap.fromTo(next.children, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.05, ease: "power2.out" });
  }
  radios.forEach((r, i) => {
    r.addEventListener("click", () => choose(r));
    r.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      choose(radios[(i + step + radios.length) % radios.length], { focus: true });
    });
  });

  // pay → "Payment received"
  const cta = document.querySelector(".co-pay__form .co-cta");
  const form = document.querySelector(".co-pay__form");
  const done = document.querySelector(".co-done");
  cta.addEventListener("click", () => {
    if (cta.classList.contains("is-busy")) return; // one payment only, however often it's pressed
    cta.classList.add("is-busy");
    cta.setAttribute("aria-busy", "true");
    setTimeout(() => {
      try {
        if (key !== "rewire") {
          sessionStorage.setItem(`hilora:booked-${key}`, id); // job-other.js picks it up
          const other = JSON.parse(sessionStorage.getItem("hilora:other-jobs") || "{}");
          ["", "-kept", "-report", "-review"].forEach((x) => delete other[key + x]); // a fresh booking, even after cancelling one
          sessionStorage.setItem("hilora:other-jobs", JSON.stringify(other));
        } else {
          sessionStorage.setItem("hilora:booking", id || "chinedu");
          sessionStorage.setItem("hilora:job-state", "waiting"); // the booking page starts here
          ["hilora:cancel-fee", "hilora:job-hold", "hilora:job-review"].forEach((k) => sessionStorage.removeItem(k));
        }
      } catch {}
      form.hidden = true;
      done.hidden = false;
      document.querySelector(".co-back").hidden = true;
      done.querySelector(".co-pay__title").focus();
      if (reduce) return;
      const path = done.querySelector(".co-done__tick path");
      const len = path.getTotalLength();
      gsap.timeline()
        .from(done.children, { autoAlpha: 0, y: 12, duration: 0.45, stagger: 0.06, ease: "power3.out", clearProps: "all" })
        .fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, 0.15);
    }, 1400);
  });
}
