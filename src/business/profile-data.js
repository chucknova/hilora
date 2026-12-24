/**
 * The contractor's profile (Figma J13-17 Edit your profile, shown in the J13-16
 * "How customers see you" card and the sidebar).
 *
 * Two of them, so the prototype can show both ends:
 *   "active"  Adekunle, already working: everything filled in, as in the frame
 *   "new"     whoever just applied: the details from the application, nothing
 *             uploaded, no prices. "Get your profile ready" ticks off from this
 * The dashboard says which one is on (setStage); ?new or ?active on Edit profile
 * does too. Edits live in sessionStorage "hilora:profile" and "hilora:profile-new".
 *
 *   photo, logo, cover   an image address, or "" when there isn't one
 *   work                 photos of past work, { src, alt }
 * Customers see the business name, phone, logo and cover only after a booking is
 * accepted.
 */
import { WORK, REWIRE } from "../market/photos.js";
import { store } from "./store.js";
import { whoApplied } from "./application.js";

const KEYS = { active: "hilora:profile", new: "hilora:profile-new" };
const STAGE = "hilora:stage";

export const DEFAULT_PROFILE = {
  name: "Adekunle Ojo",
  phone: "0803 412 7781",
  business: "Bright Spark Electrical",
  title: "Licensed electrician, Yaba",
  about: "We handle full rewires, fault finding and distribution board upgrades for homes and small offices. Two of us on every job, and we test every circuit before we leave.",
  photo: "/assets/business/f7/photo-contractor.webp",
  logo: "/assets/business/f7/logo-bright-spark.svg",
  cover: "/assets/market/cover-chinedu.webp",
  work: [REWIRE.final[0], REWIRE.final[1], ...WORK.electrician],
  services: [
    { name: "Call-out and fault finding", price: "10,000" },
    { name: "Full rewire, 2 to 3 bedroom flat", price: "From 150,000" },
    { name: "Distribution board upgrade", price: "From 45,000" },
  ],
};

const session = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};

/** "new" while an application is being checked, just approved or sent back. */
export function stage() {
  return session.get(STAGE) || (["review", "live", "declined"].includes(store.getJSON("hilora:biz")?.status) ? "new" : "active");
}
export const setStage = (s) => session.set(STAGE, s);

export function loadProfile(which = stage()) {
  const saved = session.get(KEYS[which]) || {};
  if (which === "active") return { ...DEFAULT_PROFILE, ...saved, care: false };
  const who = whoApplied();
  const start = {
    name: who.name, phone: who.phone, business: who.care ? "" : who.business, title: who.title, about: "",
    photo: who.photo || "", logo: "", cover: "", work: [], services: who.services.map((name) => ({ name, price: "" })),
  };
  /* a different application since: start again from that one */
  return { ...start, ...(saved.from === who.name + who.trade ? saved : {}), care: who.care, line: who.line, from: who.name + who.trade };
}

/** False when the browser has no room left for the pictures. */
export function saveProfile(profile, which = stage()) {
  return session.set(KEYS[which], profile);
}
export function resetProfile(which) {
  try { sessionStorage.removeItem(KEYS[which]); } catch { /* nothing saved */ }
}

/** "Adekunle O." and "AO" from a full name. */
export function shortName(full) {
  const [first = "", ...rest] = full.trim().split(/\s+/);
  const last = rest[rest.length - 1] || "";
  return last ? `${first} ${last[0].toUpperCase()}.` : first;
}
export function initials(words) {
  const w = words.trim().split(/\s+/).filter(Boolean);
  return ((w[0]?.[0] || "") + (w.length > 1 ? w[1][0] : "")).toUpperCase();
}
export const nameInitials = (full) => initials(shortName(full).replace(".", ""));
