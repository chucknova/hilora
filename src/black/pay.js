/**
 * J15-04 Pay, 04a card (Paystack), 04b USD wire, 04c confirming transfer, 04d card declined, 04f account credit.
 * ?id=BLK-2611-011 (US$9,800, with ₦2,900,000 account credit) or BLK-2611-007 (₦14,500,000).
 * Preview flags: ?method=bank|card|wire, ?state=declined|pending|paid, ?credit ticks the account credit.
 * The card goes through a stand-in for Paystack's window; nothing is charged anywhere.
 */
import { loadAccount, saveAccount } from "./account.js";
import { QUOTES, TODAY, LEADS, RATE, CREDIT_NGN, due, money, money2, ngn, usd } from "./data.js";
import { esc, addPicker } from "./shell.js";

const $ = (s, r = document) => r.querySelector(s);

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function stamp(iso) {
  const d = iso ? new Date(iso) : TODAY;
  const h = d.getHours();
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()]}, ${h % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
}

export function initPay() {
  const q = new URLSearchParams(location.search);
  const id = q.get("id") || "BLK-2611-011";
  const quote = QUOTES[id];
  if (!quote) { location.replace("/black/briefs.html"); return; }
  let acc = loadAccount();
  const lead = LEADS[quote.lead];
  const cur = quote.cur;
  const hasCredit = true; // Figma J15-04f: the client has ₦2,900,000 (US$2,000) of credit
  let method = q.get("method") || "";
  let useCredit = q.has("credit");

  document.title = `Pay for your search · ${quote.title} · HILORA BLACK`;
  $("[data-what]").textContent = `${quote.title}  ·  ${quote.id}`;
  $("[data-back]").href = `/black/brief.html?id=${id}`;
  $("[data-msg]").textContent = `Message ${lead.first}`;
  $("[data-credit]").hidden = !hasCredit;

  const row = (k, v, strong) => `<div><dt>${esc(k)}</dt><dd${strong ? ' class="is-strong"' : ""}>${esc(v)}</dd></div>`;
  const payUsd = () => { const d = due(quote, useCredit); return cur === "USD" ? d.due : d.due / RATE; };
  const payNgn = () => { const d = due(quote, useCredit); return cur === "NGN" ? d.due : d.due * RATE; };

  function paint() {
    const d = due(quote, useCredit);
    $("[data-amt]").textContent = money2(d.due, cur).replace(/\.00$/, cur === "NGN" ? "" : ".00");
    const a = quote.vat ? [["Search fee", money2(d.fee, cur)], [`VAT (${quote.vat * 100}%)`, money2(d.vat, cur)]] : [["Search fee", money2(d.fee, cur)]];
    if (useCredit) a.push(["Account credit", `-${money2(d.credit, cur)}`]);
    a.push(["Clock starts", "When payment clears"]);
    $("[data-sum-rows]").innerHTML = a.map(([k, v]) => row(k, v, true)).join("");
    $("[data-credit-note]").textContent = `${ngn(CREDIT_NGN)} at today’s rate of ₦${RATE.toLocaleString("en-NG")} to US$1`;
    $("[data-credit-amt]").textContent = `-${cur === "USD" ? usd(CREDIT_NGN / RATE) : ngn(CREDIT_NGN)}`;
    $("[data-bank-rows]").innerHTML = [["Bank", "Guaranty Trust Bank"], ["Account name", "Hilora Staffing Solutions Ltd"], ["Account number", "0712 448 390"], ["Amount", ngn(payNgn())], ["Reference", quote.id]].map(([k, v]) => row(k, v)).join("");
    $("[data-wire-rows]").innerHTML = [["Beneficiary", "Hilora Staffing Solutions Ltd"], ["Bank", "Zenith Bank (USD account)"], ["Account number", "5070 123 456"], ["SWIFT", "ZEIBNGLA"], ["Amount", usd(payUsd())], ["Reference", quote.id]].map(([k, v]) => row(k, v)).join("");
    $("[data-card-go]").textContent = `Continue to pay ${ngn(payNgn())}`;
  }

  function showMethod() {
    document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== method));
    $("[data-invoice]").hidden = !(method === "bank" || method === "wire");
    $("#m-err").hidden = true;
  }
  document.querySelectorAll('input[name="method"]').forEach((r) => {
    r.checked = r.value === method;
    r.addEventListener("change", () => { method = r.value; $("[data-declined]").hidden = true; showMethod(); });
  });
  $("[data-use-credit]").checked = useCredit;
  $("[data-use-credit]").addEventListener("change", (e) => { useCredit = e.target.checked; paint(); });

  function save(state, via) {
    acc = loadAccount();
    saveAccount({ pay: { ...(acc.pay || {}), [id]: { state, via, at: TODAY.toISOString(), credit: useCredit } } });
  }
  function showPending(via, at) {
    $("[data-view=pay]").hidden = true;
    $("[data-view=pending]").hidden = false;
    const wire = via === "wire";
    $("[data-pend-title]").textContent = wire ? "We’re waiting for your wire" : "We’re confirming your transfer";
    $("[data-pend-text]").textContent = wire
      ? "Wires usually arrive in 2 to 3 working days. We’ll email you the moment it arrives, and day 1 of your search starts then."
      : "Transfers usually clear within a few hours. We’ll email you the moment it arrives, and day 1 of your search starts then.";
    $("[data-pend-rows]").innerHTML = [["Amount", wire ? usd(payUsd()) : ngn(payNgn())], ["Reference", quote.id], ["Marked as sent", stamp(at)]].map(([k, v]) => row(k, v, true)).join("");
    $("[data-pend-title]").focus?.();
  }
  document.querySelectorAll("[data-sent]").forEach((b) => b.addEventListener("click", () => { save("pending", b.dataset.sent); showPending(b.dataset.sent, TODAY.toISOString()); document.querySelector("#pend-h").setAttribute("tabindex", "-1"); document.querySelector("#pend-h").focus(); }));

  /* card: the stand-in for Paystack's window */
  const ps = $("#bk-paystack");
  $("[data-card-go]").addEventListener("click", () => ps.showModal());
  ps.querySelector("[data-close]").addEventListener("click", () => ps.close());
  $("[data-card-fail]").addEventListener("click", () => { ps.close(); declined(); });
  $("[data-card-ok]").addEventListener("click", () => { ps.close(); save("paid", "card"); location.href = `/black/brief.html?id=${encodeURIComponent(id)}&paid`; });
  function declined() {
    method = "card";
    document.querySelector('input[name="method"][value="card"]').checked = true;
    showMethod();
    $("[data-declined]").hidden = false;
    $("[data-card-go]").textContent = "Try again";
    $("[data-declined] h2").setAttribute("tabindex", "-1");
    $("[data-declined] h2").focus();
  }

  paint();
  showMethod();
  const prior = acc.pay?.[id];
  if (prior?.state === "paid") { location.replace(`/black/brief.html?id=${id}`); return; }
  if (prior?.state === "pending") showPending(prior.via, prior.at);
  if (q.get("state") === "declined") declined();
  if (q.get("state") === "pending" && !prior) { save("pending", method === "wire" ? "wire" : "bank"); showPending(method === "wire" ? "wire" : "bank", TODAY.toISOString()); }
  if (q.get("state") === "paid") { save("paid", method || "bank"); location.replace(`/black/brief.html?id=${encodeURIComponent(id)}&paid`); return; }

  const b = `/black/pay.html?black=default&id=${id}`;
  addPicker([
    ["bank", "J15-04 Bank transfer", `${b}&method=bank`],
    ["card", "J15-04a Card", `${b}&method=card`],
    ["wire", "J15-04b USD wire", `${b}&method=wire`],
    ["pending", "J15-04c Confirming transfer", `${b}&method=bank&state=pending`],
    ["declined", "J15-04d Card declined", `${b}&method=card&state=declined`],
    ["credit", "J15-04f With account credit", `/black/pay.html?black=default&id=BLK-2611-011&method=wire&credit`],
    ["cfo", "J15-04 CFO in ₦", `/black/pay.html?black=default&id=BLK-2611-007&method=bank`],
  ], "");
}
