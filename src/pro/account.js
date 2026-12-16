/**
 * The professional's account in this browser (sessionStorage "hilora:pro").
 * Sample person: Amaka Obi, an accountant (the same Amaka employers find in E1).
 *   title, sector, bodies, graduate  the job title picked on P0-02
 *   email, phone                     from P1-01 ("0803 555 0117" style)
 *   phoneOk                          the phone code was confirmed (P1-02)
 *   tries, lockedUntil               wrong codes and the 30-minute pause (P1-02a/b)
 *   stepsDone                        profile steps finished, out of 8 (F2)
 *   skills, prefs                    F2 steps 6 and 7 (also edited in F8)
 *   taken                            emails that already have an account here
 */
const KEY = "hilora:pro";

export const SAMPLE = { email: "amaka.obi@gmail.com", phone: "0803 555 0117", stepsDone: 2 };

/* the eight "Build your profile" steps (F2), in order */
export const PROFILE_STEPS = ["About you", "Work history", "Profession and credentials", "References", "Professional summary", "Skills", "Preferences", "Review and submit"];

export function loadPro() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function savePro(patch) {
  const next = { ...loadPro(), ...patch };
  try { sessionStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  return next;
}

/* "amaka.obi@gmail.com" -> "Amaka" (null when it doesn't look like a name) */
export function firstName(email) {
  const part = (email || "").split("@")[0].split(/[._-]/)[0];
  return /^[a-z]{2,}$/i.test(part) ? part[0].toUpperCase() + part.slice(1).toLowerCase() : null;
}

/* "08035550117", "+234 803 555 0117", "803 555 0117" -> "0803 555 0117"; null if it isn't 11 digits */
export function normalPhone(text) {
  let d = (text || "").replace(/\D/g, "");
  if (d.startsWith("234")) d = d.slice(3);
  if (d.length === 10 && d[0] !== "0") d = `0${d}`;
  if (d.length !== 11 || d[0] !== "0") return null;
  return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
}
