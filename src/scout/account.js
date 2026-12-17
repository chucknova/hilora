/**
 * The scout's account, kept in sessionStorage "hilora:scout".
 *
 * Keys:
 *   status     "none" (hasn't applied) | "review" | "approved" | "declined". Missing = "approved".
 *   sent       application sent, "YYYY-MM-DD" (S1-05, S0-01 banner)
 *   reason     why it was declined (S0-03)
 *   email      the work email typed on S1-02 (S1-05 "We'll email you at …")
 *   draft      the application form as typed: { step, fields: { name: value }, files: { name: file name } }
 *   checklist  { payout: bool, rules: bool } — S0 "Get ready to scout". Missing = both done
 *              when approved with referrals, else not done.
 *   welcomed   true once the "You're approved" banner (S0-02) is closed
 *   referrals  list of referrals (see data.js REFERRALS); missing = the sample
 *   closedNow  mandate ids closed to new referrals in a preview (S2-02)
 *   noMandates true in the S2-03 preview: no open mandates
 *   frame      the last preview preset picked (for the Preview state picker)
 *
 * A fresh session counts as Bisola Adebayo, an approved scout with the sample
 * referrals in data.js (two in progress, three hired, five closed).
 * Preview flag ?scout=review|approved|ready|declined|active|referred|none|empty|closed
 * puts that state in first, then drops the flag from the address.
 */
import { REFERRALS, CHINEDU } from "./data.js";

const KEY = "hilora:scout";

export function loadAccount() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}
export function saveAccount(patch) {
  const next = { ...loadAccount(), ...patch };
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}

export const status = () => loadAccount().status || "approved";
export const isApproved = () => status() === "approved";
export const referrals = () => structuredClone(loadAccount().referrals || REFERRALS);
/* change one referral (withdraw, resend a link) and keep the rest as they are */
export function updateReferral(id, patch) {
  const list = referrals();
  const i = list.findIndex((r) => r.id === id);
  if (i < 0) return null;
  list[i] = { ...list[i], ...patch };
  saveAccount({ referrals: list });
  return list[i];
}
export function checklist() {
  const acc = loadAccount();
  if (acc.checklist) return acc.checklist;
  const done = isApproved() && referrals().length > 0;
  return { payout: done, rules: done };
}

const PRESETS = {
  review: { status: "review", sent: "2026-12-16", checklist: { payout: false, rules: false }, referrals: [], welcomed: false, closedNow: [] },
  approved: { status: "approved", sent: "2026-12-11", checklist: { payout: false, rules: false }, referrals: [], welcomed: false, closedNow: [] },
  ready: { status: "approved", sent: "2026-12-11", checklist: { payout: true, rules: true }, referrals: [], welcomed: true, closedNow: [] },
  declined: { status: "declined", sent: "2026-12-11", reason: "Your CIPM membership number doesn’t match our records. Check it and send it again.", checklist: { payout: false, rules: false }, referrals: [], welcomed: false, closedNow: [] },
  active: { status: "approved", checklist: null, referrals: null, welcomed: true, closedNow: [] },
  referred: { status: "approved", checklist: null, referrals: [...REFERRALS, CHINEDU], welcomed: true, closedNow: [] },
  closed: { status: "approved", checklist: null, referrals: null, welcomed: true, closedNow: ["treasury"] },
  none: { status: "approved", checklist: null, referrals: [], welcomed: true, closedNow: [] },
  empty: { status: "approved", checklist: null, referrals: [], welcomed: true, closedNow: [], noMandates: true },
};

/* ?scout=<preset>: put a preview state in, then tidy the address */
export function applyPreview() {
  const params = new URLSearchParams(location.search);
  const preset = PRESETS[params.get("scout")];
  if (!preset) return;
  const patch = { ...preset, frame: params.get("scout") };
  if (patch.checklist === null) delete patch.checklist;
  if (patch.referrals === null) patch.referrals = undefined;
  if (!patch.noMandates) patch.noMandates = undefined;
  const acc = { ...loadAccount(), ...patch };
  Object.keys(acc).forEach((k) => acc[k] === undefined && delete acc[k]);
  if (preset.checklist === null) delete acc.checklist;
  try { sessionStorage.setItem(KEY, JSON.stringify(acc)); } catch {}
  params.delete("scout");
  const q = params.toString();
  history.replaceState(null, "", location.pathname + (q ? `?${q}` : "") + location.hash);
}
