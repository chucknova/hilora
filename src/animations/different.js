/**
 * WHAT MAKES US DIFFERENT — six numbered feature cards
 *
 * Layout (CSS): heading on the left, lead + link on the right; below, a 3×2
 * grid of outlined cards. Each card: a neutral illustration panel (still dot
 * grid that fades out at the edges), then the title and one line of copy.
 *
 * Scroll-in (once): eyebrow, title lines, lead and link reveal. Then the cards
 * rise in in reading order (0.08s apart); in each, the illustration settles and
 * the text follows.
 *
 * Hover (mouse only): the card outline darkens and the lilac corner brackets
 * (as on the Featured frame) snap in around the card — both pure CSS. The
 * illustration makes one short, restrained gesture that fits the feature
 * (data-gesture):
 *   slide  Scout bounties     the note slides out of the hand
 *   press  Escrow             the lock clicks shut
 *   toss   Graduate pipeline  the cap lifts and settles
 *   tilt   Stealth mode       she adjusts the mask
 *   lift   Trust dossier      the folder is held up
 *   pass   Replacement        the ID card passes across
 * A hover always plays to the end, so quick passes over the grid don't jitter.
 *
 * The illustrations are flat PNG exports, so each moves as a whole. With layered
 * SVGs, the gestures can move single parts — swap the <img> for the inline SVG
 * and target its groups in GESTURES.
 *
 * Reduced motion / no JS: everything shows, no movement.
 */
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { unclipMasks } from "./utils.js";

const CONFIG = {
  start: "top 72%",
  cardStagger: 0.08, // seconds between cards, in reading order
};

// Short and damped: one move out, one precise return. No bounce or wobble.
const out = { duration: 0.32, ease: "power2.out" };
const back = { duration: 0.55, ease: "power3.inOut" };
const GESTURES = {
  slide: (art) => gsap.timeline().to(art, { x: 7, rotate: -2, ...out }).to(art, { x: 0, rotate: 0, ...back }),
  press: (art) =>
    gsap.timeline()
      .to(art, { scale: 0.95, duration: 0.14, ease: "power2.in" })
      .to(art, { scale: 1, duration: 0.45, ease: "back.out(1.6)" }),
  toss: (art) => gsap.timeline().to(art, { y: -9, rotate: -4, ...out }).to(art, { y: 0, rotate: 0, ...back }),
  tilt: (art) =>
    gsap.timeline({ defaults: { transformOrigin: "50% 100%" } })
      .to(art, { rotate: -3, ...out })
      .to(art, { rotate: 0, ...back }),
  lift: (art) => gsap.timeline().to(art, { y: -6, ...out }).to(art, { y: 0, ...back }),
  pass: (art) => gsap.timeline().to(art, { x: 6, rotate: 1.5, ...out }).to(art, { x: 0, rotate: 0, ...back }),
};

export function initDifferent({ hover = false } = {}) {
  const section = document.querySelector(".different");
  if (!section) return;
  gsap.set(section, { autoAlpha: 1 });

  const cards = [...section.querySelectorAll(".diff")];
  const intro = section.querySelector(".different__intro");
  const aside = section.querySelector(".different__aside");

  /* ---- scroll-in ---- */
  const split = SplitText.create(intro.querySelector(".section-head__title"), { type: "lines", mask: "lines" });
  unclipMasks(split);

  const tl = gsap.timeline({
    scrollTrigger: { trigger: section, start: CONFIG.start, once: true },
    defaults: { ease: "power3.out" },
  });
  tl.from(intro.querySelector(".section-head__eyebrow"), { y: 16, autoAlpha: 0, duration: 0.7 })
    .from(split.lines, { yPercent: 125, duration: 1, stagger: 0.1, ease: "power4.out" }, 0.1)
    .from(aside.children, { y: 18, autoAlpha: 0, duration: 0.8, stagger: 0.1 }, 0.35);

  cards.forEach((card, i) => {
    const at = 0.5 + i * CONFIG.cardStagger;
    tl.from(card, { y: 28, autoAlpha: 0, duration: 0.9, clearProps: "transform" }, at)
      .from(card.querySelector(".diff__art"), { y: 14, autoAlpha: 0, duration: 0.8, clearProps: "transform" }, at + 0.15)
      .from(card.querySelectorAll(".diff__title, .diff__desc"), { y: 12, autoAlpha: 0, duration: 0.7, stagger: 0.06 }, at + 0.25);
  });

  /* ---- hover: the illustration's gesture (mouse only) ---- */
  if (!hover) return;
  cards.forEach((card) => {
    const make = GESTURES[card.dataset.gesture];
    const art = card.querySelector(".diff__art");
    let playing = null;
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || playing?.isActive() || tl.progress() < 1) return;
      if (make && art) playing = make(art);
    });
  });
}
