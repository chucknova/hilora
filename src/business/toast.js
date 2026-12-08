/**
 * The J13-07b toast (navy, bottom right), shared by the Bookings pages.
 * toast({ title, text, undo, above }) — `undo` adds an Undo button;
 * `above` is an element the toast must not cover (it sits just above it).
 */
import { gsap } from "gsap";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initToast() {
  const el = document.querySelector(".bz-toast");
  if (!el) return () => {};
  const undoBtn = el.querySelector("[data-toast-undo]");
  let timer;
  let undoFn = null;
  let anchor = null;

  function place() {
    const top = anchor && anchor.offsetParent ? anchor.getBoundingClientRect().top : 0;
    const room = window.innerHeight - top;
    el.style.bottom = top && room > 0 && room < window.innerHeight / 2 ? `${room + 12}px` : "";
  }
  function hide() {
    clearTimeout(timer);
    if (reduce()) return (el.hidden = true);
    gsap.to(el, { autoAlpha: 0, y: 8, duration: 0.25, ease: "power2.in", onComplete: () => { el.hidden = true; gsap.set(el, { clearProps: "opacity,visibility,transform" }); } });
  }
  el.querySelector(".bz-toast__close").addEventListener("click", hide);
  undoBtn?.addEventListener("click", () => {
    undoFn?.();
    undoFn = null;
    hide();
  });
  el.addEventListener("mouseenter", () => clearTimeout(timer));
  el.addEventListener("mouseleave", () => (timer = setTimeout(hide, 3000)));
  window.addEventListener("resize", () => el.hidden || place());

  return function toast({ title, text, undo, above }) {
    el.querySelector("[data-toast-title]").textContent = title;
    el.querySelector("[data-toast-text]").textContent = text;
    undoFn = undo || null;
    if (undoBtn) undoBtn.hidden = !undo;
    anchor = above || null;
    clearTimeout(timer);
    gsap.killTweensOf(el);
    el.hidden = false;
    place();
    if (!reduce()) gsap.fromTo(el, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out" });
    timer = setTimeout(hide, undo ? 8000 : 6000);
  };
}
