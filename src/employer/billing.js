/**
 * E6 PLAN AND BILLING (Figma section 851:10853)
 *
 *   E6-01  choose a plan, naira           employer/plans.html
 *   E6-01b choose a plan, US dollars      employer/plans.html?currency=usd
 *   E6-02  confirm your plan              employer/confirm-plan.html?plan=growth
 *   E6-02b confirm, US dollars            …&currency=usd
 *   E6-02c start the free month          employer/confirm-plan.html?plan=starter (no plan yet), or &trial
 *   E6-03b free month started            billing.html?view=trial-started
 *   E6-04a billing in the free month     billing.html?view=trial
 *   E0-02a your first month is free      openFreeMonth(): a dialog, first on the dashboard (home.js)
 *   E6-03a payment didn't go through      …&view=declined (Paystack decides, so it's a picker state)
 *   E6-03  plan active                    a dialog over billing.html after paying (?view=paid)
 *   E6-04  billing                        employer/billing.html
 *   E6-05  out of contact unlocks         openOutOfUnlocks(): a dialog any page can open
 *   E6-06  plan ended                     banner on the search page (?plan=ended)
 *
 * Payment works like the professional checkout (src/pro/checkout.js): Paystack's
 * window isn't designed, so "Continue to pay" waits a moment, then the plan is
 * active and billing opens with E6-03. No card fields: Paystack collects them.
 *
 * State: account key `plan` (see account.js). Contact unlocks left stay in the
 * account's `unlocks` key, which E4-06 already counts down: buying a plan
 * fills it up to the plan's allowance. Use unlocksLeft() / planNow() from here.
 */
import { loadAccount, saveAccount } from "./account.js";
import { esc, addPicker } from "./shell.js";
import { freeMonthSample } from "./free-month.js";
import { busy } from "../shared/auth-kit.js";

const params = new URLSearchParams(location.search);
const showPicker = () => import.meta.env?.DEV || params.has("preview");
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, root = document) => root.querySelector(s);

/* "Today" on the employer side: Wed 16 Dec 2026 */
const TODAY = "2026-12-16";
const RECEIPT = "HL-SUB-2612-4081";
const CARD = "4081";

/* ---------- the plans (E6-01 / E6-01b) ---------- */
export const PLANS = {
  starter: {
    name: "Starter", unlocks: 15, ngn: 75000, usd: 60, blurb: "For one or two hires a year",
    features: ["Entry-level and junior candidates", "Shortlists and hiring projects", "1 team member"],
    ready: ["15 contact unlocks added today", "Shortlists and hiring projects are ready", "Entry-level and junior candidates open to you"],
  },
  growth: {
    name: "Growth", unlocks: 40, ngn: 180000, usd: 145, blurb: "For teams hiring through the year", badge: "Most chosen",
    features: ["Entry to mid-level candidates", "Bulk hiring tools", "5 team members"],
    ready: ["40 contact unlocks added today", "Bulk hiring tools are switched on", "Invite up to 5 team members"],
  },
  enterprise: {
    name: "Enterprise", unlocks: 150, price: { ngn: ["From ₦3.5m", "a year"], usd: ["Custom", "yearly quote"] }, blurb: "For large or multi-country hiring",
    features: ["All seniority levels and expatriate vault", "Multiple team members", "Dedicated support"],
  },
};
const ORDER = ["starter", "growth", "enterprise"];

export const money = (n, cur) => (cur === "usd" ? `$${n.toLocaleString("en-US")}` : `₦${n.toLocaleString("en-US")}`);

/* ---------- dates ---------- */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const d = (iso) => new Date(`${iso}T12:00:00`);
const short = (iso, year = true) => `${d(iso).getDate()} ${MONTHS[d(iso).getMonth()].slice(0, 3)}${year ? ` ${d(iso).getFullYear()}` : ""}`;
const nth = (n) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;
function addMonth(iso, k = 1) {
  const t = d(iso);
  const day = t.getDate();
  t.setDate(1);
  t.setMonth(t.getMonth() + k);
  t.setDate(Math.min(day, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}

/* ---------- state ---------- */
/* Okafor Logistics' sample, as drawn in E6-04: Starter in September, Growth since October */
const SAMPLE_PLAN = {
  id: "growth", currency: "ngn", state: "active", method: "card", card: CARD,
  renews: "2027-01-10", receipt: RECEIPT,
  invoices: [
    { plan: "growth", date: "2026-12-10", amount: 180000, currency: "ngn" },
    { plan: "growth", date: "2026-11-10", amount: 180000, currency: "ngn" },
    { plan: "growth", date: "2026-10-10", amount: 180000, currency: "ngn" },
    { plan: "starter", date: "2026-09-10", amount: 75000, currency: "ngn" },
  ],
};
const UNLOCKS = 37; /* E4's sample count (shortlists.js) */

export const planNow = () => loadAccount().plan || structuredClone(SAMPLE_PLAN);
export const unlocksLeft = () => (planNow().state === "ended" ? 0 : loadAccount().unlocks ?? UNLOCKS);
/* the free month: nothing paid until `renews`, the first charge */
export const daysLeft = (plan) => Math.max(0, Math.round((d(plan.renews) - d(TODAY)) / 864e5));
const trialPlan = (cur = "ngn") => ({ id: "starter", trial: true, currency: cur, state: "active", method: "card", card: CARD, started: TODAY, renews: addMonth(TODAY), invoices: [] });
const savePlan = (plan, extra = {}) => saveAccount({ plan, ...extra });

/* preview links (any employer page): ?plan=ended|sample|starter (starter = the free month), ?unlocks=0, ?outofunlocks */
export function applyPlanPreview() {
  const p = params.get("plan");
  const changed = [];
  if (p === "ended") {
    savePlan({ ...structuredClone(SAMPLE_PLAN), state: "ended", ended: "2027-01-10", renews: null, celebrate: false }, { unlocks: 0 });
    changed.push("plan");
  } else if (p === "starter" && !location.pathname.endsWith("confirm-plan.html")) {
    saveAccount(freeMonthSample());
    changed.push("plan");
  } else if (p === "sample" && !location.pathname.endsWith("confirm-plan.html")) {
    /* coming from the free month or a new account: put the rest of the Growth sample back too */
    const now = loadAccount().plan;
    if (now?.trial || now?.state === "none") saveAccount({ ...Object.fromEntries(Object.keys(freeMonthSample()).map((k) => [k, undefined])) });
    saveAccount({ plan: undefined, unlocks: undefined });
    changed.push("plan");
  }
  if (params.get("unlocks") === "0") {
    saveAccount({ unlocks: 0 });
    changed.push("unlocks");
  }
  if (!changed.length) return;
  changed.forEach((k) => params.delete(k));
  history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
}

/* ---------- E6-01 / E6-01b choose a plan ---------- */
export function initPlans() {
  let cur = params.get("currency") === "usd" ? "usd" : planNow().currency === "usd" && !params.has("currency") ? "usd" : "ngn";
  const list = $("[data-plan-cards]");
  const body = $("[data-plans-body]");
  const sub = $("[data-plans-sub]");

  function card(id) {
    const p = PLANS[id];
    const [price, per] = p.price ? p.price[cur] : [money(p[cur], cur), "a month"];
    const feat = p.badge ? "eb-plan--feature" : "";
    const action = id === "enterprise"
      ? `<a href="#" class="eb-plan__btn" data-parked>Talk to us<span class="sr-only"> about Enterprise</span></a>`
      : `<a href="/employer/confirm-plan.html?plan=${id}${cur === "usd" ? "&currency=usd" : ""}" class="eb-plan__btn">Choose ${esc(p.name)}</a>`;
    return `<li class="eb-plan ${feat}">
      <div class="eb-plan__name"><h2>${esc(p.name)}</h2>${p.badge ? `<span class="eb-plan__badge">${esc(p.badge)}</span>` : ""}</div>
      <div class="eb-plan__price"><p><strong>${esc(price)}</strong> <span>${esc(per)}</span></p><p class="eb-plan__blurb">${esc(p.blurb)}</p></div>
      <hr class="eb-plan__rule" />
      <p class="eb-plan__unlocks"><strong>${p.unlocks}</strong> contact unlocks a month</p>
      <ul class="eb-plan__features" role="list">${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      ${action}
    </li>`;
  }

  function render(animate) {
    body.classList.toggle("is-usd", cur === "usd");
    sub.textContent = cur === "usd" ? "Invoiced in USD. Pay by international card or bank transfer." : "Pay monthly. Cancel any time.";
    document.querySelectorAll("[data-cur]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cur === cur)));
    list.innerHTML = ORDER.map(card).join("");
    if (animate && !reduce()) list.querySelectorAll(".eb-plan__price strong").forEach((el) => el.animate([{ opacity: 0.2, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }));
  }
  render(false);
  document.querySelectorAll("[data-cur]").forEach((b) =>
    b.addEventListener("click", () => {
      if (b.dataset.cur === cur) return;
      cur = b.dataset.cur;
      render(true);
      const url = new URL(location.href);
      if (cur === "usd") url.searchParams.set("currency", "usd");
      else url.searchParams.set("currency", "ngn");
      history.replaceState(null, "", url);
    }),
  );
  if (showPicker()) addPicker(FRAMES, cur === "usd" ? "e6-01b" : "e6-01");
}

/* ---------- E6-02 / E6-02b / E6-03a confirm your plan ---------- */
const METHODS = {
  ngn: [["card", "Card", "m-card"], ["transfer", "Bank transfer", "m-bank"], ["ussd", "USSD", "m-dial"]],
  usd: [["card", "International card", "m-card"], ["transfer", "Bank in USD", "m-bank"]],
};
const NEXT = {
  ngn: {
    card: ["card-lg", "Pay with your card in Paystack’s secure window", "Your plan renews automatically each month. With bank transfer or USSD, you renew yourself each month."],
    transfer: ["m-bank", "Pay by bank transfer in Paystack’s secure window", "Paystack gives you an account to pay into. You renew yourself each month; we’ll email you a week before."],
    ussd: ["m-dial", "Pay with a USSD code in Paystack’s secure window", "Pick your bank and dial the code Paystack shows you. You renew yourself each month."],
  },
  usd: {
    card: ["card-lg", "Pay with your card in Paystack’s secure window", "Visa, Mastercard or American Express. Your plan renews automatically each month."],
    transfer: ["m-bank", "Pay by bank transfer in US dollars", "Paystack gives you a USD account to pay into. You renew yourself each month; we’ll email you a week before."],
  },
};
const SECURED = {
  ngn: "Opens Paystack’s secure window. Hilora never sees your card or bank details.",
  usd: "USD prices are set by Hilora. There’s no conversion on your invoice.",
};

export function initConfirmPlan() {
  const id = ["starter", "growth"].includes(params.get("plan")) ? params.get("plan") : null;
  if (!id) {
    location.replace("/employer/plans.html");
    return;
  }
  const cur = params.get("currency") === "usd" ? "usd" : "ngn";
  let declined = params.get("view") === "declined";
  const trial = id === "starter" && (params.has("trial") || planNow().state === "none");
  const p = PLANS[id];
  const price = money(p[cur], cur);
  const renews = addMonth(TODAY);
  const form = $("[data-pay-form]");
  const go = $("[data-go]");
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());

  document.title = `Confirm your ${p.name} plan · Hilora`;
  $("[data-co-h1]").textContent = `Confirm your ${p.name} plan`;
  $("[data-co-amount]").textContent = price;
  $("[data-co-what]").innerHTML = `${esc(p.name)} plan <span aria-hidden="true">·</span> ${p.unlocks} contact unlocks a month`;
  $("[data-co-starts]").textContent = `Today, ${short(TODAY)}`;
  $("[data-co-renews]").textContent = short(renews);
  $("[data-change]").href = `/employer/plans.html${cur === "usd" ? "?currency=usd" : ""}`;
  $("[data-secured]").textContent = SECURED[cur];

  const methods = $("[data-methods]");
  methods.classList.toggle("is-two", cur === "usd");
  methods.innerHTML = METHODS[cur]
    .map(([v, label, icon], i) => `<label class="bz-co__method pc-method"><input type="radio" name="method" value="${v}"${i === 0 ? " checked" : ""} /><span class="bz-co__micon" style="--icon: url(/assets/pro/pay/${icon}.svg)"></span>${esc(label)}</label>`)
    .join("");

  function show(method, animate) {
    const failed = declined && method === "card";
    const [icon, title, text] = NEXT[cur][method];
    $("[data-declined]").hidden = !failed;
    $("[data-next]").hidden = failed;
    $("[data-next-icon]").style.setProperty("--icon", `url(/assets/pro/pay/${icon}.svg)`);
    $("[data-next-title]").textContent = title;
    $("[data-next-text]").textContent = text;
    $("[data-co-note]").textContent = failed ? "You haven’t been charged. Your plan starts once payment goes through." : `After you pay, your ${p.unlocks} contact unlocks are ready to use.`;
    go.textContent = failed ? "Try again" : `Continue to pay ${price}`;
    if (animate && !reduce()) $("[data-next]").animate([{ opacity: 0.2, transform: "translateY(4px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  }
  show("card", false);
  if (trial) {
    /* E6-02c: card only, nothing to pay today */
    const free = money(0, cur);
    document.title = "Start your free month · Hilora";
    $("[data-co-h1]").textContent = "Start your free month on Starter";
    $("[data-co-amount]").textContent = free;
    $("[data-co-rows]").innerHTML = [["Free until", short(renews)], ["First charge", `${price} on ${short(renews)}`], ["After that", `${price} every month`]]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    $("[data-co-note]").textContent = `Cancel in Billing before ${short(renews, false)} and you won’t be charged.`;
    $("#eb-pay-title").textContent = "Add your card";
    methods.hidden = true;
    $("[data-next-title]").textContent = "Add your card in Paystack’s secure window";
    $("[data-next-text]").textContent = `We’ll charge this card ${price} on ${short(renews)}, then every month until you cancel.`;
    $("[data-secured]").textContent = SECURED.ngn;
    go.textContent = "Start free month";
  }
  form.addEventListener("change", (e) => e.target.name === "method" && show(e.target.value, true));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const method = form.method.value;
    busy(go, true);
    go.setAttribute("aria-label", "Waiting for Paystack");
    form.querySelectorAll("input").forEach((i) => (i.disabled = true));
    setTimeout(() => {
      if (trial) {
        savePlan({ ...trialPlan(cur), celebrate: true }, { unlocks: p.unlocks });
        location.href = "/employer/billing.html";
        return;
      }
      const before = loadAccount().plan || SAMPLE_PLAN;
      const plan = {
        id, currency: cur, state: "active", method, card: method === "card" ? CARD : null,
        started: TODAY, renews, receipt: RECEIPT, paid: p[cur], celebrate: true,
        invoices: [{ plan: id, date: TODAY, amount: p[cur], currency: cur }, ...(before.invoices || [])],
      };
      savePlan(plan, { unlocks: p.unlocks });
      location.href = "/employer/billing.html";
    }, reduce() ? 300 : 1400);
  });

  if (showPicker()) addPicker(FRAMES, trial ? "e6-02c" : declined ? "e6-03a" : cur === "usd" ? "e6-02b" : "e6-02");
}

/* ---------- E6-04 billing, E6-03 plan active ---------- */
export function initBilling() {
  if (params.get("view") === "paid") {
    /* preview: E6-03 as drawn, Growth just paid for by card (the sample renews 10 Jan) */
    savePlan({ ...structuredClone(SAMPLE_PLAN), paid: 180000, celebrate: true }, { unlocks: 40 });
    params.delete("view");
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
  }
  if (["trial", "trial-started"].includes(params.get("view"))) {
    const started = params.get("view") === "trial-started";
    if (started) savePlan({ ...trialPlan(), celebrate: true }, { unlocks: 15 });
    else saveAccount(freeMonthSample()); /* the same month as the dashboard, E10-01a */
    params.delete("view");
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
  }
  const acc = loadAccount();
  const plan = planNow();
  const trial = !!plan.trial && plan.state !== "ended";
  if (plan.state === "none") return location.replace("/employer/plans.html"); /* no plan yet (E10-02): nothing to bill */
  const p = PLANS[plan.id] || PLANS.growth;
  const cur = plan.currency === "usd" ? "usd" : "ngn";
  const price = money(p[cur], cur);
  const ended = plan.state === "ended";
  const left = unlocksLeft();
  const pct = Math.max(0, Math.min(100, (left / p.unlocks) * 100));
  const payWith = plan.method === "card" ? `Card ending ${plan.card || CARD}` : plan.method === "ussd" ? "USSD" : "Bank transfer";
  const auto = plan.method === "card";
  const renewDay = plan.renews ? d(plan.renews).getDate() : 10;
  const linkRow = (label, sub, value, action) => `<div class="eb-row">
      <div class="eb-row__label"><span class="eb-row__title">${label}</span>${sub ? `<span class="eb-row__sub">${sub}</span>` : ""}</div>
      <span class="eb-row__value">${value}</span>${action || ""}
    </div>`;

  $("[data-billing]").innerHTML = `
    <section class="eb-sum" aria-labelledby="eb-sum-name">
      <div class="eb-sum__name"><h2 id="eb-sum-name">${esc(p.name)}</h2><span class="eb-status ${ended ? "eb-status--ended" : ""}">${ended ? "Ended" : trial ? "Free month" : "Active"}</span></div>
      <p class="eb-sum__price"><strong>${esc(trial ? money(0, cur) : price)}</strong> <span>${trial ? `until ${short(plan.renews)}` : "per month"}</span></p>
      <p class="eb-sum__when ${ended ? "is-ended" : ""}"><img src="/assets/employer/bill/dot-green.svg" width="10" height="10" alt="" />${ended ? `Ended on ${short(plan.ended)}` : trial ? `Then ${esc(price)} a month` : `Renews on ${short(plan.renews)}`}</p>
      <ul class="eb-sum__incl" role="list">
        <li>${p.unlocks} contact unlocks a month</li>${p.features.map((f) => `<li>${esc(f)}</li>`).join("")}
      </ul>
      <div class="eb-meter">
        <p class="eb-meter__label"><span id="eb-meter-label">Contact unlocks</span><span>${left} of ${p.unlocks} left</span></p>
        <div class="eb-meter__track" role="meter" aria-labelledby="eb-meter-label" aria-valuemin="0" aria-valuemax="${p.unlocks}" aria-valuenow="${left}" aria-valuetext="${left} of ${p.unlocks} left"><i style="width: ${pct}%"></i></div>
      </div>
      ${ended
        ? `<a href="/employer/confirm-plan.html?plan=${esc(plan.id)}${cur === "usd" ? "&currency=usd" : ""}" class="em-btn eb-sum__btn">${plan.trial ? `Pay for ${esc(p.name)}` : "Renew plan"}</a>`
        : `<a href="/employer/plans.html${cur === "usd" ? "?currency=usd" : ""}" class="em-btn em-btn--ghost eb-sum__btn">Change plan</a>`}
    </section>

    <div class="eb-details">
      <section aria-labelledby="eb-h-details">
        <h2 class="eb-details__h" id="eb-h-details">Plan details</h2>
        ${ended
          ? linkRow("Plan ended", "Renew to message professionals again", short(plan.ended)) + linkRow("Recurring charge", "Nothing is charged while your plan has ended", "None")
          : trial
          ? linkRow("First charge", "The day your free month ends", short(plan.renews)) + linkRow("Monthly price", `Charged to your ${payWith.toLowerCase()} from ${short(plan.renews, false)}`, esc(price))
          : linkRow("Renewal date", auto ? "Your plan renews every month" : "Pay by this date to keep your plan", short(plan.renews)) +
            `<div class="eb-row"><div class="eb-row__label"><span class="eb-row__title">Recurring charge</span><span class="eb-row__sub">${auto ? `Charged to your card ending ${esc(plan.card || CARD)}` : `You pay by ${plan.method === "ussd" ? "USSD" : "bank transfer"} each month`}</span></div><span class="eb-row__value eb-row__value--bold">${esc(price)}</span></div>`}
        <div class="eb-row"><div class="eb-row__label"><span class="eb-row__title">Contact unlocks</span><span class="eb-row__sub">${ended ? "Renew to get more" : `Resets on ${short(plan.renews, false)}`}</span></div><span class="eb-row__value eb-row__value--ok ${left ? "" : "is-none"}">${left} of ${p.unlocks} left</span></div>
      </section>

      <section aria-labelledby="eb-h-manage">
        <h2 class="eb-details__h" id="eb-h-manage">Manage plan</h2>
        ${linkRow("Plan type", "", esc(p.name))}
        ${linkRow("Billing cycle", "", `Monthly, on the ${nth(renewDay)}`)}
        ${linkRow("Payment method", "Paid through Paystack", esc(payWith), `<a href="#" class="eb-act" data-parked>Update<span class="sr-only"> payment method</span></a>`)}
        ${linkRow("Receipts sent to", "", esc(acc.email), `<a href="#" class="eb-act" data-parked>Update<span class="sr-only"> receipt email</span></a>`)}
        ${linkRow("Invoice currency", cur === "usd" ? "Nigerian companies can pay in naira" : "International companies can pay in USD", cur === "usd" ? "US dollars ($)" : "Naira (₦)", `<a href="/employer/plans.html?currency=${cur === "usd" ? "ngn" : "usd"}" class="eb-act">Switch to ${cur === "usd" ? "naira" : "USD"}</a>`)}
      </section>

      <section aria-labelledby="eb-h-inv">
        <h2 class="eb-details__h" id="eb-h-inv">Invoices</h2>
        ${(plan.invoices || []).map((inv) => linkRow(`${esc(PLANS[inv.plan]?.name || "Growth")} plan, ${MONTHS[d(inv.date).getMonth()]}`, short(inv.date), esc(money(inv.amount, inv.currency)), `<a href="#" class="eb-act" data-parked>Download<span class="sr-only"> invoice for ${MONTHS[d(inv.date).getMonth()]} ${d(inv.date).getFullYear()}</span></a>`)).join("") || `<p class="eb-row__sub">No invoices yet.${trial ? ` Your first one arrives on ${short(plan.renews)}.` : ""}</p>`}
      </section>

      ${ended ? "" : `<p class="eb-cancel">Need to cancel your ${trial ? "free month" : "plan"}? <a href="#" data-parked>Cancel ${trial ? "free month" : "plan"}</a></p>`}
    </div>`;

  /* E6-03 plan active, once, straight after paying */
  const dlg = $("[data-done]");
  if (plan.celebrate) {
    savePlan({ ...plan, celebrate: false });
    const paid = money(plan.paid ?? p[cur], cur);
    $("[data-done-title]").textContent = `You’re on ${p.name}`;
    $("[data-done-lead]").innerHTML = `${esc(paid)} paid today.<br />Renews on ${short(plan.renews, false)} for ${esc(price)} a month.`;
    $("[data-done-next]").textContent = `Your ${p.unlocks} contact unlocks are ready`;
    $("[data-done-items]").innerHTML = p.ready.map((t) => `<li>${esc(t)}</li>`).join("");
    $("[data-done-email]").textContent = acc.email;
    $("[data-done-ref]").textContent = `Receipt ${plan.receipt || RECEIPT}`;
    $("[data-done-plan]").textContent = `${p.name} plan`;
    $("[data-done-allow]").textContent = `${p.unlocks} contact unlocks a month`;
    $("[data-done-rows]").innerHTML = [
      ["Paid today", paid, true],
      ["Next payment", short(plan.renews, false)],
      ["Paying with", payWith],
      ["Renews", auto ? "Automatically, monthly" : "You renew each month"],
    ].map(([k, v, b]) => `<div><dt>${k}</dt><dd${b ? ' class="is-bold"' : ""}>${esc(v)}</dd></div>`).join("");
    if (trial) {
      /* E6-03b: nothing paid, so no receipt */
      const first = short(plan.renews, false);
      $("[data-done-title]").textContent = "Your free month has started";
      $("[data-done-lead]").innerHTML = `${esc(p.name)} is free until ${short(plan.renews)}.<br />Then it’s ${esc(price)} a month unless you cancel.`;
      $("[data-done-items]").innerHTML = [`${p.unlocks} contact unlocks`, ...p.features.slice(0, 2)].map((t) => `<li>${esc(t)}</li>`).join("");
      $("[data-done-sent]").textContent = "We’ve emailed the details to";
      $("[data-done-ref]").hidden = $("[data-done-dl]").hidden = true;
      $("[data-done-foot]").textContent = `Cancel in Billing before ${first} and you won’t be charged.`;
      $("[data-done-rows]").innerHTML = [["Due today", money(0, cur)], ["First charge", `${price} on ${first}`], ["Paying with", payWith], ["Renews", "Automatically, monthly"]]
        .map(([k, v]) => `<div><dt>${k}</dt><dd class="is-bold">${esc(v)}</dd></div>`).join("");
    }
    dlg.showModal();
    $("[data-done-close]").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
    dlg.addEventListener("close", () => $("#main").focus());
  }

  if (showPicker()) addPicker(FRAMES, trial ? (plan.celebrate ? "e6-03b" : "e6-04a") : plan.celebrate ? "e6-03" : "e6-04");
}

/* ---------- E6-05 out of contact unlocks ---------- */
/**
 * Opens "You're out of contact unlocks" (E6-05). Call it when someone tries
 * to use an unlock with unlocksLeft() === 0 (E4-06), passing the control that
 * was clicked so focus goes back to it. The dialog is added to the page the
 * first time, so pages need no extra markup.
 */
function outDialog(from) {
  let dlg = $("[data-out-of-unlocks]");
  if (!dlg) {
    dlg = document.createElement("dialog");
    dlg.className = "eb-out";
    dlg.setAttribute("aria-labelledby", "eb-out-title");
    dlg.setAttribute("aria-describedby", "eb-out-text");
    dlg.dataset.outOfUnlocks = "";
    document.body.append(dlg);
    dlg.addEventListener("click", (e) => (e.target === dlg || e.target.closest("[data-out-close]")) && dlg.close());
    dlg.addEventListener("close", () => dlg._back?.isConnected && dlg._back.focus());
  }
  dlg._back = from;
  return dlg;
}

/* E0-02a "Your first month on Starter is free!": after the email code, and
   when someone with no plan tries to contact a professional */
export function openFreeMonth(from = document.activeElement) {
  const dlg = outDialog(from);
  const p = PLANS.starter;
  const cur = planNow().currency === "usd" ? "usd" : "ngn";
  dlg.innerHTML = `
    <div class="eb-out__main">
      <h2 class="eb-out__title" id="eb-out-title">Your first month on Starter is free!</h2>
      <p class="eb-out__text" id="eb-out-text">Add a card to start. After that it’s ${money(p[cur], cur)} a month, and you can cancel any time.</p>
      <div class="eb-out__actions">
        <a href="/employer/confirm-plan.html?plan=starter${cur === "usd" ? "&currency=usd" : ""}" class="em-btn eb-out__go">Start free month</a>
        <button type="button" class="eb-out__later" data-out-close>Browse first</button>
      </div>
    </div>
    <div class="eb-out__side">
      <div class="eb-out__plan">
        <p class="eb-out__plan-name">${p.name}</p>
        <p class="eb-out__plan-price eb-out__plan-price--free"><strong>${money(0, cur)}</strong> <span>for the first month</span></p>
        <ul class="eb-out__plan-list" role="list">${[`${p.unlocks} contact unlocks a month`, ...p.features.slice(0, 2)].map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </div>
    </div>`;
  dlg.showModal();
  dlg.querySelector(".eb-out__go").focus();
  return dlg;
}

export function openOutOfUnlocks(from = document.activeElement) {
  if (planNow().state === "none") return openFreeMonth(from);
  const dlg = outDialog(from);
  const plan = planNow();
  const p = PLANS[plan.id] || PLANS.growth;
  const cur = plan.currency === "usd" ? "usd" : "ngn";
  const upId = plan.id === "starter" ? "growth" : "enterprise";
  const up = PLANS[upId];
  const [upPrice, upPer] = up.price ? up.price[cur] : [money(up[cur], cur), "a month"];
  const upList = upId === "enterprise" ? [`${up.unlocks} contact unlocks a month`, up.features[0], up.features[2]] : [`${up.unlocks} contact unlocks a month`, ...up.features.slice(0, 2)];
  const ended = plan.state === "ended";
  dlg.innerHTML = `
    <div class="eb-out__main">
      <span class="eb-out__used">${ended ? (plan.trial ? "Free month ended" : "Plan ended") : `${p.unlocks} of ${p.unlocks} used this month`}</span>
      <h2 class="eb-out__title" id="eb-out-title">You’re out of contact unlocks</h2>
      <p class="eb-out__text" id="eb-out-text">${ended
        ? plan.trial ? `Your free month ended on ${short(plan.ended)}. Choose a plan to contact someone.` : `Your ${esc(p.name)} plan ended on ${short(plan.ended)}. Renew it, or move to a bigger plan, to contact someone.`
        : `Your ${esc(p.name)} plan adds ${p.unlocks} more on ${short(plan.renews)}. To contact someone now, move to a bigger plan.`}</p>
      <div class="eb-out__actions">
        <a href="/employer/plans.html${cur === "usd" ? "?currency=usd" : ""}" class="em-btn eb-out__go">See plans</a>
        <button type="button" class="eb-out__later" data-out-close>Not now</button>
      </div>
    </div>
    <div class="eb-out__side">
      <div class="eb-out__plan">
        <p class="eb-out__plan-name">${esc(up.name)}</p>
        <p class="eb-out__plan-price"><strong>${esc(upPrice)}</strong> <span>${esc(upPer)}</span></p>
        <ul class="eb-out__plan-list" role="list">${upList.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </div>
    </div>`;
  dlg.showModal();
  dlg.querySelector(".eb-out__go").focus();
  return dlg;
}

/* E1-01c / E1-01d someone above the plan: "View Profile" in search, or a link
   to their profile. `need` is the plan that opens them (plan-access.js) */
export function openUpgrade(need, years, from = document.activeElement) {
  const dlg = outDialog(from);
  const plan = planNow();
  const own = PLANS[plan.state === "none" ? "starter" : plan.id] || PLANS.growth;
  const up = PLANS[need];
  const cur = plan.currency === "usd" ? "usd" : "ngn";
  const [price, per] = up.price ? up.price[cur] : [money(up[cur], cur), "a month"];
  const list = need === "enterprise" ? ["Candidates at every level", up.features[2]] : [up.features[0], up.features[2]];
  const verb = plan.state === "none" ? "Choose" : "Upgrade to";
  dlg.innerHTML = `
    <div class="eb-out__main">
      <h2 class="eb-out__title" id="eb-out-title">${verb} ${esc(up.name)} to view this candidate</h2>
      <p class="eb-out__text" id="eb-out-text">This candidate has ${years} years’ experience. ${plan.state === "active" ? "Your" : "The"} ${esc(own.name)} plan only covers candidates with up to ${own === PLANS.starter ? 2 : 5} years.</p>
      <div class="eb-out__actions">
        ${need === "enterprise"
          ? `<a href="#" class="em-btn eb-out__go" data-parked>Talk to us<span class="sr-only"> about Enterprise</span></a>`
          : `<a href="/employer/confirm-plan.html?plan=${need}${cur === "usd" ? "&currency=usd" : ""}" class="em-btn eb-out__go">${verb} ${esc(up.name)}</a>`}
        <button type="button" class="eb-out__later" data-out-close>Not now</button>
      </div>
    </div>
    <div class="eb-out__side">
      <div class="eb-out__plan">
        <p class="eb-out__plan-name">${esc(up.name)}</p>
        <p class="eb-out__plan-price"><strong>${esc(price)}</strong> <span>${esc(per)}</span></p>
        <ul class="eb-out__plan-list" role="list">${[`${up.unlocks} contact unlocks a month`, ...list].map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </div>
    </div>`;
  dlg.showModal();
  dlg.querySelector(".eb-out__go").focus();
  return dlg;
}

/* preview: ?outofunlocks on any employer page */
export function initOutOfUnlocksPreview() {
  if (!params.has("outofunlocks")) return;
  params.delete("outofunlocks");
  history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
  requestAnimationFrame(() => openOutOfUnlocks());
}

/* ---------- E6-06 plan ended (search page banner) ---------- */
export function initPlanBanner() {
  const plan = planNow();
  const slot = $("[data-verify-banner]");
  if (plan.state !== "ended" || !slot) return;
  const p = PLANS[plan.id] || PLANS.growth;
  const box = document.createElement("div");
  box.className = "em-vb eb-ended";
  box.setAttribute("role", "status");
  const [title, text, href, label] = plan.trial
    ? [`Your free month ended on ${short(plan.ended, false)}.`, "Your shortlists and notes are safe. Choose a plan to message professionals again.", "/employer/plans.html", "Choose a plan"]
    : [`Your ${esc(p.name)} plan ended on ${short(plan.ended, false)}.`, "Your shortlists and notes are safe. Renew to message professionals again.", `/employer/confirm-plan.html?plan=${esc(plan.id)}${plan.currency === "usd" ? "&currency=usd" : ""}`, "Renew plan"];
  box.innerHTML = `
    <span class="em-vb__icon eb-ended__icon" aria-hidden="true">!</span>
    <div class="em-vb__text"><p class="em-vb__title">${title}</p><p class="eb-ended__text">${text}</p></div>
    <a href="${href}" class="em-vb__fix">${label}</a>`;
  slot.before(box);
}

/* the "Preview state" picker on E6 pages */
const FRAMES = [
  ["e6-01", "E6-01 Choose a plan", "/employer/plans.html?currency=ngn"],
  ["e6-01b", "E6-01b Choose a plan · USD", "/employer/plans.html?currency=usd"],
  ["e6-02", "E6-02 Confirm your plan", "/employer/confirm-plan.html?plan=growth"],
  ["e6-02b", "E6-02b Confirm · USD", "/employer/confirm-plan.html?plan=growth&currency=usd"],
  ["e6-02c", "E6-02c Start the free month", "/employer/confirm-plan.html?plan=starter&trial"],
  ["e6-03", "E6-03 Plan active", "/employer/billing.html?view=paid"],
  ["e6-03a", "E6-03a Payment didn’t go through", "/employer/confirm-plan.html?plan=growth&view=declined"],
  ["e6-03b", "E6-03b Free month started", "/employer/billing.html?view=trial-started"],
  ["e6-04", "E6-04 Billing", "/employer/billing.html?plan=sample"],
  ["e6-04a", "E6-04a Billing in the free month", "/employer/billing.html?view=trial"],
  ["e6-05", "E6-05 Out of contact unlocks", "/employer/shortlist.html?id=finance-director&unlocks=0&outofunlocks"],
  ["e6-06", "E6-06 Plan ended", "/employer/search.html?plan=ended"],
];
