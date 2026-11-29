/**
 * HERO BACKDROP — dot grid that reacts to the search demo
 *
 * A faint white dot grid (see dot-grid.js) on the hero's navy, slightly
 * stronger around the demo. It stays still, except when the search demo fires
 * a `hero:search` event:
 *   - phase "press":  a lavender ripple expands from the search pill
 *   - phase "found":  a softer second ripple when the matches come back
 *
 * Reduced motion: the grid is drawn, ripples are skipped.
 */
import { createDotGrid } from "./dot-grid.js";

export function initHeroBackdrop(hero, { animate = true } = {}) {
  const canvas = hero?.querySelector(".hero__grid");
  if (!canvas) return;

  const grid = createDotGrid(canvas, hero, {
    color: [255, 255, 255],
    glowColor: [214, 204, 255],
    baseAlpha: [0.05, 0.17],
    focus: [0.68, 0.58],
    ripple: { speed: 760, band: 140, boost: 0.75 },
  });

  if (!animate) return;
  hero.addEventListener("hero:search", (e) => {
    grid.rippleFrom(hero.querySelector(".ai-search"), e.detail?.phase === "found" ? 0.55 : 1);
  });
}
