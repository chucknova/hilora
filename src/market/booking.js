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
 *   - `?quotes=1|2|3` jumps to that state (for reviews and handoff).
 *   - "Learn how payment works" opens the three-step explainer in place.
 *   - Book and pay → checkout.html?q=<id>.
 *
 * Checkout
 *   - Fills the booking from data.js (`?q=` picks the quote).
 *   - Card / Bank transfer / USSD is a radio group (click or arrow keys); the
 *     panel below swaps its icon and wording.
 *   - Continue to pay: the button shows a spinner (stands in for Paystack's
 *     window), then the form gives way to "Payment received", with the money
 *     held by Hilora and the next step (the contractor confirming).
 *
 * Reduced motion: same states, no movement or count-up.
 */
import { gsap } from "gsap";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const icon = { price: "/assets/market/i-sell.svg", start: "/assets/market/i-event.svg", rated: "/assets/market/i-star-rounded.svg" };
const tagText = { price: "Lowest price", start: "Earliest start", rated: "Highest rated" };

/* =============================== QUOTES =============================== */
export function initQuotes() {
  const cards = [...document.querySelectorAll(".qcard")];
  const title = document.querySelector(".qt__title");
  const sub = document.querySelector(".qt__sub");
  const total = cards.length;
  const forced = Number(new URLSearchParams(location.search).get("quotes")) || 0;
  const arrived = new Set();

  const waitingHTML = (q) => `
    <div class="qcard__who"><img src="${q.photo}" alt="" /><div><p class="qcard__name">${q.name}</p><p class="qcard__meta">${q.area} · ${q.jobs} jobs done</p></div></div>
    <span class="qcard__waiting">Waiting for a quote</span>`;
  const quoteHTML = (id, q) => `
    <div class="qcard__who"><img src="${q.photo}" alt="" /><div><p class="qcard__name">${q.name}</p><p class="qcard__meta">${q.area} · ${q.jobs} jobs done</p></div></div>
    <div class="qcard__body">
      <div><p class="qcard__price" data-price="${q.price}">${naira(q.price)}</p><ul class="qcard__tags" aria-label="Highlights"></ul></div>
      <dl class="qcard__rows"><div><dt>I can start</dt><dd>${q.start}</dd></div><div><dt>It will take</dt><dd>${q.takes}</dd></div></dl>
      <div class="qcard__note"><p class="qcard__note-label">Note from contractor</p><p class="qcard__note-text">“${q.note}”</p></div>
    </div>
    <div class="qcard__actions">
      <a class="qcard__book" href="/contractors/checkout.html?q=${id}">Book and pay<span class="sr-only"> with ${q.name}</span></a>
      <a class="qcard__msg" href="/contractors/messages.html?thread=${id}">Message<span class="sr-only"> ${q.name}</span></a>
    </div>`;

  function paintHead() {
    const n = arrived.size;
    const left = total - n;
    title.textContent = n === total ? "Your quotes are in" : `${n} of ${total} quotes in`;
    sub.textContent =
      n === total
        ? `You sent this request to ${total} electricians. All quotes are in.`
        : `You sent this request to ${total} electricians. Waiting on ${left} more. You can book now or wait.`;
  }

  function paintTags() {
    cards.forEach((c) => c.querySelector(".qcard__tags")?.replaceChildren());
    if (arrived.size < 2) return;
    const ids = [...arrived];
    const best = (score) => ids.reduce((a, b) => (score(QUOTES[b]) < score(QUOTES[a]) ? b : a));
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
    const q = QUOTES[id];
    arrived.add(id);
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

  cards.forEach((card, i) => {
    const q = QUOTES[card.dataset.id];
    const now = forced ? i < forced : Number(card.dataset.arrive) === 0;
    if (now) {
      arrived.add(card.dataset.id);
      card.innerHTML = quoteHTML(card.dataset.id, q);
    } else {
      card.classList.add("is-waiting");
      card.innerHTML = waitingHTML(q);
      if (!forced) setTimeout(() => arrive(card), Number(card.dataset.arrive) * 1000);
    }
  });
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

/* =============================== CHECKOUT =============================== */
const METHODS = {
  card: { title: "Pay with your card in Paystack’s secure window", text: "Visa, Mastercard and Verve. Your bank may send you a one-time code to approve it." },
  bank: { title: "Paystack gives you a one-time account number", text: (t) => `Transfer exactly ${t} from any Nigerian bank app. We confirm it automatically, usually within a few minutes.` },
  ussd: { title: "Paystack shows you a code to dial", text: "Choose your bank, dial the code on the phone linked to your account and follow the prompts. No internet needed." },
};

export function initCheckout() {
  const id = new URLSearchParams(location.search).get("q");
  const q = QUOTES[id] || QUOTES.chinedu;
  const totalText = naira(q.price + SERVICE_FEE);
  const bind = (key, value) => document.querySelectorAll(`[data-bind="${key}"]`).forEach((el) => (el.textContent = value));
  document.querySelector('[data-bind="photo"]').src = q.photo;
  bind("name", q.name);
  bind("first", q.name.split(" ")[0]);
  bind("rating", `${q.rating} (${q.reviews} reviews)`);
  bind("area", q.area);
  bind("start", q.startTime);
  bind("takes", q.takes);
  bind("quote", naira(q.price));
  bind("total", totalText);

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
        sessionStorage.setItem("hilora:booking", id || "chinedu");
        sessionStorage.setItem("hilora:job-state", "waiting"); // the booking page starts here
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
