/**
 * Prototype storage: the application draft and the contractor's status live in
 * this browser's localStorage. Every access is guarded, so private windows or
 * blocked storage just mean nothing is remembered.
 */
export const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  remove(k) { try { localStorage.removeItem(k); } catch {} },
  getJSON(k) { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } },
  setJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
