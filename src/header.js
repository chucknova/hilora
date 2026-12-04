/**
 * Header behaviour (not animation-library dependent):
 *  - adds a shadow once the page is scrolled
 *  - mobile menu toggle
 *  - "More" menu and the account menu ([data-pop]): a disclosure button that
 *    shows a list of links. Opens on
 *    click / Enter / Space (or ArrowDown, which also focuses the first link);
 *    closes on Esc (focus returns to the button), a click outside, or when
 *    focus leaves it. Fades in with CSS; reduced motion shows it instantly.
 */
export function initHeader() {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".menu-toggle");
  const menu = document.getElementById("mobile-menu");
  if (!header) return;

  const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      // Animation for the open/close lives in animations/header.js
      menu.dispatchEvent(new CustomEvent(open ? "menu:open" : "menu:close"));
    });
  }

  // "More" and the signed-in account chip both open a panel of links
  header.querySelectorAll("[data-pop]").forEach(initPopMenu);
}

function initPopMenu(btn) {
  const panel = document.getElementById(btn.getAttribute("aria-controls"));
  if (!panel) return;
  const wrap = btn.parentElement;
  let closeTimer = 0;

  const isOpen = () => btn.getAttribute("aria-expanded") === "true";
  function open({ focusFirst = false } = {}) {
    clearTimeout(closeTimer);
    btn.setAttribute("aria-expanded", "true");
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add("is-open"));
    if (focusFirst) panel.querySelector("a")?.focus();
  }
  function close({ returnFocus = false } = {}) {
    if (!isOpen()) return;
    btn.setAttribute("aria-expanded", "false");
    panel.classList.remove("is-open");
    closeTimer = setTimeout(() => (panel.hidden = true), 200);
    if (returnFocus) btn.focus();
  }

  btn.addEventListener("click", () => (isOpen() ? close() : open()));
  btn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      open({ focusFirst: true });
    }
  });
  wrap.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) close({ returnFocus: true });
    if (!isOpen() || !["ArrowDown", "ArrowUp"].includes(e.key) || e.target === btn) return;
    const links = [...panel.querySelectorAll("a")];
    const i = links.indexOf(document.activeElement);
    e.preventDefault();
    links[(i + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length].focus();
  });
  wrap.addEventListener("focusout", (e) => !wrap.contains(e.relatedTarget) && close());
  document.addEventListener("click", (e) => !wrap.contains(e.target) && close());
}
