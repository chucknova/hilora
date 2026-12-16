/**
 * The employer app shell, shared by every signed-in employer page:
 * sidebar (current page, phone Menu button, the signed-in person),
 * parked controls, a toast, and the dev "Preview state" picker.
 */
import { loadAccount } from "./account.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function initShell(current) {
  /* controls with nowhere to go yet do nothing (see the parked list) */
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());

  const side = document.querySelector(".em-side");
  if (!side) return;
  side.querySelector(`[data-nav="${current}"]`)?.setAttribute("aria-current", "page");
  const acc = loadAccount();
  const full = acc.fullName || (acc.name === "Folake" ? "Folake Okafor" : acc.name);
  if (full) {
    side.querySelector("[data-me-name]").textContent = full;
    side.querySelector("[data-me-initials]").textContent = full.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  }
  if (acc.company) side.querySelector("[data-me-company]").textContent = acc.company;

  /* phones: the sidebar folds into a Menu button */
  const menu = side.querySelector("[data-side-menu]");
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    side.classList.toggle("is-open", open);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      menu.click();
      menu.focus();
    }
  });
}

let toastTimer;
export function toast(html) {
  const el = document.querySelector("[data-toast]");
  if (!el) return;
  el.innerHTML = html;
  el.hidden = false;
  el.classList.remove("is-in");
  void el.offsetWidth;
  el.classList.add("is-in");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 6000);
}

/* frames: [key, label, url]; picking one opens its url */
export function addPicker(frames, now) {
  const box = document.createElement("label");
  box.className = "bz-picker";
  box.innerHTML = `Preview state<select>${frames.map(([k, label]) => `<option value="${k}"${k === now ? " selected" : ""}>${esc(label)}</option>`).join("")}</select>`;
  box.querySelector("select").addEventListener("change", (e) => {
    const f = frames.find(([k]) => k === e.target.value);
    if (f) location.href = f[2];
  });
  document.body.append(box);
}
