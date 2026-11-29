/**
 * HOW VERIFICATION WORKS — illustrated timeline
 *
 * Layout (CSS): intro pinned on the left (sticky), four numbered steps
 * (illustration, title, text) down a lilac rail on the right.
 *
 * Scroll-in (once): eyebrow, title lines, lead and button reveal.
 *
 * Focus: exactly one step is "in focus" at a time — the last one whose top has
 * crossed 55% of the viewport (step 1 until then). The others are greyed out
 * (.is-dim: faded + desaturated, CSS transition). When a step comes into focus
 * its illustration eases up into place (a small lift and straighten).
 *
 * The rail runs from the first dot to the last and fills as you scroll,
 * scrubbed to the scrollbar.
 *
 * Background: a lilac light pool, fine grain and a faint lilac dot grid
 * (dot-grid.js). Each time a new step comes into focus, a soft ripple runs
 * through the grid from that step's dot.
 *
 * Reduced motion / no JS: nothing is greyed out; everything shows in colour.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { unclipMasks } from "./utils.js";
import { createDotGrid } from "./dot-grid.js";

const CONFIG = {
  start: "top 75%",
  focusLine: "55%", // viewport line a step must cross to come into focus
};

export function initVerifyAnimations() {
  const section = document.querySelector(".verify");
  if (!section) return;
  gsap.set(section, { autoAlpha: 1 });

  const intro = section.querySelector(".verify__intro");
  const steps = [...section.querySelectorAll(".step")];
  const dots = steps.map((s) => s.querySelector(".step__dot"));
  const rail = section.querySelector(".verify__rail");
  const fill = section.querySelector(".verify__rail-fill");
  const track = section.querySelector(".verify__track");

  /* ---- intro reveal ---- */
  const split = SplitText.create(intro.querySelector(".section-head__title"), { type: "lines", mask: "lines" });
  unclipMasks(split);
  gsap
    .timeline({ scrollTrigger: { trigger: section, start: CONFIG.start, once: true }, defaults: { ease: "power3.out" } })
    .from(intro.querySelector(".section-head__eyebrow"), { y: 16, autoAlpha: 0, duration: 0.7 })
    .from(split.lines, { yPercent: 125, duration: 1, stagger: 0.1, ease: "power4.out" }, 0.1)
    .from(intro.querySelector(".section-head__lead"), { y: 20, autoAlpha: 0, duration: 0.8 }, 0.35)
    .from(intro.querySelector(".verify__cta"), { y: 16, autoAlpha: 0, duration: 0.7 }, 0.5);

  /* ---- rail: exactly from the first dot's centre to the last dot's ---- */
  const centreY = (dot) => dot.offsetTop + dot.offsetHeight / 2 + dot.closest(".step").offsetTop;
  const placeRail = () => {
    const top = centreY(dots[0]);
    gsap.set(rail, { top, bottom: "auto", height: centreY(dots[dots.length - 1]) - top });
  };
  placeRail();
  new ResizeObserver(() => {
    placeRail();
    ScrollTrigger.refresh();
  }).observe(track);

  gsap.fromTo(
    fill,
    { scaleY: 0 },
    {
      scaleY: 1,
      ease: "none",
      scrollTrigger: {
        trigger: rail,
        start: `top ${CONFIG.focusLine}`,
        end: `bottom ${CONFIG.focusLine}`,
        scrub: 0.4,
      },
    }
  );

  /* ---- background dot grid: lilac dots that ripple from the focused step's dot ---- */
  const grid = createDotGrid(section.querySelector(".verify__grid"), section, {
    color: [124, 98, 214],
    glowColor: [107, 79, 216],
    baseAlpha: [0.06, 0.18],
    focus: [0.55, 0.5],
    ripple: { speed: 650, band: 120, boost: 0.55 },
  });

  /* ---- focus: one step at a time, the rest greyed out ---- */
  let current = -1;
  function focus(i, { quiet = false } = {}) {
    if (i === current) return;
    current = i;
    if (!quiet) grid.rippleFrom(dots[i]);
    steps.forEach((s, k) => s.classList.toggle("is-dim", k !== i));
    // the illustration eases up into place
    gsap.fromTo(
      steps[i].querySelector(".step__art img"),
      { y: 14, rotate: -4 },
      { y: 0, rotate: 0, duration: 0.8, ease: "back.out(1.6)", overwrite: true }
    );
  }
  focus(0, { quiet: true });

  steps.forEach((step, i) => {
    ScrollTrigger.create({
      trigger: step,
      start: `top ${CONFIG.focusLine}`,
      onEnter: () => focus(i),
      onLeaveBack: () => focus(Math.max(0, i - 1)),
    });
  });
}
