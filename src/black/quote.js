/**
 * J15-03 Your quote, 03a request changes, 03b decline, 03c expired.
 * ?id=BLK-2611-011 (US$9,800, the quote on Your briefs) or BLK-2611-007 (the ₦14,500,000 CFO quote in Figma).
 * Preview flags: ?state=expired, ?changes[&fill], ?decline[&fill], ?fill ticks the terms.
 */
import { loadAccount, saveAccount } from "./account.js";
import { QUOTES, TODAY, LEADS, SENIORITY, fmtLong, fmtDate, amounts, money, expiredOn } from "./data.js";
import { esc, toast, addPicker } from "./shell.js";

const $ = (s, r = document) => r.querySelector(s);

export function initQuote() {
  const q = new URLSearchParams(location.search);
  const id = q.get("id") || "BLK-2611-011";
  const quote = QUOTES[id];
  if (!quote) { location.replace("/black/briefs.html"); return; }
  const acc = loadAccount();
  if (acc.pay?.[id] || acc.quote?.[id]?.declined !== undefined) { location.replace(`/black/brief.html?id=${id}`); return; }

  const lead = LEADS[quote.lead];
  const expired = q.get("state") === "expired" || expiredOn(quote, TODAY);
  const valid = fmtLong(fmtDate(quote.validUntil));
  let cur = quote.cur;

  document.title = `Your quote · ${quote.title} · HILORA BLACK`;
  $("[data-sub]").textContent = `Quote ${quote.ref}  ·  ${expired ? "expired" : "valid until"} ${valid}`;
  document.querySelectorAll("[data-lead-first],[data-lead-first2],[data-lead-first3]").forEach((e) => (e.textContent = lead.first));

  function paint() {
    const a = amounts(quote, cur);
    $("[data-price]").textContent = money(a.fee, cur);
    $("[data-price-cap]").textContent = quote.vat ? `Fixed fee, plus ${quote.vat * 100}% VAT` : "Fixed fee";
    document.querySelectorAll("[data-cur]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cur === cur)));
    $("[data-quote-rows]").innerHTML = [
      quote.vat
        ? row("Total with VAT", `${money(a.fee, cur)} fee plus ${money(a.vat, cur)} VAT`, money(a.total, cur), true)
        : row("Total", "Fixed fee", money(a.total, cur), true),
      row("Seven-day promise", "If your shortlist isn’t ready by working day 7", "20% credit if late", false),
      row("Reference", "", quote.ref, false),
    ].join("");
    $("[data-brief-rows]").innerHTML = [["Role", quote.title], ["Location", quote.location], ["Salary band", quote.salary], ["Confidentiality", quote.conf]].map(([k, v]) => row(k, "", v, false)).join("");
  }
  const row = (k, sub, v, strong) => `<div class="bk-qrow"><dt><span class="bk-qrow__k">${esc(k)}</span>${sub ? `<span class="bk-qrow__s">${esc(sub)}</span>` : ""}</dt><dd${strong ? ' class="is-strong"' : ""}>${esc(v)}</dd></div>`;
  paint();
  document.querySelectorAll("[data-cur]").forEach((b) => b.addEventListener("click", () => { cur = b.dataset.cur; paint(); }));

  $("[data-valid-text]").textContent = expired ? `Expired ${valid}` : `Valid until ${valid}`;
  if (expired) {
    $("[data-summary]").classList.add("is-expired");
    const pill = $("[data-state-pill]"); pill.textContent = "Expired"; pill.className = "bk-pill bk-pill--warn";
    $("[data-valid]").classList.add("is-expired");
    $("[data-expired-alert]").hidden = false;
    $("[data-expired-title]").textContent = `This quote expired on ${valid}`;
    document.querySelectorAll("[data-live-only]").forEach((e) => (e.hidden = true));
    $("[data-live-only2]").hidden = true;
    $("[data-expired-only]").hidden = false;
    if (acc.quote?.[id]?.newRequested) { const b = $("[data-new-quote]"); b.disabled = true; b.textContent = "New quote requested"; }
  }
  if (acc.quote?.[id]?.changes) $("[data-changes-note]").hidden = false;

  /* accept */
  const terms = $("[data-terms]");
  terms.addEventListener("change", () => ($("#q-terms-err").hidden = terms.checked));
  $("[data-accept]").addEventListener("click", () => {
    if (!terms.checked) { $("#q-terms-err").hidden = false; terms.focus(); return; }
    saveAccount({ quote: { ...(loadAccount().quote || {}), [id]: { ...(loadAccount().quote?.[id] || {}), accepted: true } } });
    location.href = `/black/pay.html?id=${encodeURIComponent(id)}`;
  });
  $("[data-new-quote]").addEventListener("click", (e) => {
    const a = loadAccount();
    saveAccount({ quote: { ...(a.quote || {}), [id]: { ...(a.quote?.[id] || {}), newRequested: true } } });
    e.currentTarget.disabled = true;
    e.currentTarget.textContent = "New quote requested";
    toast({ title: "New quote requested", text: `${lead.first} will send it within a working day.` });
  });

  /* request changes */
  const chg = $("#bk-changes");
  const chgText = $("#chg-text");
  $("[data-open-changes]").addEventListener("click", () => { $("#chg-err").hidden = true; chgText.removeAttribute("aria-invalid"); chg.showModal(); chgText.focus(); });
  $("[data-changes-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!chgText.value.trim()) { $("#chg-err").hidden = false; chgText.setAttribute("aria-invalid", "true"); chgText.focus(); return; }
    const a = loadAccount();
    saveAccount({ quote: { ...(a.quote || {}), [id]: { ...(a.quote?.[id] || {}), changes: chgText.value.trim() } } });
    chg.close();
    $("[data-changes-note]").hidden = false;
    toast({ title: "Request sent", text: `${lead.first} will reply within a working day.` });
  });
  chgText.addEventListener("input", () => { if (chgText.value.trim()) { $("#chg-err").hidden = true; chgText.removeAttribute("aria-invalid"); } });

  /* decline */
  const dec = $("#bk-decline");
  $("[data-open-decline]").addEventListener("click", () => dec.showModal());
  $("[data-decline-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const why = new FormData(e.currentTarget).get("why") || "";
    const a = loadAccount();
    saveAccount({ quote: { ...(a.quote || {}), [id]: { ...(a.quote?.[id] || {}), declined: why } } });
    location.href = `/black/brief.html?id=${encodeURIComponent(id)}`;
  });
  document.querySelectorAll("dialog [data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

  /* preview flags (fill is for previews only) */
  if (q.has("fill")) terms.checked = true;
  if (q.has("changes")) { chg.showModal(); if (q.has("fill")) chgText.value = "Could we split the fee: half now and half when the shortlist is delivered?"; }
  if (q.has("decline")) { dec.showModal(); if (q.has("fill")) dec.querySelector('input[value="The budget changed"]').checked = true; }

  const base = `/black/quote.html?black=default&id=${id}`;
  addPicker([
    ["quote", "J15-03 Quote (US$, Country Manager)", `/black/quote.html?black=default&id=BLK-2611-011`],
    ["cfo", "J15-03 Quote (₦, CFO)", `/black/quote.html?black=default&id=BLK-2611-007&fill`],
    ["changes", "J15-03a Request changes", `${base}&changes&fill`],
    ["decline", "J15-03b Decline", `${base}&decline&fill`],
    ["expired", "J15-03c Expired", `${base}&state=expired`],
  ], "");
}
