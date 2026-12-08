/**
 * Quotes sent and requests declined on the Requests page, kept for the
 * session so the list, the sidebar count and the dashboard agree after a
 * reload ("hilora:requests" in sessionStorage).
 */
import { NEW } from "./requests-data.js";

const KEY = "hilora:requests";

export function loadHandled() {
  try {
    const h = JSON.parse(sessionStorage.getItem(KEY));
    if (h && Array.isArray(h.sent) && Array.isArray(h.declined)) return h;
  } catch {}
  return { sent: [], declined: [] };
}

export function saveHandled(h) {
  sessionStorage.setItem(KEY, JSON.stringify(h));
}

/** The New requests still waiting for a reply. */
export function openRequests() {
  const h = loadHandled();
  const gone = new Set([...h.declined, ...h.sent.map((q) => q.id)]);
  return NEW.filter((r) => !gone.has(r.id));
}
