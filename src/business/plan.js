/**
 * The contractor's plan (Figma J13-11 to J13-12b).
 *
 * Kept for the browser session in sessionStorage "hilora:plan" so the sidebar,
 * the paywall, checkout and the receipt agree. Until something is stored, a
 * page's own <body data-free-used> wins (J13-16 shows 0, J13-06 onwards 2).
 *   { freeUsed: 3 }                               3 of 3 free bookings used
 *   { freeUsed: 3, sub: { method, receipt, … } }  subscribed (J13-12b)
 * The first 3 bookings are free, then 1 every calendar month, which doesn't carry
 * over (client, 22 Dec). `of` is how many are on offer (3, then 1) and `month`
 * says when it is: "" 20 Nov, "dec" 7 Dec (J13-11b), "late" 15 Dec (J13-11c).
 * A free booking is used when you accept, and comes back if it's cancelled (the
 * designer's suggestion; to be confirmed with the client).
 * sub.status moves through the Subscription frames:
 *   "new"     just paid (J13-12b sidebar says "Subscribed")
 *   "active"  J13-13a  Monthly plan · Active, renews 20 Dec
 *   "failed"  J13-13   the 20 Dec renewal was declined; 7 days' grace to 27 Dec
 *   "lapsed"  J13-13b  the last retry failed on 27 Dec; back to 1 free booking a month, from 1 Jan
 *   "ending"  cancelled; everything works until the paid month is over
 * Dates are counted from the prototype's "today", Fri 20 Nov 2026 (the design used 22 Nov):
 * renewal a month on, 7 days' grace after a failed payment.
 */
const KEY = "hilora:plan";
export const FREE = 3;
export const PRICE = 10000;
const WHEN = {
  "": { today: "20 Nov", renews: "20 Dec", renewsFull: "20 Dec 2026", next: "1 December", useBy: "30 November" },
  dec: { today: "7 Dec", renews: "7 Jan", renewsFull: "7 Jan 2027", next: "1 January", useBy: "31 December" },
  late: { today: "15 Dec", renews: "15 Jan", renewsFull: "15 Jan 2027", next: "1 January", useBy: "31 December" },
};
/** The plan's dates, counted from the day it is. */
export const planDates = (plan = loadPlan()) => WHEN[plan.month] || WHEN[""];

export const METHODS = {
  card: { label: "Card", paying: "Card ending 0921", renews: "Automatically, monthly" },
  transfer: { label: "Bank transfer", paying: "Bank transfer", renews: "You renew each month" },
  ussd: { label: "USSD", paying: "USSD", renews: "You renew each month" },
};

export function loadPlan() {
  let saved = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {
    /* private mode or bad JSON: fall back to the page default */
  }
  const freeUsed = saved.freeUsed ?? Number(document.body.dataset.freeUsed || 0);
  return { freeUsed, of: saved.of || FREE, month: saved.month || "", sub: saved.sub || null };
}

export function savePlan(patch) {
  const next = { ...loadPlan(), ...patch };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* nothing to do: the page still works for this visit */
  }
  return next;
}

export function resetPlan() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** "free", "new", "active", "ending", "failed" or "lapsed". */
export const planStatus = (plan = loadPlan()) => (plan.sub ? plan.sub.status || "active" : "free");

/**
 * Confirming a booking needs the paywall: free bookings used up with no plan,
 * or the plan lapsed. A failed renewal still has its grace period, so not then.
 */
export function needsPlan(plan = loadPlan()) {
  const status = planStatus(plan);
  return status === "lapsed" || (status === "free" && plan.freeUsed >= plan.of);
}

/** A free booking is used on accepting, and given back if you then cancel. */
export function countFree(n) {
  const { freeUsed, of, sub } = loadPlan();
  if (!sub) savePlan({ freeUsed: Math.min(of, Math.max(0, freeUsed + n)) });
}

export function subscribe(method) {
  const { today, renews, renewsFull } = planDates();
  return savePlan({
    sub: {
      method,
      status: "new",
      paidOn: today,
      renews,
      renewsFull,
      receipt: "HL-SUB-2611-0921",
      amount: PRICE,
      payments: 1,
      failedPayments: 0,
      last: today,
    },
  });
}

/** The receipt has been seen: the sidebar settles from "Subscribed" to J13-13a's wording. */
export function settlePlan() {
  const { sub } = loadPlan();
  if (sub?.status === "new") savePlan({ sub: { ...sub, status: "active" } });
}

/* The renewal frames, as stored plans (also used by the preview pickers). */
const STATES = {
  active: { status: "active", payments: 1, failedPayments: 0, last: "20 Nov" },
  failed: { status: "failed", payments: 2, failedPayments: 1, last: "20 Dec", grace: "27 Dec", graceFull: "27 Dec 2026" },
  lapsed: { status: "lapsed", payments: 3, failedPayments: 2, last: "27 Dec", lapsedOn: "27 Dec", lapsedFull: "27 Dec 2026" },
};
export function setPlanState(state, method = "card") {
  if (state === "free") return savePlan({ freeUsed: 2, sub: null });
  const { today, renews, renewsFull } = WHEN[""];
  return savePlan({
    freeUsed: FREE,
    sub: { method, paidOn: today, renews, renewsFull, receipt: "HL-SUB-2611-0921", amount: PRICE, ...STATES[state] },
  });
}

/**
 * Paying after a failed renewal or a lapse (filled in: no frame). The plan is
 * active again and the next renewal moves on a month.
 */
export function renew(method) {
  const { sub } = loadPlan();
  const base = sub || { payments: 0, failedPayments: 0 };
  return savePlan({
    freeUsed: FREE,
    sub: {
      ...base,
      method,
      status: "active",
      paidOn: base.status === "lapsed" ? "30 Dec" : "24 Dec",
      last: base.status === "lapsed" ? "30 Dec" : "24 Dec",
      renews: base.status === "lapsed" ? "30 Jan" : "20 Jan",
      renewsFull: base.status === "lapsed" ? "30 Jan 2027" : "20 Jan 2027",
      receipt: "HL-SUB-2612-0921",
      amount: PRICE,
      payments: base.payments + 1,
      grace: undefined,
      lapsedOn: undefined,
    },
  });
}

/**
 * Cancel the plan. While it's paid for, it runs to the end of the month and can be
 * kept after all; with a failed payment there's nothing left to run, so you're back
 * on the free bookings, 1 a month from January.
 */
export function endPlan() {
  const { sub } = loadPlan();
  if (["failed", "lapsed"].includes(sub.status)) return savePlan({ sub: null, of: 1, freeUsed: 1, month: "late" });
  return savePlan({ sub: { ...sub, status: "ending" } });
}
export const keepPlan = () => savePlan({ sub: { ...loadPlan().sub, status: "active" } });
export const updatePlan = (patch) => savePlan({ sub: { ...loadPlan().sub, ...patch } });
