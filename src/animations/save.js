/**
 * SAVE BUTTON (reusable)
 *
 * Toggles Save ⇄ Saved on every .save-btn. Saving drops the bookmark in,
 * fills it and gives a tiny burst; the label rolls to "Saved". Works with or
 * without motion. In production, call the real save endpoint in the click handler.
 */
import { gsap } from "gsap";

const CONFIG = {
  burst: { count: 6, distance: 16, color: "#0D0D5E" },
};

/**
 * Save ⇄ Saved toggle. Works with or without motion; `animate` adds the flourish.
 */
let animateSave = true;

export function initSaveButtons({ animate }) {
  animateSave = animate; // init can re-run when motion settings change; listeners are bound once
  document.querySelectorAll(".save-btn").forEach((btn) => {
    if (btn.dataset.saveBound) return;
    btn.dataset.saveBound = "true";
    const icon = btn.querySelector(".save-btn__icon");
    const label = btn.querySelector(".save-btn__label");

    btn.addEventListener("click", () => {
      const saved = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(saved));

      if (!animateSave) {
        label.textContent = saved ? "Saved" : "Save";
        return;
      }

      // label rolls out and the new word rolls in
      gsap
        .timeline()
        .to(label, { yPercent: -60, autoAlpha: 0, duration: 0.15, ease: "power2.in" })
        .call(() => (label.textContent = saved ? "Saved" : "Save"))
        .fromTo(label, { yPercent: 60 }, { yPercent: 0, autoAlpha: 1, duration: 0.25, ease: "power2.out" });

      if (saved) {
        gsap.fromTo(icon, { y: -6, scale: 0.7 }, { y: 0, scale: 1, duration: 0.5, ease: "back.out(3)" });
        burst(btn, icon);
      } else {
        gsap.fromTo(icon, { scale: 0.85 }, { scale: 1, duration: 0.3, ease: "power2.out" });
      }
    });
  });
}

// A few tiny dots popping out around the bookmark
function burst(btn, icon) {
  const { count, distance, color } = CONFIG.burst;
  const b = btn.getBoundingClientRect();
  const r = icon.getBoundingClientRect();
  const cx = r.left + r.width / 2 - b.left;
  const cy = r.top + r.height / 2 - b.top;
  btn.style.position = "relative";

  for (let i = 0; i < count; i++) {
    const dot = document.createElement("span");
    dot.setAttribute("aria-hidden", "true");
    Object.assign(dot.style, {
      position: "absolute",
      left: `${cx - 2}px`,
      top: `${cy - 2}px`,
      width: "4px",
      height: "4px",
      borderRadius: "50%",
      background: color,
      pointerEvents: "none",
    });
    btn.appendChild(dot);
    const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
    gsap
      .timeline({ onComplete: () => dot.remove() })
      .fromTo(
        dot,
        { x: 0, y: 0, scale: 1 },
        {
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          scale: 0,
          duration: 0.5,
          ease: "power2.out",
        }
      );
  }
}
