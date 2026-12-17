/**
 * S5 PAYOUTS (Figma Scout page, S5-01 to S5-05), built on the contractor Payouts page
 * (src/business/payouts.js) and its styles (bz-po*).
 *
 *   S5-01  first time: no account yet, nothing paid     ?scout=approved
 *   S5-02  Add payout account (name found)              ?scout=approved&add&fill=ok
 *   S5-03  payouts                                      ?scout=active
 *   S5-04  Add payout account, name doesn't match       ?scout=approved&add&fill=bad
 *   S5-05  a payout didn't go through                   ?scout=active&state=failed
 *
 * The numbers come from the scout's hired referrals (referral-model.js / data.js), so they agree with
 * the dashboard and the referral pages: pending = hired and not yet paid, paid = paid.
 * Stored in the scout account (account.js): payout {bank, short, last4, name}, payoutState
 * (missing | "failed" | "retrying"). Saving an account also ticks "Add your payout account" on the
 * dashboard checklist.
 * Filled in (no frame): the bank list, the name check, field errors, Change account / Check account,
 * the period menu (30 days, 90 days, all time) and what saving does. The name check is a stand-in:
 * an account number ending in 7 comes back as someone else's name (S5-04); every other number is Bisola's.
 * The failed payout in S5-05 is a preview of Amaka Eze's paid bounty coming back from the bank.
 * Parked: "View all". Preview only: ?fill=ok|bad fills the modal like Figma's frames.
 */
import { gsap } from "gsap";
import { fadeClose, riseOpen } from "../business/dialogs.js";
import { loadAccount, saveAccount, checklist, referrals } from "./account.js";
import { TODAY } from "./data.js";
import { addDays, fmt, naira, addPicker, showPicker, reduce } from "./shell.js";
import { scToast } from "./toast.js";
import { bountyOf, roleOf, initials } from "./referral-model.js";

const FRAMES = [
  ["s5-01", "S5-01 Payouts · first time", "/scout/payouts.html?scout=approved"],
  ["s5-02", "S5-02 Add payout account", "/scout/payouts.html?scout=approved&add&fill=ok"],
  ["s5-04", "S5-04 Name doesn’t match", "/scout/payouts.html?scout=approved&add&fill=bad"],
  ["s5-03", "S5-03 Payouts", "/scout/payouts.html?scout=active"],
  ["s5-05", "S5-05 Payout failed", "/scout/payouts.html?scout=active&state=failed"],
];
const SHORT = {
  "First Bank of Nigeria": "First Bank", "First City Monument Bank (FCMB)": "FCMB", "Guaranty Trust Bank": "GTBank",
  "Kuda Microfinance Bank": "Kuda", "Moniepoint Microfinance Bank": "Moniepoint", "Stanbic IBTC Bank": "Stanbic IBTC", "United Bank for Africa (UBA)": "UBA",
};
const MINE = "ADEBAYO BISOLA OLUWASEUN";
const OTHER = "ADEBAYO TOLULOPE GRACE";
const DEFAULT = { bank: "Access Bank", short: "Access Bank", last4: "5432", name: MINE };
const STATUS = { paid: "Paid", pending: "Pending", failed: "Failed", retrying: "Retrying" };

export function initPayouts() {
  const params = new URLSearchParams(location.search);
  if (params.has("state")) {
    saveAccount({ payoutState: params.get("state") === "failed" ? "failed" : undefined });
    params.delete("state");
    history.replaceState(null, "", location.pathname + (params.toString() ? `?${params}` : ""));
  }
  const $ = (k) => document.querySelector(`[data-po="${k}"]`);
  const account = () => loadAccount().payout || (checklist().payout ? DEFAULT : null);
  let range = "30";

  /* ---------- the payments, from the hired referrals ---------- */
  function payments() {
    const state = loadAccount().payoutState;
    const hired = referrals().filter((r) => r.status === "hired");
    const list = hired.map((r) => ({ r, amount: bountyOf(r), status: r.paid ? "paid" : "pending", date: r.paid || r.due }));
    if (state) {
      /* S5-05 preview: the most recent paid bounty came back from the bank */
      const last = list.filter((p) => p.status === "paid").sort((a, b) => b.date.localeCompare(a.date))[0];
      if (last) last.status = state === "retrying" ? "retrying" : "failed";
    }
    return list;
  }
  const since = () => (range === "all" ? "0000" : addDays(TODAY, -Number(range)));
  /* waiting and failed money always counts; paid money counts when it was paid in the period */
  const inPeriod = (p) => p.status !== "paid" || p.date >= since();

  function render() {
    const acct = account();
    const all = payments();
    const list = all.filter(inPeriod);
    const failed = all.find((p) => p.status === "failed");

    $("alert").hidden = !failed;
    if (failed) {
      $("alert-title").textContent = `Your ${naira(failed.amount)} bounty payout didn’t go through.`;
      $("alert-text").textContent = `${acct?.short || "Your bank"} returned it. Check your payout account so we can try again.`;
    }

    const box = $("acct");
    box.classList.toggle("is-needed", !acct);
    $("acct-title").innerHTML = acct ? `Payouts go to <span class="bz-po__nowrap">${acct.short} •••• ${acct.last4}</span>` : "Add a payout account";
    $("acct-text").hidden = !!acct;
    const btn = $("acct-btn");
    btn.textContent = acct ? "Change account" : "Add payout account";
    btn.dataset.poOpen = acct ? "change" : "add";
    btn.classList.toggle("bz-btn--primary", !acct);
    btn.classList.toggle("bz-btn--ghost", !!acct);

    const group = (fn) => { const g = list.filter(fn); return { count: g.length, amount: g.reduce((n, p) => n + p.amount, 0) }; };
    const split = [
      { key: "paid", label: "Paid", ...group((p) => p.status === "paid") },
      { key: "held", label: "On its way", ...group(() => false) },
      { key: "way", label: "Pending", ...group((p) => p.status === "pending") },
      { key: "failed", label: failed || loadAccount().payoutState ? "Failed, retrying" : "Failed", ...group((p) => p.status === "failed" || p.status === "retrying") },
    ];
    const total = split.reduce((n, s) => n + s.amount, 0);
    $("total").textContent = naira(total);
    $("bar").innerHTML = total
      ? split.filter((s) => s.amount).map((s) => `<i class="is-${s.key}" style="flex-grow:${Math.max(s.amount, total * 0.1)}"></i>`).join("")
      : `<i class="is-empty"></i>`;
    $("split").innerHTML = split.map((s) => `<div class="bz-po__item"><dt><span class="bz-po__dot is-${s.key}" aria-hidden="true"></span>${s.label} (${s.count})</dt><dd>${naira(s.amount)}</dd></div>`).join("");

    const rank = { failed: 0, retrying: 0, pending: 1, paid: 2 };
    const recent = all.sort((a, b) => rank[a.status] - rank[b.status] || (a.status === "pending" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date))).slice(0, 4);
    const el = $("recent");
    if (!recent.length) {
      el.className = "bz-card bz-po__recent bz-po__recent--empty";
      el.innerHTML = `<h2 class="bz-card__head" id="po-recent">Recent payouts</h2>
        <div class="bz-empty">
          <span class="bz-empty__icon"><img src="/assets/scout/s5/i-inbox.svg" width="28" height="28" alt="" /></span>
          <h3>No payouts yet</h3>
          <p>When a client hires someone you referred, we pay the bounty into your bank. It shows here.</p>
        </div>`;
      return;
    }
    el.className = "bz-po__recent";
    el.innerHTML = `<div class="bz-po__recent-head"><h2 id="po-recent">Recent payouts</h2><button type="button" class="bz-po__all" data-parked>View all</button></div>
      <ul class="bz-po__list" role="list">${recent.map((p) => {
        const meta = p.status === "pending" ? `Due ${fmt(p.date)}` : p.status === "paid" ? fmt(p.date) : `${fmt(p.date)} · returned by the bank`;
        return `<li class="bz-po__row">
          <span class="bz-avatar bz-po__avatar" aria-hidden="true">${initials(p.r.name)}</span>
          <div class="bz-po__job"><p class="bz-po__job-title">${p.r.name} · ${roleOf(p.r)}</p><p class="bz-po__job-meta">${meta}</p></div>
          <div class="bz-po__amt"><p>${naira(p.amount)}</p><p class="bz-po__status is-${p.status === "pending" ? "way" : p.status}"><span class="bz-po__dot bz-po__dot--sm is-${p.status === "paid" ? "paid" : p.status === "pending" ? "way" : "failed"}" aria-hidden="true"></span>${STATUS[p.status]}</p></div>
        </li>`;
      }).join("")}</ul>`;
  }
  render();
  if (!reduce()) gsap.from(".bz-po__bar i", { scaleX: 0, duration: 0.6, delay: 0.15, stagger: 0.08, ease: "power2.out", clearProps: "transform" });
  document.querySelector("[data-po-range]").addEventListener("change", (e) => { range = e.target.value; render(); });

  /* ---------- S5-02 / S5-04 modal ---------- */
  const modal = document.getElementById("po-modal");
  const form = modal.querySelector("[data-po-form]");
  const { bank, acct } = form;
  const checking = modal.querySelector("[data-po-checking]");
  const nameBox = modal.querySelector("[data-po-name]");
  const live = modal.querySelector("[data-po-live]");
  const save = form.querySelector(".bz-po-modal__save");
  let resolved = null; // "bank|number" the name was found for
  let match = true;
  let lookup = null;
  let opener = null;

  const box = (el) => el.closest(".bz-input");
  const setFilled = (el) => box(el).classList.toggle("is-filled", el.value !== "");
  function setErr(el, on) {
    const err = document.getElementById(el.getAttribute("aria-describedby"));
    err.hidden = !on;
    box(el).classList.toggle("is-invalid", on);
    if (on) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid");
  }
  const keyNow = () => `${bank.value}|${acct.value}`;
  const ready = () => bank.value && /^\d{10}$/.test(acct.value);

  function hideName() {
    clearTimeout(lookup);
    resolved = null;
    match = true;
    checking.hidden = true;
    nameBox.hidden = true;
    save.disabled = false;
  }
  /* the bank check: a short wait, then the account name (S5-02) or a different name (S5-04) */
  function check(then) {
    hideName();
    if (!ready()) return;
    const key = keyNow();
    checking.hidden = false;
    lookup = setTimeout(() => {
      if (keyNow() !== key) return;
      resolved = key;
      match = !acct.value.endsWith("7");
      checking.hidden = true;
      nameBox.classList.toggle("is-bad", !match);
      nameBox.querySelector("[data-po-name-icon]").src = match ? "/assets/scout/s5/i-resolved.svg" : "/assets/scout/s5/i-warn.svg";
      nameBox.querySelector("[data-po-name-label]").textContent = match ? "Account name" : "Account name doesn’t match your scout profile";
      nameBox.querySelector("[data-po-name-val]").textContent = match ? MINE : OTHER;
      nameBox.hidden = false;
      save.disabled = !match;
      live.textContent = match ? `Account name: ${MINE}` : `Account name doesn’t match your scout profile: ${OTHER}`;
      if (!reduce()) gsap.fromTo(nameBox, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
      then?.();
    }, reduce() ? 150 : 700);
  }
  bank.addEventListener("change", () => { setFilled(bank); setErr(bank, false); check(); });
  acct.addEventListener("input", () => {
    const digits = acct.value.replace(/\D/g, "").slice(0, 10);
    if (digits !== acct.value) acct.value = digits;
    setFilled(acct);
    if (digits.length === 10) setErr(acct, false);
    if (keyNow() !== resolved) check();
  });
  acct.addEventListener("blur", () => { if (acct.value && acct.value.length < 10) setErr(acct, true); });

  function openModal(mode, from) {
    opener = from;
    form.reset();
    [bank, acct].forEach((el) => { setFilled(el); setErr(el, false); });
    hideName();
    live.textContent = "";
    save.classList.remove("is-busy");
    const a = account();
    const failed = payments().find((p) => p.status === "failed");
    modal.querySelector("#po-modal-title").textContent = mode === "add" ? "Add payout account" : mode === "check" ? "Check payout account" : "Change payout account";
    const cur = modal.querySelector("[data-po-current]");
    cur.hidden = !a;
    if (a) cur.innerHTML = mode === "check" && failed
      ? `The ${naira(failed.amount)} payout to <strong>${a.short} •••• ${a.last4}</strong> was returned by the bank. Enter the account you want paid into and we’ll try again.`
      : `Payouts go to <strong>${a.short} •••• ${a.last4}</strong> now.`;
    riseOpen(modal);
    modal.querySelector("#po-modal-title").focus();
  }
  const close = () => fadeClose(modal, () => opener?.focus());
  modal.querySelectorAll("[data-po-close]").forEach((b) => b.addEventListener("click", close));
  modal.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-po-open]");
    if (b) openModal(b.dataset.poOpen, b);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const badBank = !bank.value;
    const badAcct = !/^\d{10}$/.test(acct.value);
    setErr(bank, badBank);
    setErr(acct, badAcct);
    if (badBank || badAcct) return (badBank ? bank : acct).focus();
    save.classList.add("is-busy");
    const finish = () => {
      if (!match) { save.classList.remove("is-busy"); return acct.focus(); }
      const hadFailed = payments().some((p) => p.status === "failed");
      const next = { bank: bank.value, short: SHORT[bank.value] || bank.value, last4: acct.value.slice(-4), name: MINE };
      saveAccount({ payout: next, checklist: { ...checklist(), payout: true }, ...(hadFailed ? { payoutState: "retrying" } : {}) });
      fadeClose(modal, () => {
        save.classList.remove("is-busy");
        render();
        $("acct-btn").focus();
        scToast({
          title: "Payout account saved",
          text: hadFailed ? `We’ll try the payout again to ${next.short} •••• ${next.last4} within 2 working days.` : `Your bounties will be paid to ${next.short} •••• ${next.last4}.`,
        });
      });
    };
    if (resolved === keyNow()) setTimeout(finish, reduce() ? 0 : 450);
    else check(finish);
  });

  /* ?add opens the modal; ?fill= (preview only) types Figma's sample account in */
  if (params.has("add")) {
    openModal(account() ? "change" : "add", $("acct-btn"));
    if (showPicker() && params.get("fill")) {
      bank.value = "Access Bank";
      acct.value = params.get("fill") === "bad" ? "0098765437" : "0098765432";
      [bank, acct].forEach(setFilled);
      check();
    }
  }
  if (showPicker()) {
    const a = account();
    const now = params.has("add") ? (params.get("fill") === "bad" ? "s5-04" : "s5-02") : !a ? "s5-01" : loadAccount().payoutState === "failed" ? "s5-05" : "s5-03";
    addPicker(FRAMES, now);
  }
}
