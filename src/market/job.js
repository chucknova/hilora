/**
 * BOOKING PAGE (J12-06a–k) — renders one of twelve states from job-states.js
 *
 * Which state:  ?state=<name>  →  else the last state reached in this tab
 *               (sessionStorage "hilora:job-state")  →  else "working"
 *               (checkout saves "waiting" on payment). The contractor comes from the
 *               checkout ("hilora:booking", default Chinedu).
 *
 * The page moves on by itself where the real product would:
 *   - waiting  → after ~8s the contractor accepts → booked. Their
 *                business name, logo, cover photo and call button appear.
 * and by the person's actions:
 *   - Confirm job is done → done-review
 *   - Report a problem → the report form (report.js) → problem
 *   - Need help → "How can we help?" (job problem or the contractor's behaviour)
 *   - Cancel booking → reason dialog (H4) → cancelled. Free until the
 *     contractor accepts; after that the service fee is kept
 *   - Posting a review → done-reviewed
 *
 * Motion on a state change: the tracker fills step by step to the new state,
 * the status text crossfades, the cards under it rise in. A short toast
 * confirms actions. Fades use opacity only, so focus can move to the new
 * heading straight away. Reduced motion: instant.
 *
 * A "Preview state" picker (bottom right) lets reviewers jump between all
 * twelve; it shows in development, or with ?preview in the URL.
 */
import { gsap } from "gsap";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";
import { states, payment } from "./job-states.js";
import { byId } from "./contractors.js";
import { paintContractor, paintFacts, setupCancel } from "./parts.js";
import { initReport } from "./report.js";
import { initOtherJob } from "./job-other.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY = "hilora:job-state";
const store = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
};
// each step has its own icon; a step only shows a tick once it is completed
const ICON = { booked: "booked", working: "build", check: "fact", done: "task" };

export function initJob() {
  /* the other jobs on My jobs open as ?job=<id>, and never touch this booking's state */
  const asked = new URLSearchParams(location.search).get("job");
  if (asked && asked !== "live") return initOtherJob(asked, new URLSearchParams(location.search));
  const id = store.get("hilora:booking") || "chinedu";
  const c = { ...byId(id), ...(QUOTES[id] || QUOTES.chinedu) };
  /* what a cancellation gives back: the fee is kept once the contractor accepted */
  const money = () => ({ quote: naira(c.price), total: naira(c.price + SERVICE_FEE), back: naira(c.price + (store.get("hilora:cancel-fee") === "kept" ? 0 : SERVICE_FEE)) });
  let m = money();
  let ALL = states(c, m);
  const params = new URLSearchParams(location.search);
  /* with nothing saved, the booking is mid-job, as My jobs shows it */
  let current = ALL[params.get("state")] ? params.get("state") : ALL[store.get(KEY)] ? store.get(KEY) : "working";
  let autoTimer = 0;

  const $ = (s, r = document) => r.querySelector(s);
  const status = $(".jb-status");
  const body = $(".jb__body");
  const toast = $(".jb-toast");

  /* set when a contractor report asks to hold the payment; kept for the session */
  let onHold = store.get("hilora:job-hold") === "1";
  const holdText = `${m.quote} on hold while Hilora reviews`;
  const HOLDS = ["booked", "working", "working-empty", "check"];

  function paintTrack(st, animate) {
    const steps = [...status.querySelectorAll(".jb-track li")];
    steps.forEach((li, i) => {
      const mode = st.track[li.dataset.step];
      const was = li.dataset.mode;
      li.dataset.mode = mode;
      li.querySelector(".jb-ico").className = `jb-ico jb-ico--${mode === "done" ? "check" : ICON[li.dataset.step]}`;
      li.setAttribute("aria-current", mode === "now" || mode === "alert" ? "step" : "false");
      if (animate && was && was !== mode && !reduce) {
        gsap.fromTo(li.querySelector(".jb-track__dot"), { scale: 0.7 }, { scale: 1, duration: 0.45, delay: i * 0.12, ease: "back.out(2.4)" });
      }
    });
  }

  function render(name, { animate = false, focus = false } = {}) {
    const st = ALL[name];
    current = name;
    store.set(KEY, name);
    clearTimeout(autoTimer);
    document.body.dataset.state = name;

    paintContractor({ person: c, reveal: st.reveal, message: st.message });
    paintFacts(["Thu 19 to Sat 21 Nov, from 8am", "14 Akinola Street, Yaba, Lagos", onHold && HOLDS.includes(name) ? holdText : st.money]);
    paintTrack(st, animate);
    $(".jb-status__title").textContent = st.title;
    $(".jb-status__sub").textContent = st.sub;
    const help = $(".jb-help");
    help.querySelector("strong").textContent = st.help.title;
    help.querySelector(".jb-link__sub").textContent = st.help.sub;
    body.innerHTML = st.body;
    if (name === "done-reviewed") showOwnReview();
    initReview();
    syncPicker();

    if (animate && !reduce) {
      gsap.from([".jb-status__title", ".jb-status__sub", ".jb-facts-row"], { opacity: 0, y: 8, duration: 0.4, stagger: 0.05, ease: "power2.out", clearProps: "all" });
      gsap.from(body.children, { opacity: 0, y: 16, duration: 0.5, stagger: 0.08, delay: 0.15, ease: "power3.out", clearProps: "all" });
      if (st.reveal && !ALL[previous]?.reveal) {
        // the cover and the business name come in once the contractor accepts
        gsap.from([".jb-who__cover img", ".jb-who__biz", ".jb-round"], { opacity: 0, duration: 0.7, stagger: 0.12, ease: "power2.out", clearProps: "all" });
      }
    }
    // a frame later, so a closing dialog handing focus back can't override it
    if (focus) requestAnimationFrame(() => $(".jb-status__title").focus());

    // the contractor accepts by themselves a few seconds after payment
    if (name === "waiting" && !params.get("state")) {
      autoTimer = setTimeout(() => go("booked", `${c.first} accepted your booking.`), 8000);
    }
  }

  let previous = current;
  function go(name, message) {
    previous = current;
    render(name, { animate: true, focus: true });
    if (message) say(message);
  }

  function say(text) {
    toast.textContent = text;
    toast.hidden = false;
    if (!reduce) gsap.fromTo(toast, { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35, ease: "power3.out" });
    clearTimeout(say.t);
    say.t = setTimeout(() => {
      if (reduce) return (toast.hidden = true);
      gsap.to(toast, { autoAlpha: 0, y: 8, duration: 0.3, onComplete: () => (toast.hidden = true) });
    }, 3800);
  }


  /* the review you posted, with what led to it (confirmed, paid automatically or after a decision) */
  function showOwnReview() {
    let r = null;
    try { r = JSON.parse(store.get("hilora:job-review")); } catch {}
    if (!r) return;
    const stars = body.querySelector(".stars--gold");
    stars.style.setProperty("--rating", r.stars);
    stars.setAttribute("aria-label", `${r.stars} out of 5`);
    const text = stars.nextElementSibling;
    if (r.text) text.textContent = r.text;
    else text.remove();
    body.querySelector(".jb-meta").textContent = "Today";
    if (r.from === "done-auto" || r.from === "resolved") {
      $(".jb-status__sub").textContent = ALL[r.from].sub;
      $(".jb-facts-row li:last-child span").lastChild.textContent = ALL[r.from].money;
    }
  }

  // payment details (J12-16a–e): the Payment row opens a breakdown for this state
  const pd = $(".pd");
  $(".jb-pay").addEventListener("click", () => {
    const p = payment(current, c, m, { hold: onHold });
    $(".pd__label", pd).textContent = p.label;
    $(".pd__num", pd).textContent = p.amount;
    const badge = $(".pd__badge", pd);
    badge.textContent = p.badge.text;
    badge.dataset.tone = p.badge.tone;
    $(".pd-steps", pd).innerHTML = p.steps
      .map((st) => `<li data-mode="${st.mode}"${st.mode === "now" || st.mode === "hold" ? ' aria-current="step"' : ""}><strong>${st.title}</strong><span>${st.sub}</span></li>`)
      .join("");
    $(".pd-sum", pd).innerHTML =
      p.rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") +
      `<div class="pd-sum__total"><dt>${p.total[0]}</dt><dd>${p.total[1]}</dd></div>`;
    pd.dataset.receipt = JSON.stringify(p);
    pd.showModal();
    if (!reduce) gsap.from($(".pd-steps", pd).children, { opacity: 0, x: -8, duration: 0.35, stagger: 0.08, delay: 0.1, ease: "power2.out", clearProps: "all" });
  });
  pd.addEventListener("click", (e) => {
    if (e.target === pd || e.target.closest("[data-close]")) pd.close();
  });
  // a simple printable receipt (HTML file) for the prototype
  $(".pd__receipt", pd).addEventListener("click", () => {
    const p = JSON.parse(pd.dataset.receipt);
    const rows = [...p.rows, p.total].map(([k, v]) => `<tr><td>${k}</td><td style="text-align:right">${v}</td></tr>`).join("");
    const html = `<!doctype html><meta charset="utf-8"><title>Hilora receipt HB-2611-0418</title><body style="font:16px/1.5 system-ui;max-width:560px;margin:40px auto;color:#0d0d5e"><h1 style="font-size:22px">Hilora receipt</h1><p>Booking HB-2611-0418 · Full rewire of a 3-bedroom flat<br>${c.business}<br>Visa ending 4417 · Paid Tue 17 Nov, 9:41am</p><p><strong>${p.label}: ${p.amount}</strong> (${p.badge.text})</p><table style="width:100%;border-collapse:collapse">${rows}</table></body>`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    a.download = "hilora-receipt-HB-2611-0418.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // help and reports (J12-15, J12-10, J12-14): one dialog, see report.js
  const report = initReport({
    context: "booking",
    data: { short: c.first, business: c.business, quote: m.quote, photo: c.photo },
    onJob: () => go("problem", "Problem reported. Hilora is reviewing it."),
    onContractor: ({ hold }) => {
      say("Report sent. We’ll email you within 2 working days.");
      if (hold) {
        onHold = true;
        store.set("hilora:job-hold", "1");
        $(".jb-facts-row li:last-child span").lastChild.textContent = holdText;
      }
    },
  });

  // actions inside the cards
  body.addEventListener("click", (e) => {
    const rep = e.target.closest("[data-report]");
    if (rep) {
      e.preventDefault();
      return report.openJob();
    }
    const btn = e.target.closest("[data-go]");
    if (!btn) return;
    e.preventDefault();
    go(btn.dataset.go, btn.dataset.toast);
  });

  // inline review: stars → optional text → post
  function initReview() {
    const form = body.querySelector(".jb-review");
    if (!form) return;
    const words = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
    const word = form.querySelector(".jb-stars__word");
    form.addEventListener("change", (e) => {
      if (e.target.name !== "stars") return;
      const n = Number(e.target.value);
      form.querySelectorAll(".jb-stars label").forEach((l, i) => l.classList.toggle("is-on", i < n));
      word.textContent = words[n];
      form.querySelector('button[type="submit"]').disabled = false;
      const more = [form.querySelector(".jb-review__text"), form.querySelector(".jb-review__as")];
      if (more[0].hidden) {
        more.forEach((el) => (el.hidden = false));
        if (!reduce) gsap.from(more, { autoAlpha: 0, y: 8, duration: 0.35, stagger: 0.06, ease: "power2.out", clearProps: "all" });
      }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      store.set("hilora:job-review", JSON.stringify({ stars: Number(form.stars.value), text: form.text.value.trim(), from: current }));
      go("done-reviewed", "Thanks, your review is posted.");
    });
  }

  // the row under Payment: cancel while it's still allowed, otherwise help
  const openCancel = setupCancel((accepted) => {
    store.set("hilora:cancel-fee", accepted ? "kept" : "");
    m = money();
    ALL = states(c, m);
    go("cancelled", "Booking cancelled. Your refund is on its way.");
  });
  $(".jb-help").addEventListener("click", () => {
    if (ALL[current].help.kind !== "cancel") return report.openHelp();
    startCancel();
  });
  const startCancel = () => openCancel(c.first, c.price, ALL[current].reveal);

  // prototype-only: jump between states
  function initPicker() {
    if (!import.meta.env?.DEV && !params.has("preview")) return null;
    const wrap = document.createElement("label");
    wrap.className = "jb-picker";
    wrap.innerHTML = `<span>Preview state</span><select>${Object.entries(ALL).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join("")}</select>`;
    document.body.appendChild(wrap);
    wrap.querySelector("select").addEventListener("change", (e) => go(e.target.value));
    return wrap.querySelector("select");
  }
  const picker = initPicker();
  function syncPicker() { if (picker) picker.value = current; }

  render(current);
  if (params.has("cancel") && ALL[current].help.kind === "cancel") startCancel(); // from My jobs
}
