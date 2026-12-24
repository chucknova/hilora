/**
 * PAYOUTS — Figma J13-14 (first time), J13-14b (add payout account),
 * J13-15 (payouts, with a failed payout).
 *
 * Kept for the session in sessionStorage "hilora:payouts":
 *   { state: "first" | "filled", account: { bank, short, last4, name } | null, retrying }
 * The page starts as J13-15 (GTBank •••• 6789, one failed payout).
 *
 * Filled in (no frame): the bank list, the name check while it runs, field
 * errors, "Change account" / "Check account" (same modal, with the current
 * account shown), and what happens after saving: the failed payout is retried
 * and the toast says so.
 * Colours: the user asked for calmer earnings colours than the frame's
 * green/amber/navy/red, so the split is a navy scale with coral for Failed.
 * "View all" lists every payout in a side drawer; each row opens its booking. The
 * range changes the total and the split. Changing the account asks first.
 * Links: ?state=first|filled, &add opens the modal. A "Preview state" picker
 * (dev server or ?preview) switches between the frames.
 */
import { gsap } from "gsap";
import { fadeClose, riseOpen, slideClose, slideOpen } from "./dialogs.js";
import { initToast } from "./toast.js";
import { loadBookings, OUTCOMES, refundOf } from "./bookings-data.js";
import { savePlan, resetPlan } from "./plan.js";
import { confirmFirst } from "../confirm.js";
import { pickerTo, previewPicker } from "../market/preview.js";

const KEY = "hilora:payouts";
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const naira = (n) => `₦${n.toLocaleString("en-NG")}`;

const SHORT = {
  "Access Bank": "Access Bank",
  "First Bank of Nigeria": "First Bank",
  "First City Monument Bank (FCMB)": "FCMB",
  "Guaranty Trust Bank": "GTBank",
  "Kuda Microfinance Bank": "Kuda",
  "Moniepoint Microfinance Bank": "Moniepoint",
  "Stanbic IBTC Bank": "Stanbic IBTC",
  "United Bank for Africa (UBA)": "UBA",
};
const GTBANK = { bank: "Guaranty Trust Bank", short: "GTBank", last4: "6789", name: "OJO ADEKUNLE MICHAEL" };

/* J13-15, from the bookings (bookings-data.js) so both pages agree: the last
   30 days' completed jobs (paid, on its way, failed) plus the money held for
   active jobs. The frame's amounts were placeholder text. */
const SINCE = { 30: new Date(2026, 9, 21), 90: new Date(2026, 7, 21), year: new Date(2026, 0, 1) }; // counted back from Fri 20 Nov 2026
const earnings = (range = "30") => {
  /* a problem that was settled pays out what's left after the refund */
  const all = loadBookings().map((b) => (b.state === "resolved" && OUTCOMES[b.outcome].pay
    ? { ...b, state: "paid", payout: "way", paidOn: OUTCOMES[b.outcome].on, amount: b.amount - refundOf(b) } : b));
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = (s) => new Date(2026, MON.indexOf(s.split(" ")[2]), Number(s.split(" ")[1]));
  const since = SINCE[range];
  const done = all.filter((b) => b.state === "paid" && day(b.paidOn) >= since).sort((a, b) => day(b.paidOn) - day(a.paidOn));
  const held = all.filter((b) => ["needs", "confirmed", "working", "check", "problem"].includes(b.state));
  const group = (list) => ({ count: list.length, amount: list.reduce((n, b) => n + b.amount, 0) });
  const split = [
    { key: "paid", label: "Paid", ...group(done.filter((b) => b.payout === "paid")) },
    { key: "way", label: "On its way", ...group(done.filter((b) => b.payout === "way")) },
    { key: "held", label: "Held for active jobs", ...group(held) },
    { key: "failed", label: "Failed, retrying", ...group(done.filter((b) => b.payout === "failed")) },
  ];
  const total = split.reduce((n, s) => n + s.amount, 0);
  /* every part keeps enough width to be seen */
  split.forEach((s) => (s.weight = s.amount ? Math.max(s.amount, total * 0.1) : 0));
  const recent = done.map((b) => ({
    id: b.id, initials: b.initials, job: `${b.title}, ${b.area}`, when: b.paidOn, who: b.short, amount: b.amount, status: b.payout,
  }));
  const failed = done.find((b) => b.payout === "failed");
  return { total, split, recent, failed };
};
let FILLED = null; // worked out when the page opens
const EMPTY_SPLIT = [
  { key: "paid", label: "Paid" },
  { key: "way", label: "On its way" },
  { key: "held", label: "Held for active jobs" },
  { key: "failed", label: "Failed" },
];
const STATUS = { paid: "Paid", way: "On its way", failed: "Failed", retrying: "Retrying" };

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY));
    if (saved?.state) return saved;
  } catch {
    /* fall through to the default */
  }
  return { state: "filled", account: GTBANK, retrying: false };
}
function save(data) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* the page still works for this visit */
  }
  return data;
}
const FIRST = () => ({ state: "first", account: null, retrying: false });

/** The payout account saved on the Payouts page this session (null if none). */
export function payoutAccount() {
  return load().account;
}

/** The account someone new has added themselves; the sample one doesn't count. */
export function firstAccount() {
  const d = load();
  return d.state === "first" ? d.account : null;
}

export function initPayouts() {
  const params = new URLSearchParams(location.search);
  const want = params.get("state");
  if (want === "first" || want === "filled") {
    save(want === "first" ? FIRST() : { state: "filled", account: GTBANK, retrying: false });
    params.delete("state");
    history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));
  }
  FILLED = earnings();
  let data = load();
  const toast = initToast();
  const $ = (k) => document.querySelector(`[data-po="${k}"]`);

  /* ---------- page ---------- */
  function renderAccount() {
    const acct = $("acct");
    const a = data.account;
    acct.classList.toggle("is-needed", !a);
    const esc = (t) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
    $("acct-title").innerHTML = a ? `Payouts go to <span class="bz-po__nowrap">${esc(a.short)} •••• ${a.last4}</span>` : "Add a payout account";
    $("acct-text").hidden = !!a;
    const btn = $("acct-btn");
    btn.textContent = a ? "Change account" : "Add payout account";
    btn.dataset.poOpen = a ? "change" : "add";
    btn.classList.toggle("bz-btn--primary", !a);
    btn.classList.toggle("bz-btn--ghost", !!a);
  }

  function render() {
    const filled = data.state === "filled";
    const failedRow = filled && !data.retrying;
    $("alert").hidden = !failedRow || !FILLED.failed;
    if (FILLED.failed) $("alert-title").textContent = `A ${naira(FILLED.failed.amount)} payout on ${FILLED.failed.paidOn} didn’t go through.`;
    renderAccount();

    $("total").textContent = naira(filled ? FILLED.total : 0);
    const split = filled ? FILLED.split : EMPTY_SPLIT;
    $("bar").innerHTML = filled
      ? split.map((s) => `<i class="is-${s.key}" style="flex-grow:${s.weight}"></i>`).join("")
      : `<i class="is-empty"></i>`;
    $("split").innerHTML = split
      .map((s) => `<div class="bz-po__item"><dt><span class="bz-po__dot is-${s.key}" aria-hidden="true"></span>${s.label} (${s.count || 0})</dt><dd>${naira(s.amount || 0)}</dd></div>`)
      .join("");

    const recent = $("recent");
    if (!filled) {
      recent.className = "bz-card bz-po__recent bz-po__recent--empty";
      recent.innerHTML = `<h2 class="bz-card__head" id="po-recent">Recent payouts</h2>
        <div class="bz-empty">
          <span class="bz-empty__icon"><img src="/assets/business/f6/i-inbox.svg" width="28" height="28" alt="" /></span>
          <h3>No payouts yet</h3>
          <p>When a customer confirms a finished job, the money is sent to your bank within 2 working days and shows up here.</p>
        </div>`;
      return;
    }
    recent.className = "bz-po__recent";
    recent.innerHTML = `<div class="bz-po__recent-head"><h2 id="po-recent">Recent payouts</h2><button type="button" class="bz-po__all" aria-haspopup="dialog" data-all-open>View all</button></div>
      <ul class="bz-po__list" role="list">${rows(FILLED.recent.slice(0, 4))}</ul>`;
  }
  function rows(list) {
    return list.map((p) => {
      const st = p.status === "failed" && data.retrying ? "retrying" : p.status;
      return `<li class="bz-po__row" data-row="${p.id}">
            <span class="bz-avatar bz-po__avatar" aria-hidden="true">${p.initials}</span>
            <div class="bz-po__job"><p class="bz-po__job-title"><a href="/business/booking.html?b=${p.id}">${p.job}</a></p><p class="bz-po__job-meta">${p.when} · ${p.who}</p></div>
            <div class="bz-po__amt"><p>${naira(p.amount)}</p><p class="bz-po__status is-${st}"><span class="bz-po__dot bz-po__dot--sm is-${st === "retrying" ? "way" : st}" aria-hidden="true"></span>${STATUS[st]}</p></div>
          </li>`;
    }).join("");
  }
  render();
  /* the earnings bar fills in once, left to right */
  if (data.state === "filled" && !reduce()) gsap.from(".bz-po__bar i", { scaleX: 0, duration: 0.6, delay: 0.15, stagger: 0.08, ease: "power2.out", clearProps: "transform" });

  /* ---------- every payout, by month ---------- */
  const all = document.getElementById("po-all");
  const LONG = { Nov: "November", Oct: "October", Sep: "September", Aug: "August", Jul: "July", Jun: "June" };
  $("recent").addEventListener("click", (e) => e.target.closest("[data-all-open]") && openAll());
  function openAll() {
    const months = {};
    earnings("year").recent.forEach((p) => (months[p.when.split(" ")[2]] ||= []).push(p));
    all.querySelector("[data-all]").innerHTML = Object.entries(months).map(([m, list]) => `<section class="bz-po-month"><h3>${LONG[m] || m} <span>${list.length} payout${list.length === 1 ? "" : "s"}</span></h3><ul class="bz-po__list" role="list">${rows(list)}</ul></section>`).join("");
    slideOpen(all);
    all.querySelector("h2").focus();
  }
  /* ?p=<booking>: "View payout" goes to that payout */
  const picked = params.get("p");
  if (picked && data.state === "filled") {
    const find = (root) => root.querySelector(`[data-row="${CSS.escape(picked)}"]`);
    let row = find($("recent"));
    if (!row) { openAll(); row = find(all); }
    if (row) {
      row.classList.add("is-picked");
      row.scrollIntoView({ block: "center" });
      row.querySelector("a").focus({ preventScroll: true });
    } else if (all.open) all.close();
  }
  all.querySelector("[data-all-close]").addEventListener("click", () => slideClose(all));
  all.addEventListener("cancel", (e) => { e.preventDefault(); slideClose(all); });
  all.addEventListener("click", (e) => { if (e.target === all) slideClose(all); });

  /* ---------- the range ---------- */
  const rangeBtn = document.querySelector("[data-range-btn]");
  const rangeMenu = document.querySelector("[data-range-menu]");
  const ranges = [...rangeMenu.querySelectorAll("[data-range]")];
  const openRange = (on) => {
    rangeMenu.hidden = !on;
    rangeBtn.setAttribute("aria-expanded", on);
    if (on) ranges.find((r) => r.getAttribute("aria-checked") === "true").focus();
  };
  rangeBtn.addEventListener("click", () => openRange(rangeMenu.hidden));
  ranges.forEach((r) => r.addEventListener("click", () => {
    ranges.forEach((x) => x.setAttribute("aria-checked", x === r));
    document.querySelector("[data-range-label]").textContent = r.textContent;
    FILLED = earnings(r.dataset.range);
    openRange(false);
    rangeBtn.focus();
    render();
    if (data.state === "filled" && !reduce()) gsap.from(".bz-po__bar i", { scaleX: 0, duration: 0.5, stagger: 0.05, ease: "power2.out", clearProps: "transform" });
  }));
  rangeMenu.addEventListener("keydown", (e) => {
    const i = ranges.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); ranges[(i + step + ranges.length) % ranges.length].focus(); }
    if (e.key === "Escape") { openRange(false); rangeBtn.focus(); }
  });
  document.addEventListener("click", (e) => { if (!rangeMenu.hidden && !e.target.closest(".bz-sortwrap")) openRange(false); });

  /* ---------- J13-14b modal ---------- */
  const modal = document.getElementById("po-modal");
  const form = modal.querySelector("[data-po-form]");
  const bank = form.bank;
  const acct = form.acct;
  const checking = modal.querySelector("[data-po-checking]");
  const nameBox = modal.querySelector("[data-po-name]");
  const live = modal.querySelector("[data-po-live]");
  let resolved = null; // the "bank|number" the name was found for
  let lookup = null;
  let opener = null;

  const box = (el) => el.closest(".bz-input");
  const setFilled = (el) => box(el).classList.toggle("is-filled", el.value !== "");
  function setErr(el, on) {
    const err = document.getElementById(el.getAttribute("aria-describedby"));
    err.hidden = !on;
    box(el).classList.toggle("is-invalid", on);
    if (on) el.setAttribute("aria-invalid", "true");
    else el.removeAttribute("aria-invalid");
  }
  const keyNow = () => `${bank.value}|${acct.value}`;
  const ready = () => bank.value && /^\d{10}$/.test(acct.value);

  function hideName() {
    clearTimeout(lookup);
    resolved = null;
    checking.hidden = true;
    nameBox.hidden = true;
  }
  /* the bank check: a short wait, then the account name */
  function check(then) {
    hideName();
    if (!ready()) return;
    const key = keyNow();
    checking.hidden = false;
    lookup = setTimeout(() => {
      if (keyNow() !== key) return;
      resolved = key;
      checking.hidden = true;
      modal.querySelector("[data-po-name-val]").textContent = GTBANK.name;
      nameBox.hidden = false;
      live.textContent = `Account name: ${GTBANK.name}`;
      if (!reduce()) gsap.fromTo(nameBox, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
      then?.();
    }, reduce() ? 150 : 700);
  }

  bank.addEventListener("change", () => {
    setFilled(bank);
    setErr(bank, false);
    check();
  });
  acct.addEventListener("input", () => {
    const digits = acct.value.replace(/\D/g, "").slice(0, 10);
    if (digits !== acct.value) acct.value = digits;
    setFilled(acct);
    if (digits.length === 10) setErr(acct, false);
    if (keyNow() !== resolved) check();
  });
  acct.addEventListener("blur", () => {
    if (acct.value && acct.value.length < 10) setErr(acct, true);
  });

  function openModal(mode, from) {
    opener = from;
    form.reset();
    [bank, acct].forEach((el) => { setFilled(el); setErr(el, false); });
    hideName();
    live.textContent = "";
    form.querySelector(".bz-po-modal__save").classList.remove("is-busy");
    const a = data.account;
    modal.querySelector("#po-modal-title").textContent = mode === "add" ? "Add payout account" : mode === "check" ? "Check payout account" : "Change payout account";
    const current = modal.querySelector("[data-po-current]");
    current.hidden = !a;
    if (a) current.innerHTML = mode === "check"
      ? `The ${naira(FILLED.failed?.amount || 0)} payout to <strong>${a.short} •••• ${a.last4}</strong> was returned by the bank. Enter the account you want paid into and we’ll try again.`
      : `Payouts go to <strong>${a.short} •••• ${a.last4}</strong> now.`;
    riseOpen(modal);
    modal.querySelector("#po-modal-title").focus();
  }
  const close = () => fadeClose(modal, () => opener?.focus());
  modal.querySelectorAll("[data-po-close]").forEach((b) => b.addEventListener("click", close));
  modal.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-po-open]");
    if (btn) openModal(btn.dataset.poOpen, btn);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const badBank = !bank.value;
    const badAcct = !/^\d{10}$/.test(acct.value);
    setErr(bank, badBank);
    setErr(acct, badAcct);
    if (badBank || badAcct) return (badBank ? bank : acct).focus();
    const saveBtn = form.querySelector(".bz-po-modal__save");
    saveBtn.classList.add("is-busy");
    const finish = async () => {
      const to = `${SHORT[bank.value] || bank.value} •••• ${acct.value.slice(-4)}`;
      if (data.account && !(await confirmFirst({
        title: `Send your payouts to ${to}?`,
        text: `The account name is ${GTBANK.name}. Payouts stop going to ${data.account.short} •••• ${data.account.last4}.`,
        yes: "Use this account",
      }))) return saveBtn.classList.remove("is-busy");
      const hadFailed = data.state === "filled" && !data.retrying;
      const account = { bank: bank.value, short: SHORT[bank.value] || bank.value, last4: acct.value.slice(-4), name: GTBANK.name };
      data = save({ ...data, account, retrying: data.retrying || hadFailed });
      fadeClose(modal, () => {
        saveBtn.classList.remove("is-busy");
        render();
        const card = $("acct");
        if (!reduce()) gsap.fromTo(card, { boxShadow: "0 0 0 3px rgba(17, 90, 59, 0.4)" }, { boxShadow: "0 0 0 0 rgba(17, 90, 59, 0)", duration: 1.2, ease: "power2.out", clearProps: "boxShadow" });
        $("acct-btn").focus();
        toast({
          title: "Payout account saved",
          text: hadFailed
            ? `We’ll try the ${naira(FILLED.failed?.amount || 0)} payout again to ${account.short} •••• ${account.last4} within 2 working days.`
            : `Payouts for your jobs will go to ${account.short} •••• ${account.last4}.`,
        });
      });
    };
    if (resolved === keyNow()) setTimeout(finish, reduce() ? 0 : 450);
    else check(finish);
  });

  /* ?add opens J13-14b straight away */
  if (params.has("add") && !data.account) openModal("add", $("acct-btn"));
  addPicker(data);
  if (modal.open) pickerTo(modal);
}

const FRAMES = {
  first: ["J13-14 · First time", "?state=first", 0],
  add: ["J13-14b · Add payout account", "?state=first&add", 0],
  filled: ["J13-15 · Payouts", "?state=filled", 2],
};
function addPicker(data) {
  const now = data.state === "filled" ? "filled" : document.querySelector("#po-modal[open]") ? "add" : "first";
  previewPicker([["Payouts", Object.entries(FRAMES).map(([k, [name]]) => [k, name])]], now, (k) => {
    const [, query, freeUsed] = FRAMES[k];
    /* the frames' sidebars: 0 of 3 free used on first visit, 2 of 3 later */
    resetPlan();
    savePlan({ freeUsed });
    location.href = location.pathname + query;
  }, "bz-picker");
}
