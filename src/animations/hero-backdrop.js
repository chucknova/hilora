/**
 * HERO BACKDROP — dot grid that reacts to the search demo
 *
 * A faint grid of dots is drawn once on a <canvas> (.hero__grid). It fades
 * towards the edges and is slightly stronger around the demo. It stays still,
 * except when the search demo fires a `hero:search` event:
 *   - phase "press":  a lavender ripple expands from the search pill
 *   - phase "found":  a softer second ripple when the matches come back
 * The canvas only redraws while a ripple is running, then goes idle again.
 *
 * Reduced motion: the grid is drawn, ripples are skipped.
 */
const CONFIG = {
  spacing: 26, // px between dots
  radius: 1.2, // dot radius
  baseAlpha: [0.05, 0.17], // min/max resting opacity (edges → around the demo)
  ripple: { speed: 760, band: 140, boost: 0.75 }, // px/s, ring thickness, extra opacity
  glowColor: [214, 204, 255], // lavender
};

export function initHeroBackdrop(hero, { animate = true } = {}) {
  const canvas = hero?.querySelector(".hero__grid");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let w = 0;
  let h = 0;
  let dpr = 1;
  let dots = [];
  const ripples = [];
  let raf = 0;

  function build() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // resting opacity: fades towards the edges, a bit stronger around the demo (right side)
    const fx = w * 0.68;
    const fy = h * 0.58;
    const reach = Math.hypot(w, h) * 0.55;
    const [lo, hi] = CONFIG.baseAlpha;
    dots = [];
    for (let y = CONFIG.spacing / 2; y < h; y += CONFIG.spacing) {
      for (let x = CONFIG.spacing / 2; x < w; x += CONFIG.spacing) {
        const edge = Math.min(x, w - x, y, h - y) / 120; // 0 at the edge → 1 inside
        const focus = 1 - Math.min(1, Math.hypot(x - fx, y - fy) / reach);
        const a = (lo + (hi - lo) * focus) * Math.min(1, edge);
        dots.push({ x, y, a });
      }
    }
  }

  function draw(now) {
    ctx.clearRect(0, 0, w, h);
    const { speed, band, boost } = CONFIG.ripple;
    const [r, g, b] = CONFIG.glowColor;
    // drop finished ripples
    for (let i = ripples.length - 1; i >= 0; i--) {
      if ((now - ripples[i].t0) / 1000 * speed > ripples[i].max + band) ripples.splice(i, 1);
    }
    for (const d of dots) {
      let lift = 0;
      for (const rp of ripples) {
        const front = ((now - rp.t0) / 1000) * speed;
        const dist = Math.hypot(d.x - rp.x, d.y - rp.y);
        const k = 1 - Math.abs(dist - front) / band;
        if (k > 0) lift = Math.max(lift, k * k * boost * rp.strength * (1 - front / (rp.max + band)));
      }
      const a = d.a + lift;
      if (a <= 0.004) continue;
      ctx.fillStyle = lift > 0.02 ? `rgba(${r},${g},${b},${a})` : `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, CONFIG.radius + lift * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = ripples.length ? requestAnimationFrame(draw) : 0;
  }

  function ripple(strength) {
    const pill = hero.querySelector(".ai-search");
    if (!pill) return;
    const hr = hero.getBoundingClientRect();
    const pr = pill.getBoundingClientRect();
    const x = pr.left + pr.width / 2 - hr.left;
    const y = pr.top + pr.height / 2 - hr.top;
    const max = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
    ripples.push({ x, y, t0: performance.now(), strength, max: max * 0.75 });
    if (!raf) raf = requestAnimationFrame(draw);
  }

  build();
  draw(performance.now());
  new ResizeObserver(() => {
    build();
    if (!raf) draw(performance.now());
  }).observe(hero);

  if (!animate) return;
  hero.addEventListener("hero:search", (e) => {
    if (document.hidden) return;
    ripple(e.detail?.phase === "found" ? 0.55 : 1);
  });
}
