/**
 * BROWSE BY FIELD — expanding photo panels
 *
 * Twelve tall photo panels in a row. One field is open (wide: name, count of
 * verified sample profiles, Browse); the rest are narrow strips with the name
 * running up a navy tab. The width change is CSS (flex-grow transition, see
 * fields.css); this file decides which panel is open.
 *
 * Opening a panel:
 *   - mouse: hover a strip (after a short 90ms intent delay, so sweeping the
 *     pointer across the row doesn't flick every panel open). The last one
 *     hovered stays open.
 *   - click / tap / keyboard: the panel is a button; it opens the field and
 *     never navigates. Only the Browse link inside the open panel does.
 * As a panel opens, its photo settles from a slight zoom (CSS), the name and
 * Browse rise in.
 *
 * Phones / tablets (≤900px): the same panels stacked vertically as rows.
 *
 * Scroll-in (once): eyebrow, title lines, lead and link reveal; the panels rise
 * in from the left, one after another.
 *
 * Reduced motion: panels still open and close (instantly); no scroll-in or count.
 */
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { unclipMasks } from "./utils.js";

const CONFIG = {
  start: "top 75%",
  closedMax: 76, // px: closed strips are as wide as this allows…
  closedMin: 48, // …but never narrower than this
  openMin: 380, // px the open panel keeps at the very least
  hoverIntent: 0.09, // s
  stagger: 0.05,
};

export function initFieldsAnimations({ animate = true } = {}) {
  const section = document.querySelector(".fields");
  if (!section) return;
  gsap.set(section, { autoAlpha: 1 });

  const row = section.querySelector(".fields__row");
  const panels = [...row.querySelectorAll(".field")];
  const rowLayout = window.matchMedia("(min-width: 901px)");

  /* ---- keep closed strips ~56px wide whatever the row width ---- */
  const sizeRow = () => {
    if (!rowLayout.matches) return;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    const avail = row.clientWidth - gap * (panels.length - 1);
    const others = panels.length - 1;
    const closed = Math.min(CONFIG.closedMax, Math.max(CONFIG.closedMin, (avail - CONFIG.openMin) / others));
    row.style.setProperty("--open-grow", Math.max(3, avail / closed - (panels.length - 1)).toFixed(2));
  };
  sizeRow();
  if (!row.dataset.sized) {
    row.dataset.sized = "true";
    new ResizeObserver(sizeRow).observe(row);
  }

  /* ---- which panel is open ---- */
  let current = Math.max(0, panels.findIndex((p) => p.classList.contains("is-open")));
  function open(i) {
    if (i === current) return;
    current = i;
    panels.forEach((p, k) => p.classList.toggle("is-open", k === i));
    sync();
  }

  // only the open panel's Browse link is reachable; closed panels' details are inert
  const sync = () =>
    panels.forEach((p, k) => {
      const on = k === current;
      p.querySelector(".field__toggle").setAttribute("aria-expanded", String(on));
      p.querySelector(".field__info").inert = !on;
    });
  sync();

  if (!row.dataset.bound) {
    row.dataset.bound = "true";
    panels.forEach((panel, i) => {
      const toggle = panel.querySelector(".field__toggle");
      let intent = null;
      panel.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        intent = gsap.delayedCall(CONFIG.hoverIntent, () => open(i));
      });
      panel.addEventListener("pointerleave", () => intent?.kill());
      // click / tap / Enter / Space: open the field. It never navigates —
      // only the Browse link inside the open panel does.
      toggle.addEventListener("click", () => open(i));
      toggle.addEventListener("focus", () => toggle.matches(":focus-visible") && open(i));
    });
  }

  if (!animate) return;

  /* ---- scroll-in ---- */
  const split = SplitText.create(section.querySelector(".fields__title"), { type: "lines", mask: "lines" });
  unclipMasks(split);

  gsap
    .timeline({
      scrollTrigger: { trigger: section, start: CONFIG.start, once: true },
      defaults: { ease: "power3.out" },
    })
    .from(section.querySelector(".section-head__eyebrow"), { y: 16, autoAlpha: 0, duration: 0.7 })
    .from(split.lines, { yPercent: 125, duration: 1, stagger: 0.1, ease: "power4.out" }, 0.1)
    .from(section.querySelector(".fields__aside").children, { y: 18, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, 0.35)
    .from(panels, { y: 70, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: CONFIG.stagger, clearProps: "transform" }, 0.3)
    .fromTo(
      panels[current].querySelector(".field__info"),
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.7, clearProps: "all" },
      0.9
    );
}
