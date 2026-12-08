/**
 * BOOKING PAGE (J12-06a–k) — renders one of twelve states from job-states.js
 *
 * Which state:  ?state=<name>  →  else the last state reached in this tab
 *               (sessionStorage "hilora:job-state")  →  else "working"
 *               (checkout saves "waiting" on payment). The contractor comes from the
 *               checkout ("hilora:booking", default Chinedu).
 *
 * The page moves on by itself where the real product would:
 *   - waiting  → after ~8s the contractor confirms → booked. The business
 *                name is revealed (the blurred name sharpens in), call and
 *                message appear.
 * and by the person's actions:
 *   - Confirm job is done → done-review
 *   - Report a problem → the report form (report.js) → problem
 *   - Need help → "How can we help?" (job problem or the contractor's behaviour)
 *   - Cancel booking → reason dialog (H4) → cancelled
 *   - Posting a review → done-reviewed
 *
 * Motion on a state change: the tracker fills step by step to the new state,
 * the status text crossfades, the right column's cards rise in. A short toast
 * confirms actions. Fades use opacity only, so focus can move to the new
 * heading straight away. Reduced motion: instant.
 *
 * A "Preview state" picker (bottom right) lets reviewers jump between all
 * twelve; it shows in development, or with ?preview in the URL.
 */
import { gsap } from "gsap";
import { QUOTES, SERVICE_FEE, naira } from "./data.js";
import { states, payment } from "./job-states.js";
import { initReport } from "./report.js";
import { initOtherJob } from "./job-other.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const KEY = "hilora:job-state";
const store = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} },
};
// each step has its own icon; a step only shows a tick once it is completed
const ICON = { booked: "booked", working: "working", check: "fact", done: "task" };

export function initJob() {
  /* the other jobs on My jobs open as ?job=<id>, and never touch this booking's state */
  const asked = new URLSearchParams(location.search).get("job");
  if (asked && asked !== "live") return initOtherJob(asked, new URLSearchParams(location.search));
  const id = store.get("hilora:booking") || "chinedu";
  const c = { id, ...(QUOTES[id] || QUOTES.chinedu) };
  const m = { quote: naira(c.price), total: naira(c.price + SERVICE_FEE) };
  const ALL = states(c, m);
  const params = new URLSearchParams(location.search);
  /* with nothing saved, the booking is mid-job, as My jobs shows it */
  let current = ALL[params.get("state")] ? params.get("state") : ALL[store.get(KEY)] ? store.get(KEY) : "working";
  let autoTimer = 0;

  const $ = (s, r = document) => r.querySelector(s);
  const status = $(".jb-status");
  const right = $(".jb__right");
  const who = $(".jb-who");
  const toast = $(".jb-toast");
  const short = c.business.split(" ").slice(0, 2).join(" ");

  function paintWho(st) {
    const hidden = !st.reveal;
    $(".jb-status__photo").src = c.photo;
    $(".jb-status__name").textContent = hidden ? "Licensed electrician" : c.business;
    who.innerHTML = `
      <img src="${c.photo}" width="48" height="48" alt="" />
      <div class="jb-who__copy">
        <p class="jb-who__name">${hidden ? `Licensed electrician, ${c.area}` : c.business}</p>
        <p class="jb-who__meta"><span class="jb-star" aria-hidden="true">★</span> ${c.rating} · ${hidden ? st.whoNote || "Name and number shown once they confirm" : c.name}</p>
      </div>
      ${st.calls ? `<a href="tel:+2348030000000" class="jb-round" aria-label="Call ${c.business}"><i class="jb-ico jb-ico--call" aria-hidden="true"></i></a><a href="/contractors/messages.html?thread=${c.id}" class="jb-round jb-round--dark" aria-label="Message ${c.business}"><i class="jb-ico jb-ico--chat" aria-hidden="true"></i></a>` : ""}`;
    who.classList.toggle("is-hidden", hidden);
  }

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

    paintWho(st);
    paintTrack(st, animate);
    $(".jb-status__title").textContent = st.title;
    $(".jb-status__sub").textContent = st.sub;
    const pill = $(".jb-status__pill");
    pill.textContent = st.pill || "";
    pill.hidden = !st.pill;
    $(".jb-pay .jb-link__sub").textContent = st.pay;
    const help = $(".jb-help");
    help.querySelector("strong").textContent = st.help.title;
    help.querySelector(".jb-link__sub").textContent = st.help.sub;
    help.classList.toggle("jb-help--cancel", st.help.kind === "cancel");
    right.innerHTML = st.right;
    if (name === "done-reviewed") showOwnReview();
    if (onHold && HOLDS.includes(name)) $(".jb-pay .jb-link__sub").textContent = `${m.quote} on hold while Hilora reviews`;
    initReview();
    syncPicker();

    if (animate && !reduce) {
      gsap.from([".jb-status__who", ".jb-status__title", ".jb-status__sub", ".jb-status__pill"], { opacity: 0, y: 8, duration: 0.4, stagger: 0.05, ease: "power2.out", clearProps: "all" });
      gsap.from(right.children, { opacity: 0, y: 16, duration: 0.5, stagger: 0.08, delay: 0.15, ease: "power3.out", clearProps: "all" });
      if (st.reveal && !ALL[previous]?.reveal) {
        // the business name sharpens in once the contractor confirms
        gsap.from([".jb-status__name", ".jb-who__name", ".jb-who__meta"], { filter: "blur(6px)", autoAlpha: 0.3, duration: 0.8, ease: "power2.out", clearProps: "all" });
      }
    }
    // a frame later, so a closing dialog handing focus back can't override it
    if (focus) requestAnimationFrame(() => $(".jb-status__title").focus());

    // the contractor confirms by themselves a few seconds after payment
    if (name === "waiting" && !params.get("state")) {
      autoTimer = setTimeout(() => go("booked", `${c.business} confirmed your booking.`), 8000);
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

  /* set when a contractor report asks to hold the payment; kept for the session */
  let onHold = store.get("hilora:job-hold") === "1";
  const HOLDS = ["booked", "working", "working-empty", "check"];

  /* the review you posted, with what led to it (confirmed, paid automatically or after a decision) */
  function showOwnReview() {
    let r = null;
    try { r = JSON.parse(store.get("hilora:job-review")); } catch {}
    if (!r) return;
    const stars = right.querySelector(".stars--gold");
    stars.style.setProperty("--rating", r.stars);
    stars.setAttribute("aria-label", `${r.stars} out of 5`);
    const text = stars.nextElementSibling;
    if (r.text) text.textContent = r.text;
    else text.remove();
    right.querySelector(".jb-meta").textContent = "Today";
    if (r.from === "done-auto" || r.from === "resolved") {
      $(".jb-status__sub").textContent = ALL[r.from].sub;
      $(".jb-pay .jb-link__sub").textContent = ALL[r.from].pay;
    }
  }

  // payment details (J12-16a–e): the Payment row opens a breakdown for this state
  const pd = $(".pd");
  $(".jb-pay").addEventListener("click", (e) => {
    e.preventDefault();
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
    data: { short, business: c.business, quote: m.quote, photo: c.photo },
    onJob: () => go("problem", "Problem reported. Hilora is reviewing it."),
    onContractor: ({ hold }) => {
      say("Report sent. We’ll email you within 2 working days.");
      if (hold) {
        onHold = true;
        store.set("hilora:job-hold", "1");
        $(".jb-pay .jb-link__sub").textContent = `${m.quote} on hold while Hilora reviews`;
      }
    },
  });

  // actions inside the right column
  right.addEventListener("click", (e) => {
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
    const form = right.querySelector(".jb-review");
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

  // bottom-left row: cancel opens the reason dialog
  const cancel = $(".jb-cancel");
  const cancelForm = cancel.querySelector("form");
  const cancelBtn = cancelForm.querySelector('[value="cancel"]');
  cancel.querySelectorAll('[data-bind="business"]').forEach((el) => (el.textContent = short));
  cancel.querySelectorAll('[data-bind="refund"]').forEach((el) => (el.textContent = m.total));
  $(".jb-help").addEventListener("click", (e) => {
    e.preventDefault();
    if (!$(".jb-help").classList.contains("jb-help--cancel")) return report.openHelp();
    cancelForm.reset();
    cancelBtn.disabled = true;
    cancel.showModal();
  });
  cancelForm.addEventListener("change", () => (cancelBtn.disabled = !cancelForm.reason.value));
  cancel.addEventListener("close", () => {
    if (cancel.returnValue === "cancel") go("cancelled", "Booking cancelled. Your refund is on its way.");
  });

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
}
