/**
 * BOOKING PAGE (J12-06a–k) — renders one of the states from job-states.js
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
 * of them; it shows in development, or with ?preview in the URL.
 */
import { gsap } from "gsap";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";
import { states, payment } from "./job-states.js";
import { byId } from "./contractors.js";
import { askPay, paintContractor, paintExtra, paintFacts, openDecision, quote, setupCancel, setupPayment, setupReview } from "./parts.js";
import { photoRow } from "./viewer.js";
import { initReport } from "./report.js";
import { initOtherJob } from "./job-other.js";
import { BOOKING_STEPS, previewPicker } from "./preview.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY = "hilora:job-state";
const store = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
};
// each step has its own icon; a step only shows a tick once it is completed
const ICON = { booked: "booked", working: "build", check: "fact", done: "task" };
const CHECK_ICON = (mode, step) => (mode === "done" ? "check" : mode === "alert" ? "report" : ICON[step]);

export function initJob() {
  /* the other jobs on My jobs open as ?job=<id>, and never touch this booking's state */
  const asked = new URLSearchParams(location.search).get("job");
  if (asked && !["live", "rewire"].includes(asked)) return initOtherJob(asked, new URLSearchParams(location.search));
  const id = store.get("hilora:booking") || "chinedu";
  const c = { ...byId(id), ...(QUOTES[id] || QUOTES.chinedu) };
  /* what a cancellation gives back: the fee is kept once the contractor accepted */
  const money = () => ({ rest: naira(c.price - 25000), quote: naira(c.price), total: naira(c.price + SERVICE_FEE), back: naira(c.price + (store.get("hilora:cancel-fee") === "kept" ? 0 : SERVICE_FEE)) });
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
  const holdText = `${m.quote} on hold`;
  const HOLDS = ["booked", "working", "working-empty", "check"];

  function paintTrack(st, animate) {
    const steps = [...status.querySelectorAll(".jb-track li")];
    steps.forEach((li, i) => {
      const mode = st.track[li.dataset.step];
      const was = li.dataset.mode;
      li.dataset.mode = mode;
      li.querySelector(".jb-ico").className = `jb-ico jb-ico--${CHECK_ICON(mode, li.dataset.step)}`;
      li.setAttribute("aria-current", mode === "now" || mode === "alert" ? "step" : "false");
      if (animate && was && was !== mode && !reduce) {
        gsap.fromTo(li.querySelector(".jb-track__dot"), { scale: 0.7 }, { scale: 1, duration: 0.45, delay: i * 0.12, ease: "back.out(2.4)" });
      }
    });
  }

  function render(name, { animate = false, focus = false } = {}) {
    const st = ALL[name];
    current = name;
    store.set(KEY, st.plain ? "booked" : name); // the plain look is only a preview
    clearTimeout(autoTimer);
    document.body.dataset.state = name;

    paintContractor({ person: c, reveal: st.reveal, message: st.message, note: st.note, ...(st.plain && { plain: true }) });
    paintExtra({ left: st.left, html: st.actions });
    paintFacts([st.when || "Thu 19 to Sat 21 Nov, from 8am", "14 Akinola Street, Yaba, Lagos", onHold && HOLDS.includes(name) ? holdText : st.money]);
    paintTrack(st, animate);
    $(".jb-status__title").textContent = st.title;
    $(".jb-status__sub").textContent = st.sub;
    const help = $(".jb-help");
    help.querySelector("strong").textContent = st.help.title;
    help.querySelector(".jb-link__sub").textContent = st.help.sub;
    body.innerHTML = st.body;
    if (name === "done-reviewed") showOwnReview();
    if (name === "problem") showOwnReport();
    setupReview((review) => {
      store.set("hilora:job-review", JSON.stringify({ ...review, from: current }));
      go("done-reviewed", "Thanks, your review is posted.");
    });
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
    if (r.text) text.outerHTML = quote(r.text);
    else text.remove();
    body.querySelector(".jb-meta").textContent = "Today";
    if (r.from === "done-auto" || r.from === "resolved") {
      $(".jb-status__sub").textContent = ALL[r.from].sub;
      $(".jb-facts-row li:last-child span").lastChild.textContent = ALL[r.from].money;
    }
  }

  let sentPhotos = []; // kept until you leave the page
  /* your report, in your own words when you sent one in this visit */
  function showOwnReport() {
    const text = store.get("hilora:job-report");
    if (!text) return;
    body.querySelector(".jb-quote").outerHTML = quote(text) + photoRow(sentPhotos, { title: "Your photos" });
    body.querySelector(".jb-meta").textContent = "Sent today";
  }

  // payment details (J12-16a–e): the Payment row opens a breakdown for this state
  const openPayment = setupPayment(() => payment(current, c, m, { hold: onHold }));

  // help and reports (J12-15, J12-10, J12-14): one dialog, see report.js
  const report = initReport({
    context: "booking",
    data: { short: c.first, job: "Full rewire of a 3-bedroom flat · Booking HB-2611-0418", business: c.business, quote: m.quote, photo: c.photo },
    onJob: (text, photos) => { sentPhotos = photos; store.set("hilora:job-report", text); go("problem", "Problem reported. Hilora is reviewing it."); },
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
  $(".jb__main").addEventListener("click", (e) => {
    if (e.target.closest("[data-report]")) return report.openJob();
    if (e.target.closest("[data-receipt]")) return openPayment();
    if (e.target.closest("[data-decision]"))
      return openDecision({ first: c.first, date: "Fri 27 Nov", back: "₦25,000", kept: m.rest, said: store.get("hilora:job-report") || "Two sockets in bedroom 2 don’t work and the board cover is loose.", found: `The photos show two sockets that need rework. ${c.first} didn’t come back to fix them, so we refunded the cost of that part. The rest of the job was tested and works.` });
    if (e.target.closest("[data-confirm]")) askPay(c.first, c.price).then((ok) => ok && go("done-review", `Thanks. ${c.first} has been paid.`));
  });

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

  // prototype-only: jump to any step, from the first quote to the review
  const picker = previewPicker(
    [["Quotes", [["quotes:0", "Getting quotes"], ["quotes:1", "1 quote received"], ["quotes:3", "All quotes received"]]],
      ["Booking", [...BOOKING_STEPS.slice(0, 2), ["booked-plain", ALL["booked-plain"].label], BOOKING_STEPS[2], ["working-empty", ALL["working-empty"].label], ...BOOKING_STEPS.slice(3)]]],
    current,
    (v) => (v.startsWith("quotes:") ? (location.href = `/contractors/quotes.html?quotes=${v.slice(7)}`) : go(v))
  );
  function syncPicker() { picker.set(current); }

  render(current);
  if (params.has("cancel") && ALL[current].help.kind === "cancel") startCancel(); // from My jobs
  if (params.has("receipt")) openPayment();
}
