/**
 * The scout toast (S3-02's look): a navy bar at the bottom with a tick, a title,
 * one line of text and, optionally, a link. One element, reused.
 */
import { esc } from "./shell.js";

let el;
let timer;
export function scToast({ title, text = "", link }) {
  if (!el) {
    el = document.createElement("div");
    el.className = "sc-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.append(el);
  }
  el.innerHTML = `<svg class="sc-toast__icon" viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="8.3" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M6.5 10.2l2.3 2.3 4.7-4.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg><span class="sc-toast__copy"><strong>${esc(title)}</strong>${text ? `<span>${esc(text)}</span>` : ""}</span>${link ? `<a href="${link[1]}" class="sc-toast__link">${esc(link[0])}</a>` : ""}<button type="button" class="sc-toast__close" aria-label="Dismiss"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>`;
  el.hidden = false;
  el.querySelector(".sc-toast__close").addEventListener("click", () => (el.hidden = true));
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 6000);
}
