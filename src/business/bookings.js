/**
 * YOUR BOOKINGS — Figma J13-08, J13-11 paywall, J13-12b subscribed.
 *
 * Three tabs. "Upcoming and active" holds the design's three bookings;
 * Completed and Cancelled are sample data (bookings-data.js). Accept booking
 * moves a booking on to "Do the work"; Decline cancels it. Both ask first.
 *
 * Once the 3 free bookings are used (plan.js), Accept opens the J13-11
 * paywall instead. It can't be dismissed: subscribe (checkout.html) or decline.
 * Checkout comes back with ?subscribed=<id> for the J13-12b receipt.
 * A lapsed plan (J13-13b) also needs the paywall; its wording then asks to
 * renew (filled in) and checkout comes back with ?renewed=<id> and a toast.
 * J13-11a to 11c: the first 3 are used up and jobs carry on; then December, when 1
 * free booking comes back; then that one used too (plan.js `month`).
 * Links: ?free=3 uses up the free bookings, ?paywall=<id> opens the paywall.
 * A "Preview state" picker (dev server or ?preview) switches between frames.
 */
import { gsap } from "gsap";
import { loadBookings, saveBooking, naira, tabOf, clock } from "./bookings-data.js";
import { initToast } from "./toast.js";
import { fadeClose, riseOpen } from "./dialogs.js";
import { countFree, loadPlan, planDates, savePlan, resetPlan, needsPlan, planStatus, setPlanState, settlePlan, subscribe, METHODS, FREE } from "./plan.js";
import { askAccept, askDecline } from "./decisions.js";
import { downloadReceipt, payments } from "./receipt.js";
import { previewPicker } from "../market/preview.js";
import { renderPlan } from "./sidebar.js";
import { confetti } from "./confetti.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const PAGE = 10;
const STEPS = ["Accept", "Do the work", "Customer checks", "Paid"];
/* how far along each state is: index of the current step (-1 = none) */
const NOW = { needs: 0, confirmed: 1, working: 1, check: 2, paid: 4, cancelled: -1, problem: 2, resolved: 4 };
const EMPTY = {
  active: "No upcoming bookings. New bookings show here once a customer books you.",
  completed: "No completed bookings yet.",
  cancelled: "No cancelled bookings.",
};

export function initBookings() {
  let all = loadBookings();
  let tab = "active";
  let sortBy = null; // design order until a sort is picked
  let shown = PAGE;
  const toast = initToast();

  const listEl = document.querySelector("[data-list]");
  const moreBtn = document.querySelector("[data-more]");
  const tabs = [...document.querySelectorAll("[data-tab]")];
  const inTab = (t) => all.filter((b) => tabOf(b) === t);

  /* ---------- one card ---------- */
  function next(b) {
    const S = b.she.charAt(0).toUpperCase() + b.she.slice(1);
    switch (b.state) {
      case "needs":
        return `${b.first} booked and paid. Accept by ${b.confirmBy} or the booking is cancelled and ${b.first} gets a full refund.`;
      case "confirmed":
        return `You’re expected at ${b.first}’s${b.place ? ` ${b.place}` : ""} on ${b.startDay} at ${b.startTime}. ${cap(b.her)} address and phone are in the booking.`;
      case "working":
        return `Day ${b.day} of ${b.days}. Send ${b.first} an update, then mark the job as done when you finish.`;
      case "check":
        return `You marked the job as done. ${S} ${b.she === "they" ? "have" : "has"} until ${b.autoPay} to check it, then you’re paid automatically.`;
      case "paid":
        return `${b.payout === "failed" ? `Payout failed on ${b.paidOn}, retrying` : b.payout === "way" ? `Sent to your bank on ${b.paidOn}` : `Paid to your bank on ${b.paidOn}`}.${b.rating ? ` ${b.first} rated you ${b.rating} ${b.rating === 1 ? "star" : "stars"}.` : ""}`;
      case "problem":
        if (!b.response) return `${b.first} reported a problem: ${b.report.reason.charAt(0).toLowerCase()}${b.report.reason.slice(1)}. Reply by ${b.report.replyBy}.`;
        return b.response.kind === "fix" ? `You’re going back on ${b.response.date}. ${b.first} confirms once it’s fixed.`
          : b.response.kind === "refund" ? `You offered a ${naira(b.response.amount)} refund. Waiting for ${b.first} to accept.`
          : "You disagreed with the report. Hilora decides by Fri 27 Nov.";
      case "resolved":
        return { fixed: `You fixed the problem and ${b.first} confirmed it.`, agreed: `${b.first} accepted your refund offer.`, kept: "Hilora decided the work was done as agreed.", partial: `Hilora decided on a partial refund to ${b.first}.`, refunded: `Hilora refunded ${b.first} in full.` }[b.outcome];
      default:
        return b.reason;
    }
  }
  function cardHTML(b) {
    const now = NOW[b.state];
    const steps = STEPS.map((label, i) => `<li class="${i < now ? "is-done" : i === now ? "is-now" : ""}"><span></span>${label}</li>`).join("");
    const refund = { kept: 0, fixed: 0, partial: 25000, refunded: b.amount, agreed: b.response?.amount ?? 20000 }[b.outcome] || 0;
    const amount = b.state === "paid" ? `${naira(b.amount)} paid`
      : b.state === "resolved" ? (refund >= b.amount ? `${naira(b.amount)} refunded` : `${naira(b.amount - refund)} paid`)
      : b.state === "cancelled" ? `${naira(b.amount)} refunded` : b.state === "problem" ? `${naira(b.amount)} on hold` : `${naira(b.amount)} held`;
    const pill = b.state === "needs" || (b.state === "problem" && !b.response) ? `<span class="bz-bk__pill"><img src="/assets/business/f3/i-dot.svg" width="7" height="7" alt="" />${b.state === "needs" ? "Needs you" : "Problem reported"}</span>`
      : b.state === "cancelled" || (b.state === "resolved" && refund >= b.amount) ? `<span class="bz-bk__pill bz-bk__pill--grey">${b.state === "cancelled" ? "Cancelled" : "Refunded"}</span>` : "";
    const actions = b.state === "needs"
      ? `<button type="button" class="bz-bk__decline" data-decline="${b.id}">Decline</button><button type="button" class="bz-btn bz-btn--primary bz-bk__btn" data-accept="${b.id}">Accept booking</button>`
      : `<a href="/business/booking.html?b=${b.id}" class="bz-btn bz-bk__btn bz-bk__btn--ghost">View booking<span class="sr-only">: ${esc(b.title)}</span></a>`;
    return `<li class="bz-bk${b.state === "cancelled" ? " is-cancelled" : ""}" data-id="${b.id}">
      <div class="bz-bk__top">
        <div class="bz-bk__copy">
          <div class="bz-bk__row"><h2 class="bz-bk__title">${esc(b.title)}</h2>${pill}</div>
          <p class="bz-bk__meta">${esc(b.short)} · ${esc(b.when)} · ${esc(b.area)}</p>
        </div>
        <p class="bz-bk__amount">${amount}</p>
      </div>
      <ol class="bz-bk__steps" role="list" aria-label="Progress">${steps}</ol>
      <div class="bz-bk__next">
        <span class="bz-avatar bz-avatar--44" aria-hidden="true">${esc(b.initials)}</span>
        <p class="bz-bk__text">${esc(next(b))}</p>
        <div class="bz-bk__actions">${actions}</div>
      </div>
    </li>`;
  }

  /* ---------- the list ---------- */
  function sorted(list) {
    if (!sortBy) return list;
    const key = sortBy === "amount" ? (b) => -b.amount : tab === "active" ? (b) => b.at : (b) => -b.at;
    return [...list].sort((a, b) => key(a) - key(b));
  }
  function render(animate) {
    const list = sorted(inTab(tab));
    const visible = tab === "completed" ? list.slice(0, shown) : list;
    listEl.innerHTML = visible.length ? visible.map(cardHTML).join("") : `<li class="bz-bk-empty">${EMPTY[tab]}</li>`;
    listEl.closest("[role=tabpanel]").setAttribute("aria-labelledby", `tab-${tab}`);
    moreBtn.hidden = visible.length >= list.length;
    tabs.forEach((t) => (t.querySelector("[data-count]").textContent = inTab(t.dataset.tab).length));
    if (animate && !reduce()) gsap.fromTo(listEl.children, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.03, ease: "power2.out", clearProps: "all" });
  }

  function setTab(t, focus) {
    if (t === tab) return;
    tab = t;
    shown = PAGE;
    tabs.forEach((x) => {
      const on = x.dataset.tab === t;
      x.setAttribute("aria-selected", on);
      x.tabIndex = on ? 0 : -1;
      if (on && focus) x.focus();
    });
    render(true);
  }
  tabs.forEach((t) => t.addEventListener("click", () => setTab(t.dataset.tab)));
  tabs[0].parentNode.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const i = tabs.findIndex((t) => t.dataset.tab === tab);
    setTab(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true);
  });

  moreBtn.addEventListener("click", () => {
    const from = shown;
    shown += PAGE;
    render(false);
    const added = [...listEl.children].slice(from);
    added[0]?.querySelector("a, button")?.focus();
    if (!reduce()) gsap.fromTo(added, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.03, ease: "power2.out", clearProps: "all" });
  });

  /* ---------- sort ---------- */
  const sortBtn = document.querySelector("[data-sort-btn]");
  const sortMenu = document.querySelector("[data-sort-menu]");
  const sortItems = [...sortMenu.querySelectorAll("[data-sort]")];
  function toggleMenu(open) {
    sortMenu.hidden = !open;
    sortBtn.setAttribute("aria-expanded", open);
    if (open) {
      sortItems.find((b) => b.getAttribute("aria-checked") === "true").focus();
      if (!reduce()) gsap.fromTo(sortMenu, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.18, ease: "power2.out", clearProps: "all" });
    }
  }
  sortBtn.addEventListener("click", () => toggleMenu(sortMenu.hidden));
  sortItems.forEach((b) => b.addEventListener("click", () => {
    sortBy = b.dataset.sort;
    sortItems.forEach((x) => x.setAttribute("aria-checked", x === b));
    document.querySelector("[data-sort-label]").textContent = b.textContent;
    toggleMenu(false);
    sortBtn.focus();
    render(true);
  }));
  sortMenu.addEventListener("keydown", (e) => {
    const i = sortItems.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sortItems[(i + (e.key === "ArrowDown" ? 1 : -1) + sortItems.length) % sortItems.length].focus(); }
    if (e.key === "Escape") { toggleMenu(false); sortBtn.focus(); }
  });
  document.addEventListener("click", (e) => { if (!sortMenu.hidden && !e.target.closest(".bz-sortwrap")) toggleMenu(false); });

  /* ---------- accept / decline ---------- */
  const find = (id) => all.find((b) => b.id === id);
  function update(id, patch) {
    Object.assign(find(id), patch);
    saveBooking(id, patch);
  }
  listEl.addEventListener("click", (e) => {
    const c = e.target.closest("[data-accept]");
    const d = e.target.closest("[data-decline]");
    if (c) accept(c.dataset.accept, c);
    if (d) askDecline(find(d.dataset.decline)).then((ok) => ok && decline(d.dataset.decline));
  });

  async function accept(id, btn) {
    if (needsPlan()) return openPaywall(id);
    if (!(await askAccept(find(id)))) return;
    btn.classList.add("is-busy");
    setTimeout(() => {
      update(id, { state: "confirmed", acceptedAt: clock(), acceptedTs: Date.now() });
      countFree(1);
      renderPlan();
      render(false);
      const card = listEl.querySelector(`[data-id="${id}"]`);
      card?.querySelector("a")?.focus();
      if (card && !reduce()) gsap.fromTo(card, { boxShadow: "0 0 0 3px rgba(36, 95, 63, 0.45)" }, { boxShadow: "0 0 0 0px rgba(36, 95, 63, 0)", duration: 1.2, ease: "power2.out", clearProps: "boxShadow" });
      const b = find(id);
      toast({ title: "Booking accepted", text: `${b.first} can see you’re coming on ${b.startDay} at ${b.startTime}.` });
    }, reduce() ? 0 : 600);
  }

  function decline(id) {
    const b = find(id);
    const card = listEl.querySelector(`[data-id="${id}"]`);
    const nextId = card?.nextElementSibling?.dataset.id || card?.previousElementSibling?.dataset.id;
    update(id, { state: "cancelled", reason: `You declined, so ${b.first} was refunded in full.` });
    /* the card goes away, so focus moves to the next booking (or the tab) rather than being lost */
    const done = () => {
      render(false);
      const next = nextId && listEl.querySelector(`[data-id="${nextId}"] a, [data-id="${nextId}"] button`);
      (next || document.querySelector('.bz-tab[aria-selected="true"]'))?.focus({ preventScroll: !next });
    };
    if (card && !reduce()) gsap.to(card, { height: 0, autoAlpha: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, overflow: "hidden", duration: 0.3, ease: "power2.in", onComplete: done });
    else done();
    toast({
      title: "Booking declined",
      text: `${b.first} has been refunded. You’ll find it under Cancelled.`,
    });
  }

  /* ---------- J13-11 paywall ---------- */
  const paywall = document.getElementById("paywall");
  const pwForm = paywall.querySelector("[data-pw-form]");
  let pwFor = null;
  function openPaywall(id) {
    pwFor = id;
    const lapsed = planStatus() === "lapsed";
    const { of } = loadPlan();
    const { first } = find(id);
    const next = lapsed ? "1 January" : planDates().next;
    const verb = lapsed ? "Renew" : "Subscribe";
    paywall.querySelector(".bz-pw__used").textContent = lapsed ? "Plan lapsed" : `${of} of ${of} free booking${of === 1 ? "" : "s"} used`;
    paywall.querySelector("#pw-title").textContent = `${verb} to accept ${first}’s booking`;
    paywall.querySelector("#pw-text").textContent = `Your next free booking is on ${next}. ${verb} to accept ${first}’s booking now and take as many as you like.`;
    paywall.querySelector(".bz-pw__go").textContent = `${verb} ₦10,000 & accept booking`;
    paywall.dataset.renew = lapsed ? "1" : "";
    paywall.querySelectorAll("[data-pw-first]").forEach((el) => (el.textContent = first));
    riseOpen(paywall);
    pickerTo(paywall);
    paywall.querySelector("#pw-title").focus();
  }
  /* no Esc and no backdrop close: the design says it can't be dismissed */
  paywall.addEventListener("cancel", (e) => e.preventDefault());
  pwForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const go = pwForm.querySelector(".bz-pw__go");
    go.classList.add("is-busy");
    setTimeout(() => {
      location.href = `/business/checkout.html?for=${pwFor}&method=${pwForm.pay.value}${paywall.dataset.renew ? "&renew=1" : ""}`;
    }, reduce() ? 0 : 450);
  });
  paywall.querySelector("[data-pw-decline]").addEventListener("click", async () => {
    const id = pwFor;
    if (!(await askDecline(find(id)))) return;
    fadeClose(paywall, () => decline(id));
  });

  /* ---------- J13-12b subscribed ---------- */
  const receipt = document.getElementById("receipt");
  function openReceipt(id) {
    const b = find(id) || find("kemi");
    const { sub } = loadPlan();
    if (!sub) return;
    const m = METHODS[sub.method] || METHODS.card;
    const set = (k, v) => receipt.querySelectorAll(`[data-rc="${k}"]`).forEach((el) => (el.textContent = v));
    set("first", b.first);
    set("Her", cap(b.her));
    set("job", `${b.title} · ${b.when}`);
    set("paid", `${naira(sub.amount)} paid today.`);
    set("renewline", sub.method === "card" ? `Renews on ${sub.renews} for ${naira(sub.amount)} a month.` : `Next payment due ${sub.renews}, ${naira(sub.amount)} a month.`);
    set("amount", naira(sub.amount));
    set("renews", sub.renews);
    set("receipt", sub.receipt);
    set("paying", m.paying);
    set("auto", m.renews);
    receipt.querySelector("[data-rc-download]").onclick = () => downloadReceipt(payments(sub)[0], sub);
    receipt.querySelector("[data-rc-view]").href = `/business/booking.html?b=${b.id}`;
    riseOpen(receipt);
    pickerTo(receipt);
    receipt.querySelector("#rc-title").focus();
    if (!reduce()) {
      gsap.fromTo(".bz-rc__check", { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5, delay: 0.2, ease: "back.out(2)", clearProps: "all" });
      /* confetti bursts from the check mark as it lands (timer, not a GSAP callback, so it still fires if GSAP is throttled) */
      setTimeout(() => {
        const r = receipt.querySelector(".bz-rc__check").getBoundingClientRect();
        const box = receipt.getBoundingClientRect();
        confetti({ x: r.left + r.width / 2, y: r.top + r.height / 2, aim: -62, spread: 48, shower: { left: box.left, width: box.width, top: box.top } });
      }, 520);
      gsap.fromTo(".bz-rc__items li", { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.3, delay: 0.45, stagger: 0.08, ease: "power2.out", clearProps: "all" });
    }
  }
  /* once the receipt is put away, the sidebar settles on J13-13a's "Monthly plan · Active" */
  const settle = () => { settlePlan(); renderPlan(); };
  receipt.querySelector("[data-rc-close]").addEventListener("click", () => fadeClose(receipt, () => { settle(); listEl.querySelector("a, button")?.focus(); }));
  receipt.addEventListener("cancel", (e) => { e.preventDefault(); fadeClose(receipt, settle); });
  receipt.querySelector("[data-rc-view]").addEventListener("click", settlePlan);

  /* ---------- entry links and the preview picker ---------- */
  const params = new URLSearchParams(location.search);
  if (params.get("free") === "3") savePlan({ freeUsed: FREE });
  render(false);
  renderPlan();
  addPicker();
  if (params.has("subscribed")) {
    openReceipt(params.get("subscribed") || "kemi");
    history.replaceState(null, "", location.pathname);
  } else if (params.has("renewed")) {
    const b = find(params.get("renewed"));
    history.replaceState(null, "", location.pathname);
    if (b) toast({ title: "Plan renewed", text: `${b.first}’s booking is accepted. Your plan renews on ${loadPlan().sub?.renews || "22 Jan"}.` });
  } else if (params.get("paywall") && needsPlan() && find(params.get("paywall"))?.state === "needs") {
    openPaywall(params.get("paywall"));
  }
}

/* a pop-up blocks the page behind it, so the preview picker moves into it */
function pickerTo(dialog) {
  const box = document.querySelector(".bz-picker");
  if (!box) return;
  dialog.append(box);
  dialog.addEventListener("close", () => document.body.append(box), { once: true });
}

/* each frame: what to store, then where to go */
const gone = (first) => ({ state: "cancelled", reason: `You declined, so ${first} was refunded in full.` });
const paid = (on) => ({ state: "paid", payout: "paid", paidOn: on });
const december = (month, freeUsed) => {
  savePlan({ freeUsed, of: 1, month });
  saveBooking("kemi", gone("Kemi"));
  saveBooking("funke", paid("Mon 23 Nov"));
  saveBooking("segun", paid("Wed 25 Nov"));
};
const FRAMES = {
  list: ["J13-08 · 2 of 3 free used", () => ""],
  paywall: ["J13-11 · Paywall", () => { savePlan({ freeUsed: FREE }); return "?paywall=kemi"; }],
  open: ["J13-11a · Free used, jobs still open", () => { savePlan({ freeUsed: FREE }); saveBooking("kemi", gone("Kemi")); return ""; }],
  monthly: ["J13-11b · December, free booking ready", () => { december("dec", 0); return ""; }],
  "monthly-used": ["J13-11c · Paywall, monthly one used", () => { december("late", 1); saveBooking("tolu", paid("Fri 11 Dec")); return "?paywall=bola"; }],
  subscribed: ["J13-12b · Subscribed", () => { savePlan({ freeUsed: FREE }); subscribe("card"); saveBooking("kemi", { state: "confirmed" }); return "?subscribed=kemi"; }],
  lapsed: ["Paywall after the plan lapsed", () => { setPlanState("lapsed"); return "?paywall=kemi"; }],
};
function addPicker() {
  const { sub, freeUsed, of, month } = loadPlan();
  const kemi = loadBookings().find((b) => b.id === "kemi").state === "needs";
  const now = sub ? (sub.status === "lapsed" ? "lapsed" : "subscribed") : month === "dec" ? "monthly" : month ? "monthly-used" : freeUsed < of ? "list" : kemi ? "paywall" : "open";
  previewPicker([["Your bookings", Object.entries(FRAMES).map(([k, [name]]) => [k, name])]], now, (k) => {
    resetPlan();
    sessionStorage.removeItem("hilora:bookings");
    location.href = location.pathname + FRAMES[k][1]();
  }, "bz-picker");
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function esc(s = "") {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
