/**
 * Dialog opening and closing: dialogs rise in, and the X, secondary buttons
 * and Esc fade them down instead of cutting them off. Side drawers slide.
 */
import { gsap } from "gsap";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fade a dialog out, then close it. `done` runs once it is closed. */
export function fadeClose(dialog, done) {
  const finish = () => {
    dialog.close();
    gsap.set(dialog, { clearProps: "all" });
    done?.();
  };
  if (reduce() || !dialog.open) return finish();
  gsap.to(dialog, { opacity: 0, y: 8, scale: 0.98, duration: 0.22, ease: "power2.in", onComplete: finish });
}

/** Rise a modal dialog in. */
export function riseOpen(dialog) {
  dialog.showModal();
  if (!reduce()) gsap.fromTo(dialog, { opacity: 0, y: 16, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "power3.out", clearProps: "transform,opacity" });
}

/** Wire Esc and any form[method=dialog] to fade the dialog out. Safe to call more than once. */
export function softClose(dialog) {
  if (dialog.dataset.soft) return;
  dialog.dataset.soft = "1";
  const close = () => fadeClose(dialog);
  dialog.querySelectorAll('form[method="dialog"]').forEach((f) => f.addEventListener("submit", (e) => { e.preventDefault(); close(); }));
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
}

/** Slide a side drawer in from the right, and back out. */
export function slideOpen(drawer) {
  drawer.showModal();
  if (!reduce()) gsap.fromTo(drawer, { x: "100%" }, { x: 0, duration: 0.4, ease: "power3.out", clearProps: "transform" });
}
export function slideClose(drawer, done) {
  const finish = () => {
    drawer.close();
    gsap.set(drawer, { clearProps: "all" });
    done?.();
  };
  if (reduce() || !drawer.open) return finish();
  gsap.to(drawer, { x: "100%", duration: 0.26, ease: "power2.in", onComplete: finish });
}
