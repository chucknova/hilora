/**
 * J15-12a Invoices, 12b none yet, 12c all paid, 12d request a refund, 12d1 confirm the account, 12e refund requested.
 *
 * Built from the account: the three sample searches are paid invoices; the Ghana invoice appears once its quote is
 * accepted (due, or paid once the payment clears); the ₦2,900,000 credit exists once the CFO shortlist was late
 * (account.late, J15-09). ?black=invoices | invpaid | refund | empty | default put the Figma states in.
 * Preview flags: ?modal=refund|confirm (&fill puts GTBank 0254118421 in).
 */
import { loadAccount, saveAccount } from "./account.js";
import { QUOTES, amounts, money2, TODAY, fmtDate, fmtLong, isoOf } from "./data.js";
import { DETAIL } from "./brief-data.js";
import { esc, toast, addPicker } from "./shell.js";

const $ = (s, r = document) => r.querySelector(s);
const GHANA = "BLK-2611-011";
const BANKS = [["Guaranty Trust Bank", "GTBank"], ["Access Bank", "Access Bank"], ["Zenith Bank", "Zenith Bank"], ["First Bank of Nigeria", "First Bank"], ["United Bank for Africa", "UBA"], ["Stanbic IBTC Bank", "Stanbic IBTC"]];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const dmy = (iso) => { const d = fmtDate(iso); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const REFUND_DAY = "11 Dec"; // the late scenario is later than "today"
const ACCOUNT_NAME = "OKAFOR LOGISTICS LIMITED"; // stand-in for the bank's name check

function rowsOf(acc) {
  const rows = [];
  const g = acc.quote?.[GHANA]?.accepted;
  const pay = acc.pay?.[GHANA];
  const gdate = acc.late ? "2026-12-03" : isoOf(TODAY);
  const gq = QUOTES[GHANA];
  const gamount = money2(amounts(gq, gq.cur).total, gq.cur);
  const gdue = new Date(fmtDate(gdate)); gdue.setDate(gdue.getDate() + 7);
  if (g) rows.push({ doc: DETAIL[GHANA].money.invoice, search: "Country Manager, Ghana", date: dmy(gdate), amount: gamount, status: pay?.state === "paid" ? "Paid" : pay ? "Confirming" : "Due", due: fmtLong(gdue), ghana: true, unpaid: pay?.state !== "paid" && !pay });
  if (acc.late) rows.push({ doc: "CR-BLK-2611-007", note: "Credit for the late shortlist", search: "Chief Financial Officer", date: "10 Dec 2026", amount: "−₦2,900,000", status: acc.refund ? "Refund requested" : "Credit available", credit: true });
  rows.push({ doc: DETAIL["BLK-2611-007"].money.invoice, search: "Chief Financial Officer", date: dmy(DETAIL["BLK-2611-007"].money.invoiceDate), amount: DETAIL["BLK-2611-007"].money.amount, status: "Paid" });
  rows.push({ doc: DETAIL["BLK-2610-019"].money.invoice, search: "Head of Procurement", date: dmy(DETAIL["BLK-2610-019"].money.invoiceDate), amount: DETAIL["BLK-2610-019"].money.amount, status: "Paid" });
  rows.push({ doc: DETAIL["BLK-2608-004"].money.invoice, search: "Chief People Officer", date: dmy(DETAIL["BLK-2608-004"].money.invoiceDate), amount: DETAIL["BLK-2608-004"].money.amount, status: "Paid" });
  return rows;
}

const PILL = { Due: "due", Paid: "paid", Confirming: "grey", "Credit available": "grey", "Refund requested": "grey" };

function paint() {
  const acc = loadAccount();
  const root = $("[data-inv]");
  if (acc.none) {
    root.innerHTML = `<section class="bk-card bk-inv__none"><h2>No invoices yet</h2><p>You’ll get an invoice here when you accept a quote.</p></section>`;
    return;
  }
  const rows = rowsOf(acc);
  const due = rows.find((r) => r.ghana && r.unpaid);
  const toPay = due
    ? `<section class="bk-card bk-inv__pay" aria-labelledby="inv-pay-h"><p class="bk-inv__lab" id="inv-pay-h">To pay</p><div class="bk-inv__line"><div><p class="bk-inv__big">${esc(due.amount)}</p><p class="bk-inv__s">${esc(due.search)}  ·  due ${esc(due.due)}</p></div><button type="button" class="bk-btn bk-btn--line" data-parked>Download</button><a class="bk-btn" href="/black/pay.html?id=${GHANA}">Pay invoice</a></div></section>`
    : `<section class="bk-card bk-inv__pay" aria-labelledby="inv-pay-h"><p class="bk-inv__lab" id="inv-pay-h">To pay</p><div class="bk-inv__line"><div><p class="bk-inv__big">Nothing to pay</p><p class="bk-inv__s">New invoices show up here when you accept a quote.</p></div></div></section>`;
  let credit = "";
  if (acc.late) {
    credit = acc.refund
      ? `<section class="bk-card bk-inv__credit" aria-labelledby="inv-cr-h"><p class="bk-inv__lab" id="inv-cr-h">Account credit</p><p class="bk-inv__big is-dim">₦2,900,000</p><p class="bk-inv__s">Refund requested on ${REFUND_DAY}. It reaches your ${esc(acc.refund.bank)} account within 5 working days.</p></section>`
      : `<section class="bk-card bk-inv__credit" aria-labelledby="inv-cr-h"><p class="bk-inv__lab" id="inv-cr-h">Account credit</p><p class="bk-inv__big">₦2,900,000</p><p class="bk-inv__s">Use it on any Hilora invoice, in naira or dollars.</p><button type="button" class="bk-inv__refund" data-open-refund>Won’t use it? Request a refund</button></section>`;
  }
  const tr = (r) => `<tr><th scope="row" data-label="Document"><span class="bk-doc">${esc(r.doc)}</span>${r.note ? `<span class="bk-doc__n">${esc(r.note)}</span>` : ""}</th><td data-label="Search">${esc(r.search)}</td><td data-label="Date">${esc(r.date)}</td><td class="bk-amt" data-label="Amount">${esc(r.amount)}</td><td data-label="Status"><span class="bk-ipill bk-ipill--${PILL[r.status]}">${esc(r.status)}</span></td><td class="bk-dl"><button type="button" class="bk-ulink" data-parked>Download<span class="sr-only"> ${esc(r.doc)}</span></button></td></tr>`;
  root.innerHTML = `
    <div class="bk-inv__top${credit ? "" : " is-one"}">${toPay}${credit}</div>
    <h2 class="bk-inv__h">All invoices</h2>
    <div class="bk-card bk-tbl"><table><thead><tr><th scope="col">Document</th><th scope="col">Search</th><th scope="col">Date</th><th scope="col" class="bk-amt">Amount</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Download</span></th></tr></thead><tbody>${rows.map(tr).join("")}</tbody></table></div>`;
}

export function initInvoices() {
  const q = new URLSearchParams(location.search);
  paint();

  /* ---------- 12d request a refund ---------- */
  const rf = $("#bk-refund");
  const cf = $("#bk-confirm");
  const bank = $("#rf-bank");
  const num = $("#rf-num");
  bank.innerHTML = `<option value="">Select your bank</option>` + BANKS.map(([n, s]) => `<option value="${esc(s)}">${esc(n)}</option>`).join("");
  let resolveTimer;
  const resolved = () => !!bank.value && /^\d{10}$/.test(num.value);
  function check() {
    clearTimeout(resolveTimer);
    const box = $("#rf-name");
    const btn = $("[data-rf-continue]");
    btn.disabled = true; box.hidden = true;
    $("[data-rf-help]").hidden = false;
    if (!resolved()) return;
    resolveTimer = setTimeout(() => {
      $("[data-rf-name]").textContent = ACCOUNT_NAME;
      box.hidden = false; btn.disabled = false;
      $("[data-rf-help]").hidden = true;
    }, 350);
  }
  num.addEventListener("input", () => { num.value = num.value.replace(/\D/g, ""); check(); });
  bank.addEventListener("change", check);
  function openRefund(fill, keep) {
    if (!keep) { bank.value = fill ? "GTBank" : ""; num.value = fill ? "0254118421" : ""; }
    check();
    if (fill || keep) { clearTimeout(resolveTimer); if (resolved()) { $("[data-rf-name]").textContent = ACCOUNT_NAME; $("#rf-name").hidden = false; $("[data-rf-continue]").disabled = false; $("[data-rf-help]").hidden = true; } }
    rf.showModal(); (keep ? $("[data-rf-continue]") : bank).focus();
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-open-refund]")) openRefund(false); });
  document.querySelectorAll("dialog [data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

  /* ---------- 12d1 is this the right account? ---------- */
  $("[data-refund-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!resolved()) return;
    const name = bank.selectedOptions[0].textContent;
    $("[data-cf-rows]").innerHTML = [["Amount", "₦2,900,000"], ["Bank", name], ["Account number", num.value], ["Account name", ACCOUNT_NAME]].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
    rf.close(); cf.showModal(); $("[data-confirm-form] button[type=submit]").focus();
  });
  $("[data-go-back]").addEventListener("click", () => { cf.close(); openRefund(false, true); });
  $("[data-confirm-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    saveAccount({ refund: { bank: bank.value, at: "2026-12-11" } });
    cf.close();
    paint();
    $("[data-inv]").setAttribute("tabindex", "-1"); $("[data-inv]").focus({ preventScroll: true });
    toast({ title: "Refund requested. We’ll email you when it’s sent." });
  });

  if (q.get("modal") === "refund") openRefund(q.has("fill"));
  if (q.get("modal") === "confirm") { bank.value = "GTBank"; num.value = "0254118421"; $("[data-refund-form]").requestSubmit?.(); }

  const b = "/black/invoices.html?black=";
  addPicker([
    ["default", "Invoices today (no credit yet)", `${b}default`],
    ["invoices", "J15-12a Invoices", `${b}invoices`],
    ["empty", "J15-12b Invoices · empty", `${b}empty`],
    ["invpaid", "J15-12c Invoices · all paid", `${b}invpaid`],
    ["refund-dlg", "J15-12d Request a refund (modal)", `${b}invoices&modal=refund&fill`],
    ["confirm", "J15-12d1 Confirm the account (modal)", `${b}invoices&modal=confirm`],
    ["refund", "J15-12e Refund requested", `${b}refund`],
  ], q.get("modal") === "refund" ? "refund-dlg" : q.get("modal") === "confirm" ? "confirm" : q.get("black") || (loadAccount().refund ? "refund" : loadAccount().late ? "invoices" : "default"));
}
