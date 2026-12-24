/**
 * What the contractor did on the Requests page, kept for the session
 * ("hilora:requests") so the list, the sidebar and the dashboard agree:
 *   sent       quotes sent to new requests       declined  ids, newest first
 *   messages   { id: [{ text, photos, time, ts }] }   read, reported   ids
 */
import { NEW } from "./requests-data.js";
import { loadBookings } from "./bookings-data.js";

const KEY = "hilora:requests";

export function loadHandled() {
  let h = null;
  try {
    h = JSON.parse(sessionStorage.getItem(KEY));
  } catch {}
  return { sent: [], declined: [], messages: {}, read: [], reported: [], ...h };
}

export function saveHandled(h) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(h));
  } catch {
    /* storage is full (photos): keep the words, drop the pictures */
    const messages = Object.fromEntries(Object.entries(h.messages).map(([k, l]) => [k, l.filter((m) => m.text).map((m) => ({ ...m, photos: [] }))]));
    try { sessionStorage.setItem(KEY, JSON.stringify({ ...h, messages })); } catch {}
  }
}

/** The New requests still waiting for a reply. */
export function openRequests() {
  const h = loadHandled();
  const gone = new Set([...h.declined, ...h.sent.map((s) => s.id)]);
  return NEW.filter((r) => !gone.has(r.id));
}

/** The number beside Requests: new requests, plus bookings to accept. */
export const waitingCount = () => openRequests().length + loadBookings().filter((b) => b.state === "needs").length;
