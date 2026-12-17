/**
 * The BLACK app shell: sidebar (current page, phone Menu button, signed-in person),
 * parked controls, a toast and the dev "Preview state" picker.
 */
import { CLIENT } from "./data.js";
import { loadAccount } from "./account.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function initShell(current) {
  /* controls with nowhere to go yet do nothing (see the parked list) */
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());

  const side = document.querySelector(".bk-side");
  if (!side) return;
  side.querySelector(`[data-nav="${current}"]`)?.setAttribute("aria-current", "page");
  side.querySelector("[data-me-name]").textContent = CLIENT.name;
  side.querySelector("[data-me-initials]").textContent = CLIENT.initials;
  side.querySelector("[data-me-company]").textContent = CLIENT.company;
  /* the unread badge goes once Messages has been opened */
  if (loadAccount().msgRead) side.querySelector("[data-msg-count]")?.setAttribute("hidden", "");

  /* wider screens: the sidebar collapses to an icon rail; the choice is remembered */
  const fold = side.querySelector("[data-side-fold]");
  if (fold) {
    const KEY = "hilora:bk-side-collapsed";
    const links = side.querySelectorAll(".bk-side__nav a, .bk-side__me");
    const setFolded = (folded) => {
      side.classList.toggle("is-collapsed", folded);
      fold.setAttribute("aria-expanded", String(!folded));
      fold.querySelector("[data-fold-label]").textContent = folded ? "Expand menu" : "Collapse menu";
      fold.title = folded ? "Expand menu" : "Collapse menu";
      /* a hover hint for each icon while the labels are hidden */
      links.forEach((a) => {
        const label = a.querySelector("[data-me-name]")?.textContent.trim() || a.querySelector("span")?.textContent.trim();
        if (folded && label) a.title = label;
        else a.removeAttribute("title");
      });
    };
    let folded = false;
    try { folded = localStorage.getItem(KEY) === "1"; } catch {}
    setFolded(folded);
    requestAnimationFrame(() => side.classList.add("is-ready")); /* no width animation on page load */
    fold.addEventListener("click", () => {
      folded = !side.classList.contains("is-collapsed");
      setFolded(folded);
      try { localStorage.setItem(KEY, folded ? "1" : "0"); } catch {}
    });
  }

  /* phones: the sidebar folds into a Menu button */
  const menu = side.querySelector("[data-side-menu]");
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    side.classList.toggle("is-open", open);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true" && !document.querySelector("dialog[open]")) {
      menu.click();
      menu.focus();
    }
  });
}

let toastEl;
let toastTimer;
export function toast({ title, text = "" }) {
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "bk-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.append(toastEl);
  }
  toastEl.innerHTML = `<svg viewBox="0 0 20 20" width="22" height="22" aria-hidden="true"><circle cx="10" cy="10" r="8.3" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M6.5 10.2l2.3 2.3 4.7-4.7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg><span><strong>${esc(title)}</strong>${text ? `<span>${esc(text)}</span>` : ""}</span><button type="button" aria-label="Dismiss"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>`;
  toastEl.hidden = false;
  toastEl.querySelector("button").addEventListener("click", () => (toastEl.hidden = true));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), 6000);
}

/** Preview-only picker (dev, or ?preview): jump between states of a page. frames = [[key, label, href]] */
export function addPicker(frames, now) {
  if (!(import.meta.env?.DEV || new URLSearchParams(location.search).has("preview"))) return;
  const box = document.createElement("label");
  box.className = "bk-picker";
  box.innerHTML = `Preview state<select>${frames.map(([k, label]) => `<option value="${k}"${k === now ? " selected" : ""}>${esc(label)}</option>`).join("")}</select>`;
  box.querySelector("select").addEventListener("change", (e) => {
    const f = frames.find(([k]) => k === e.target.value);
    if (f) location.href = f[2];
  });
  document.body.append(box);
}
