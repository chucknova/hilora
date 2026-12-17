/**
 * The BLACK client's state, sessionStorage "hilora:black".
 *
 * Keys:
 *   draft   the brief form as typed (Save draft): { fields, edited: "YYYY-MM-DD", jdName }
 *   sent    briefs sent from the form, newest first (see briefs.js makeBrief)
 *   none    true in the J15-05a preview: no briefs at all
 *   frame   the last preview preset picked (for the Preview state picker)
 *   late    true once the CFO deadline was missed: ₦2,900,000 credit, "Overdue" brief, late banner on the shortlist
 *   hire[briefId]    { cid, name, who, start: "YYYY-MM-DD" } a candidate marked as hired (closes the search)
 *   rating[briefId]  { stars?, text?, skipped? } the "How did we do?" answer
 *   refund  { bank, at } the credit was sent back to a bank account (12e)
 *
 * A fresh session is Kemi Adeyinka at Okafor Logistics with the four sample briefs in data.js.
 * Preview flag ?black=default|empty|draft puts that state in first, then drops the flag.
 */
const KEY = "hilora:black";

export function loadAccount() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export function saveAccount(patch) {
  const next = { ...loadAccount(), ...patch };
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}
export function clearAccount() {
  try { sessionStorage.removeItem(KEY); } catch {}
}

const PRESETS = {
  default: {},
  empty: { none: true },
  /* the clock has run past Wed 9 Dec: the CFO shortlist was late and ₦2,900,000 is credited (J15-09, 12a to 12e) */
  late: { late: true },
  invoices: { late: true, quote: { "BLK-2611-011": { accepted: true } } },
  invpaid: { late: true, quote: { "BLK-2611-011": { accepted: true } }, pay: { "BLK-2611-011": { state: "paid", via: "card", at: "2026-12-03T10:00:00" } } },
  refund: { late: true, quote: { "BLK-2611-011": { accepted: true } }, refund: { bank: "GTBank", at: "2026-12-11" } },
  draft: { draft: { edited: "2026-11-30", fields: { title: "Head of Treasury" } } },
};

export function applyPreview() {
  const p = new URLSearchParams(location.search);
  const k = p.get("black");
  if (!k || !(k in PRESETS)) return;
  clearAccount();
  saveAccount({ ...PRESETS[k], frame: k });
  p.delete("black");
  const q = p.toString();
  history.replaceState(null, "", location.pathname + (q ? `?${q}` : "") + location.hash);
}
