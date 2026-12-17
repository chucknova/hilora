/**
 * What the account has done to a brief (quote changes, decline, payment) laid over the sample brief,
 * so the list, the brief page and the quote page agree.
 *
 * account.quote[id] = { changes?: text, declined?: reason|"" , newRequested?: true }
 * account.pay[id]   = { state: "pending" | "paid", via: "bank" | "card" | "wire", at: iso, credit?: true }
 */
import { loadAccount } from "./account.js";
import { BRIEFS } from "./data.js";

export function viewOf(b, acc = loadAccount()) {
  const v = { ...b, card: b.card ? { ...b.card } : b.card };
  const q = acc.quote?.[b.id];
  const p = acc.pay?.[b.id];
  if (q?.declined !== undefined) {
    v.step = 1; v.stopped = true; v.closed = true; v.needs = false;
    v.card = { meta: v.card.meta.slice(0, 2).concat("Declined"), side: "Quote declined", note: "You declined the quote. Nothing was charged.", primary: { label: "View brief", href: `/black/brief.html?id=${b.id}`, ghost: true } };
  } else if (p && b.step < 3) {
    if (p.state === "paid") {
      v.step = 3; v.needs = false;
      v.card = { meta: [b.id, `${b.level} search`, "Paid today"], side: "Day 1 of 7", note: "Payment received. Your search has started. Shortlist due Wednesday 9 December.", primary: { label: "View brief", href: `/black/brief.html?id=${b.id}`, ghost: true } };
    } else {
      v.step = 2; v.needs = false;
      v.card = { meta: [b.id, `${b.level} search`, "Payment pending"], side: "Payment pending", note: "We’re confirming your payment. Your search starts as soon as it clears.", primary: { label: "View brief", href: `/black/brief.html?id=${b.id}`, ghost: true } };
    }
  } else if (q?.changes && b.step === 1) {
    v.card.note = "You asked for changes to the quote. Damilola will reply within a working day.";
  }
  return v;
}

export function allSampleBriefs(acc = loadAccount()) {
  return [...(acc.sent || []), ...BRIEFS].map((b) => viewOf(b, acc));
}

export function findBrief(id, acc = loadAccount()) {
  return allSampleBriefs(acc).find((b) => b.id === id);
}
