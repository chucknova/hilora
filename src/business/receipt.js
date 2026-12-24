/**
 * Plan payments, for the billing history and "Download receipt". The receipt is
 * a small page the browser saves; there's no real invoice service behind it.
 */
import { METHODS, PRICE } from "./plan.js";

const naira = (n) => `₦${n.toLocaleString("en-NG")}`;
const year = (d) => `${d} ${/Jan/.test(d) ? 2027 : 2026}`;

/** Newest first: { on, ok, no } for every time the plan was charged. */
export function payments(sub) {
  const first = sub.payments > 1 ? "20 Nov" : sub.paidOn;
  const list = [{ on: first, ok: true }];
  if (sub.failedPayments >= 1) list.push({ on: "20 Dec", ok: false });
  if (sub.failedPayments >= 2) list.push({ on: "27 Dec", ok: false });
  if (sub.payments > list.length) list.push({ on: sub.paidOn, ok: true });
  return list.map((p) => ({ ...p, date: year(p.on), amount: naira(PRICE), no: `HL-SUB-${/Nov/.test(p.on) ? "2611" : /Dec/.test(p.on) ? "2612" : "2701"}-0921` })).reverse();
}

export function downloadReceipt(p, sub) {
  const row = (k, v) => `<tr><td>${k}</td><td>${v}</td></tr>`;
  const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Receipt ${p.no}</title><style>body{max-width:560px;margin:48px auto;padding:0 24px;font:16px/1.5 Figtree,system-ui,sans-serif;color:#0d0d5e}table{width:100%;border-collapse:collapse}td{padding:12px 0;border-bottom:1px solid #dde1ea}td+td{text-align:right;font-weight:600}</style><h1>Hilora receipt</h1><table>${row("Receipt", p.no)}${row("Date", p.date)}${row("Paid by", "Bright Spark Electrical")}${row("Plan", "Contractor plan, monthly")}${row("Payment method", (METHODS[sub.method] || METHODS.card).label)}${row("Amount paid", p.amount)}</table></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  Object.assign(document.createElement("a"), { href: url, download: `Hilora receipt ${p.no}.html` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
