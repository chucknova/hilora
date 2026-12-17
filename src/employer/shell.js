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

  /* wider screens: the sidebar collapses to an icon rail; the choice is remembered */
  const fold = side.querySelector("[data-side-fold]");
  if (fold) {
    const KEY = "hilora:em-side-collapsed";
    const links = side.querySelectorAll(".pd-side__nav a, .pd-side__me");
    const setFolded = (folded) => {
      side.classList.toggle("is-collapsed", folded);
      fold.setAttribute("aria-expanded", String(!folded));
      fold.querySelector("[data-fold-label]").textContent = folded ? "Expand menu" : "Collapse menu";
      fold.title = folded ? "Expand menu" : "Collapse menu";
      /* a hover hint for each icon while the labels are hidden */
      links.forEach((a) => {
        const label = a.querySelector(".em-side__txt, [data-me-name]")?.textContent.trim();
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
