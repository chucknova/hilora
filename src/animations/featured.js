/**
 * FEATURED PROFILES — photo-card carousel with a detail panel
 *
 * The lilac corner brackets stay fixed in the middle like a viewfinder. Every
 * few seconds the row slides one card left. The card landing in the frame
 * grows into the featured card (bigger photo, warm fade) and its white detail
 * panel opens with the full profile details: location · experience, a privacy
 * note, credential chips, View profile and Save. The card leaving folds its
 * panel away and shrinks back.
 *
 *   - Loops forever (cards are cloned once so they can wrap off-screen).
 *   - Click any visible card to bring it into the frame.
 *   - Pauses while the pointer is over the row, and while it's off-screen.
 *   - Scroll-in (once): heading reveals, then the cards deal out from the
 *     centre card, then autoplay starts.
 *
 * The morph is one CSS variable per card, --f (0 = side card, 1 = featured);
 * see featured.css. Reduced motion / no JS: a static row with the middle card
 * featured and its details open.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { unclipMasks, motionToggle } from "./utils.js";

const CONFIG = {
  start: "top 72%",
  interval: 4.2, // seconds each card stays in the frame (time to read the details)
  duration: 1.15, // slide time
  ease: "expo.inOut",
  firstOffset: 313.5, // centre → first card each side (design px, before zoom)
  step: 257, // distance between the other cards
  visibleRange: 2, // cards visible each side of the frame
};

export function initFeatured() {
  const section = document.querySelector(".featured");
  if (!section) return;
  gsap.set(section, { autoAlpha: 1 });

  const row = section.querySelector(".fp-row");
  const frame = row.querySelector(".fp-frame");

  /* ---------- carousel setup (guarded: init can re-run) ---------- */
  if (!row.dataset.looped) {
    row.dataset.looped = "true";
    [...row.querySelectorAll(".fp")].forEach((card) => {
      const clone = card.cloneNode(true);
      clone.classList.remove("is-featured");
      row.appendChild(clone);
    });
  }
  const cards = [...row.querySelectorAll(".fp")];
  const total = cards.length;
  let offset = Math.max(0, cards.findIndex((c) => c.classList.contains("is-featured")));
  let busy = false;
  let started = false;
  let hovered = false;
  let onScreen = false;
  let paused = false; // Pause button, or keyboard focus inside the row
  let focused = false;
  let timer = null;

  row.classList.add("is-carousel");

  const slotOf = (i) => {
    let s = (((i - offset) % total) + total) % total;
    if (s > total / 2) s -= total;
    return s;
  };
  const stateFor = (slot) => {
    const d = Math.abs(slot);
    return {
      x: d === 0 ? 0 : Math.sign(slot) * (CONFIG.firstOffset + (d - 1) * CONFIG.step),
      "--f": d === 0 ? 1 : 0,
      autoAlpha: d <= CONFIG.visibleRange ? 1 : 0,
      zIndex: 10 - d,
    };
  };
  // only the featured card is read out and reachable by keyboard; the others
  // (and the loop's clones) are hidden from screen readers
  const markFeatured = () =>
    cards.forEach((c, i) => {
      const on = slotOf(i) === 0;
      c.classList.toggle("is-featured", on);
      c.querySelector(".fp__details").inert = !on;
      if (on) c.removeAttribute("aria-hidden");
      else c.setAttribute("aria-hidden", "true");
    });

  cards.forEach((card, i) => gsap.set(card, stateFor(slotOf(i))));
  markFeatured();

  /* ---------- movement ---------- */
  function go(steps = 1) {
    if (busy || steps === 0) return;
    busy = true;
    timer?.kill();
    offset += steps;
    const duration = CONFIG.duration * (Math.abs(steps) > 1 ? 1.3 : 1);
    const tl = gsap.timeline({
      defaults: { duration, ease: CONFIG.ease },
      onComplete: () => {
        busy = false;
        schedule();
      },
    });
    cards.forEach((card, i) => {
      const { zIndex, ...to } = stateFor(slotOf(i));
      gsap.set(card, { zIndex });
      tl.to(card, to, 0);
    });
    markFeatured();
    const incoming = cards.find((_, i) => slotOf(i) === 0);

    // brackets let go while the row travels, then snap onto the new card
    tl.to(frame, { scale: 1.06, autoAlpha: 0.35, duration: duration * 0.4, ease: "power2.out" }, 0)
      .to(frame, { scale: 1, autoAlpha: 1, duration: 0.6, ease: "back.out(2.6)" }, duration * 0.62)
      // the new card's details settle in as its panel opens
      .fromTo(
        incoming.querySelectorAll(".fp__details-inner > *"),
        { y: 10, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: "power3.out", immediateRender: false },
        duration * 0.55
      );
    return tl;
  }

  function schedule() {
    timer?.kill();
    if (!started || hovered || paused || focused || !onScreen || busy) return;
    timer = gsap.delayedCall(CONFIG.interval, () => go(1));
  }

  row.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    hovered = true;
    timer?.kill();
  });
  row.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    hovered = false;
    schedule();
  });
  /* Previous / Pause / Next (WCAG 2.2.2); focus inside the row also pauses */
  if (!section.querySelector(".fp-controls")) {
    const controls = document.createElement("div");
    controls.className = "fp-controls";
    const arrow = (label, d, steps) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "motion-btn motion-btn--line";
      b.setAttribute("aria-label", label);
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>`;
      b.addEventListener("click", () => go(steps));
      return b;
    };
    controls.append(
      arrow("Previous profile", "M14.5 6l-6 6 6 6", -1),
      motionToggle({ name: "the profiles", onToggle: (p) => { paused = p; p ? timer?.kill() : schedule(); } }),
      arrow("Next profile", "M9.5 6l6 6-6 6", 1)
    );
    row.after(controls);
  }
  row.addEventListener("focusin", () => { focused = true; timer?.kill(); });
  row.addEventListener("focusout", (e) => { if (!row.contains(e.relatedTarget)) { focused = false; schedule(); } });

  ScrollTrigger.create({
    trigger: row,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => {
      onScreen = self.isActive;
      onScreen ? schedule() : timer?.kill();
    },
  });
  cards.forEach((card, i) => {
    card.addEventListener("click", (e) => {
      const s = slotOf(i);
      if (s === 0 || Math.abs(s) > CONFIG.visibleRange) return;
      e.preventDefault();
      go(s);
    });
  });

  /* ---------- scroll-in ---------- */
  const intro = section.querySelector(".featured__intro");
  const split = SplitText.create(intro.querySelector(".section-head__title"), { type: "lines", mask: "lines" });
  unclipMasks(split);
  const featured = cards.find((_, i) => slotOf(i) === 0);
  const sides = cards
    .filter((_, i) => {
      const d = Math.abs(slotOf(i));
      return d > 0 && d <= CONFIG.visibleRange;
    })
    .sort((a, b) => Math.abs(gsap.getProperty(a, "x")) - Math.abs(gsap.getProperty(b, "x")));

  gsap
    .timeline({ scrollTrigger: { trigger: section, start: CONFIG.start, once: true }, defaults: { ease: "power3.out" } })
    .from(intro.querySelector(".section-head__eyebrow"), { y: 16, autoAlpha: 0, duration: 0.7 })
    .from(split.lines, { yPercent: 125, duration: 1, stagger: 0.1, ease: "power4.out" }, 0.1)
    .from(intro.querySelector(".section-head__lead"), { y: 20, autoAlpha: 0, duration: 0.8 }, 0.3)
    .from(section.querySelector(".featured__head .btn-outline-lg"), { x: 24, autoAlpha: 0, duration: 0.8 }, 0.35)
    .from(featured, { y: 90, scale: 0.88, autoAlpha: 0, duration: 1.2, ease: "expo.out" }, 0.4)
    .from(
      sides,
      {
        x: 0,
        y: 50,
        rotate: (i, el) => (gsap.getProperty(el, "x") < 0 ? -7 : 7),
        scale: 0.82,
        autoAlpha: 0,
        duration: 1.2,
        stagger: 0.07,
        ease: "expo.out",
      },
      0.55
    )
    .from(frame.querySelectorAll(".corner"), {
      x: (i) => (i % 2 ? 26 : -26),
      y: (i) => (i < 2 ? -26 : 26),
      autoAlpha: 0,
      duration: 0.6,
      stagger: 0.04,
      ease: "back.out(2)",
    }, "-=0.6")
    .call(() => {
      started = true;
      schedule();
    });
}
