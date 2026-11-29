/**
 * HOW VERIFICATION WORKS — sticky timeline
 *
 * Layout (CSS): the intro is pinned on the left (position: sticky); a rail
 * with numbered dots runs beside four lilac step cards on the right.
 *
 * Scroll-in (once): eyebrow, title lines, lead and button reveal.
 *
 * While scrolling:
 *   - The rail fills top → bottom, scrubbed to the scrollbar.
 *   - The step whose card crosses the middle of the screen becomes active:
 *     its dot fills navy and its card gets a soft lift.
 *   - The first time a card becomes active, its mini UI fades up piece by
 *     piece (ticks pop in, "38" counts up). It plays once; no loops.
 *
 * Reduced motion / no JS: everything shows in its finished state, dots stay
 * neutral and the rail is fully drawn.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { countUp, unclipMasks } from "./utils.js";

const CONFIG = {
  start: "top 75%",
  activeLine: "center", // where in the viewport a card counts as "current"
};

export function initVerifyAnimations() {
  const section = document.querySelector(".verify");
  if (!section) return;
  gsap.set(section, { autoAlpha: 1 });

  const intro = section.querySelector(".verify__intro");
  const steps = [...section.querySelectorAll(".step")];
  const fill = section.querySelector(".verify__rail-fill");
  const track = section.querySelector(".verify__track");

  // ---- intro reveal
  const split = SplitText.create(intro.querySelector(".section-head__title"), { type: "lines", mask: "lines" });
  unclipMasks(split);
  gsap
    .timeline({ scrollTrigger: { trigger: section, start: CONFIG.start, once: true }, defaults: { ease: "power3.out" } })
    .from(intro.querySelector(".section-head__eyebrow"), { y: 16, autoAlpha: 0, duration: 0.7 })
    .from(split.lines, { yPercent: 125, duration: 1, stagger: 0.1, ease: "power4.out" }, 0.1)
    .from(intro.querySelector(".section-head__lead"), { y: 20, autoAlpha: 0, duration: 0.8 }, 0.35)
    .from(intro.querySelector(".verify__cta"), { y: 16, autoAlpha: 0, duration: 0.7 }, 0.5);

  // ---- rail fill, scrubbed from the first card to the last
  gsap.fromTo(
    fill,
    { scaleY: 0 },
    {
      scaleY: 1,
      ease: "none",
      scrollTrigger: {
        trigger: track,
        start: `top ${CONFIG.activeLine}`,
        end: `bottom ${CONFIG.activeLine}`,
        scrub: 0.4,
      },
    }
  );

  // ---- each card: pieces hidden, revealed once when it first becomes active
  steps.forEach((step) => {
    const card = step.querySelector(".step__card");
    const pieces = step.querySelectorAll(".ui-card");
    const pops = step.querySelectorAll(".ui-check img, .pill");
    const number = step.querySelector("[data-count]");
    if (number) number.textContent = "0";

    // cards ease in as they enter the viewport
    gsap.from(card, {
      y: 50,
      autoAlpha: 0,
      duration: 0.9,
      ease: "expo.out",
      clearProps: "transform", // hand transform back to CSS
      scrollTrigger: { trigger: step, start: "top 88%", once: true },
    });

    gsap.set(pieces, { autoAlpha: 0, y: 10 });
    gsap.set(pops, { scale: 0.6, autoAlpha: 0 });
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.to(pieces, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.1 })
        .to(pops, { scale: 1, autoAlpha: 1, duration: 0.35, stagger: 0.06, ease: "back.out(2)" }, 0.2);
      if (number) tl.add(countUp(number, Number(number.dataset.count), { duration: 1.2 }), 0.2);
    };

    ScrollTrigger.create({
      trigger: step,
      start: `top ${CONFIG.activeLine}`,
      end: `bottom ${CONFIG.activeLine}`,
      onToggle: (self) => {
        step.classList.toggle("is-active", self.isActive);
        if (self.isActive) reveal();
      },
      // reveal cards already past the line (e.g. reloading mid-page)
      onRefresh: (self) => {
        if (self.progress > 0) reveal();
      },
    });
  });
}
