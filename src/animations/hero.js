/**
 * HERO
 *
 * On load (one timeline, starts ~0.35s after the header):
 *   1. Headline words rise out of a mask, line by line.
 *   2. The "verified" highlight wipes open left → right, the word pops in,
 *      then a light sheen sweeps across it.
 *   3. Subtitle, search bar and the "Popular" chips fade up.
 *   4. The woman with the laptop rises into place.
 *   5. The search demo starts (see hero-search.js): typing → search → results reel.
 *
 * Scroll: the background pattern moves slower than the page and the text
 * block fades a little as the hero scrolls away.
 *
 * Targets: .hero, .hero__word, .hero__pill, .hero__subtitle, .search,
 *          .popular > *, .hero-stage__person, .hero__bg
 */
import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { initHeroSearch } from "./hero-search.js";
import { initHeroBackdrop } from "./hero-backdrop.js";
import { sheen, unclipMasks } from "./utils.js";

const CONFIG = {
  startDelay: 0.35,
  ease: "power4.out",
  headline: { duration: 1.1, stagger: 0.08 },
  demoStart: 1.5, // when the search demo begins, in the intro timeline
};

export function initHeroAnimations() {
  const hero = document.querySelector(".hero");
  if (!hero) return;

  const pill = hero.querySelector(".hero__pill");
  const pillText = hero.querySelector(".hero__pill-text");
  const person = hero.querySelector(".hero-stage__person");
  initHeroBackdrop(hero, { animate: true });
  const demo = initHeroSearch(hero.querySelector(".hero-stage"), { animate: true });

  const split = SplitText.create(hero.querySelectorAll(".hero__word"), { type: "words", mask: "words" });
  unclipMasks(split); // keep descenders ("g" in Lagos) from being clipped

  gsap.set(hero, { autoAlpha: 1 });
  gsap.set(".stats", { autoAlpha: 1 }); // stats handles its own entrance

  const tl = gsap.timeline({ delay: CONFIG.startDelay, defaults: { ease: CONFIG.ease } });

  // 1. Headline words
  tl.from(split.words, { yPercent: 130, duration: CONFIG.headline.duration, stagger: CONFIG.headline.stagger });

  // 2. "verified" highlight — wipe open, word pops, sheen
  tl.fromTo(
    pill,
    { clipPath: "inset(0 100% 0 0 round 12px)" },
    { clipPath: "inset(0 0% 0 0 round 12px)", duration: 0.9, ease: "expo.inOut" },
    0.15
  )
    .from(pillText, { yPercent: 100, autoAlpha: 0, duration: 0.7, ease: "back.out(1.8)" }, "-=0.35")
    .add(() => sheen(pill), "-=0.2");

  // 3. Subtitle, search, popular chips
  tl.from(".hero__subtitle", { y: 24, autoAlpha: 0, duration: 0.9 }, 0.45)
    .from(".hero .search", { y: 30, autoAlpha: 0, duration: 0.9 }, 0.55)
    .from(".popular > *", { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.06 }, 0.7);

  // 4. The woman rises into place
  tl.from(person, { y: 60, autoAlpha: 0, duration: 1.3, ease: "expo.out" }, 0.3);

  // 5. Start the search demo
  tl.add(() => demo.start(), CONFIG.demoStart);

  // --- Scroll parallax (scrubbed to the scrollbar)
  gsap
    .timeline({
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.6 },
      defaults: { ease: "none" },
    })
    .to(".hero__bg", { y: 120 }, 0)
    .to(".hero__content", { y: -40, autoAlpha: 0.25 }, 0);

  return tl;
}

/** Reduced motion: show the finished results state, no typing. */
export function initHeroStatic() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  initHeroBackdrop(hero, { animate: false });
  initHeroSearch(hero.querySelector(".hero-stage"), { animate: false });
}
