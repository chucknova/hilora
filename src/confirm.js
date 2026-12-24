/**
 * "Are you sure?" before something that's hard to undo: marking a job as done,
 * accepting or declining a booking, paying a contractor, cancelling a plan.
 * Shared by the customer and contractor sides (styles in confirm.css).
 *
 *   if (await confirmFirst({ title, text, yes, no, danger })) { … }
 *
 * points: optional short lines. danger: the red button.
 * Esc, the backdrop and the first button all mean no, and focus goes back to
 * the button that opened it.
 */
import { gsap } from "gsap";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function confirmFirst({ title, text = "", points = [], yes, no = "Go back", danger = false }) {
  return new Promise((answer) => {
    const from = document.activeElement;
    const dlg = document.createElement("dialog");
    dlg.className = "cf";
    dlg.setAttribute("aria-labelledby", "cf-title");
    if (text) dlg.setAttribute("aria-describedby", "cf-text");
    dlg.innerHTML = `<h2 class="cf__title" id="cf-title">${esc(title)}</h2>
      ${text ? `<p class="cf__text" id="cf-text">${esc(text)}</p>` : ""}
      ${points.length ? `<ul class="cf__points" role="list">${points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      <div class="cf__acts"><button type="button" class="cf__btn" data-no>${esc(no)}</button><button type="button" class="cf__btn cf__btn--${danger ? "danger" : "go"}" data-yes>${esc(yes)}</button></div>`;
    document.body.append(dlg);
    let over = false;
    const end = (ok) => {
      if (over) return;
      over = true;
      const finish = () => {
        dlg.close();
        dlg.remove();
        from?.focus?.({ preventScroll: true });
        answer(ok);
      };
      if (reduce()) return finish();
      gsap.to(dlg, { opacity: 0, y: 8, duration: 0.18, ease: "power2.in", onComplete: finish });
    };
    dlg.querySelector("[data-no]").addEventListener("click", () => end(false));
    dlg.querySelector("[data-yes]").addEventListener("click", () => end(true));
    /* it can sit on top of another dialog, so Esc stops here */
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); e.stopPropagation(); end(false); });
    dlg.addEventListener("click", (e) => { e.stopPropagation(); if (e.target === dlg) end(false); });
    dlg.showModal();
    dlg.querySelector("[data-no]").focus();
    if (!reduce()) gsap.fromTo(dlg, { opacity: 0, y: 14, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "power3.out", clearProps: "all" });
  });
}
