/**
 * The employer's account in this browser (sessionStorage "hilora:employer").
 * Sample data is Okafor Logistics, signed up by Folake; the E9 emails and later
 * flows use the same names.
 *
 * Keys added by later flows:
 *   released  ids of people whose contact details the employer can see (E2-01a;
 *             set by the unlock flow, E4-06, once built)
 *   verification  the company check (E3, company.js; "company" is already the
 *             company's name, so it lives here):
 *             { state: "none" | "draft" | "review" | "verified" | "declined",
 *               type: "ng" | "intl",       registered in Nigeria (CAC) or abroad
 *               fields: { cac, country, industry, size, address, agent,
 *                         agentEmail, contact, phone, certificate (file name) },
 *               reason,                    why it was declined (E3-05)
 *               dismissed }                the verified banner was closed (E3-04)
 *             Missing means "none". Submitting the form sets "review"; "verified"
 *             and "declined" are set by Hilora's check (the preview picker here).
 *             Message, Shortlist and invite need "verified": use
 *             isVerified() / gate() from company.js.
 */
const KEY = "hilora:employer";

export const SAMPLE = { company: "Okafor Logistics", email: "folake@okaforlogistics.ng", name: "Folake" };

export function loadAccount() {
  try { return { ...SAMPLE, ...(JSON.parse(sessionStorage.getItem(KEY)) || {}) }; } catch { return { ...SAMPLE }; }
}

export function saveAccount(patch) {
  const next = { ...loadAccount(), ...patch };
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}
