/**
 * The employer's account in this browser (sessionStorage "hilora:employer").
 * Sample data is Okafor Logistics, signed up by Folake; the E9 emails and later
 * flows use the same names.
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
