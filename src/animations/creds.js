/**
 * CREDENTIALS BAND
 *
 * A slow, seamless marquee of the bodies Hilora checks credentials with.
 *   - The list is cloned once so the loop never shows a gap.
 *   - Speed is in px/s, so it reads the same at any width.
 *   - Hovering eases the loop to a stop (timeScale → 0) so names can be read;
 *     leaving eases it back up. It also pauses off-screen.
 *   - Entrance: the label and first items fade up when the band comes into view.
 *
 * Reduced motion: no loop; the strip scrolls sideways by hand instead
 * (see `initCredsStatic`).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motionToggle } from "./utils.js";

const CONFIG = {
  speed: 38, // px per second
  easeTime: 0.6, // seconds to slow down / speed up on hover
};

export function initCredsAnimations() {
  const band = document.querySelector(".creds");
  if (!band) return;
  gsap.set(band, { autoAlpha: 1 });

  const marquee = band.querySelector(".creds__marquee");
  const track = band.querySelector(".creds__track");

  // clone the list once (guarded: init can re-run)
  if (!track.dataset.looped) {
    track.dataset.looped = "true";
    [...track.children].forEach((li) => {
      const clone = li.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      track.appendChild(clone);
    });
  }

  const loopWidth = () => track.scrollWidth / 2;
  let loop = null;
  const build = () => {
    const progress = loop ? loop.progress() : 0;
    loop?.kill();
    const w = loopWidth();
    loop = gsap.fromTo(track, { x: 0 }, { x: -w, duration: w / CONFIG.speed, ease: "none", repeat: -1 });
    loop.progress(progress);
  };
  build();
  new ResizeObserver(() => build()).observe(track);

  // hover: ease to a stop, then back
  marquee.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    gsap.to(loop, { timeScale: 0, duration: CONFIG.easeTime, ease: "power2.out", overwrite: true });
  });
  marquee.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    gsap.to(loop, { timeScale: 1, duration: CONFIG.easeTime, ease: "power2.in", overwrite: true });
  });

  // Pause / Play, and stop while a keyboard user is inside the strip
  let stopped = false;
  let onScreen = true;
  const sync = () => (stopped || !onScreen ? loop.pause() : loop.play());
  if (!band.querySelector(".motion-btn")) {
    band.querySelector(".creds__inner").append(motionToggle({ name: "the moving list", className: "creds__pause", onToggle: (p) => { stopped = p; sync(); } }));
  }
  marquee.addEventListener("focusin", () => loop.pause());
  marquee.addEventListener("focusout", sync);

  // pause off-screen
  ScrollTrigger.create({
    trigger: band,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => { onScreen = self.isActive; sync(); },
  });

  // entrance
  gsap.from([band.querySelector(".creds__label"), marquee], {
    y: 14,
    autoAlpha: 0,
    duration: 0.8,
    stagger: 0.12,
    ease: "power3.out",
    scrollTrigger: { trigger: band, start: "top 92%", once: true },
  });
}

export function initCredsStatic() {
  document.querySelector(".creds__marquee")?.classList.add("is-static");
}
