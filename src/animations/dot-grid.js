/**
 * DOT GRID (reusable)
 *
 * Draws a faint grid of dots on a <canvas> that covers `host`. The dots fade
 * towards the edges and are slightly stronger around a focus point. The grid
 * is drawn once and stays still; `ripple(x, y)` sends a ring of brighter dots
 * outward from a point. The canvas only redraws while a ripple is running.
 *
 * Used by the hero (white dots on navy) and How it works (lilac dots on white).
 *
 *   const grid = createDotGrid(canvas, host, { color: [255,255,255], ... });
 *   grid.rippleFrom(element);   // ripple from an element's centre
 */
const DEFAULTS = {
  spacing: 26, // px between dots
  radius: 1.2, // dot radius
  color: [255, 255, 255], // resting dot colour (rgb)
  glowColor: [214, 204, 255], // ripple colour (rgb)
  baseAlpha: [0.05, 0.17], // min/max resting opacity (edges → around the focus point)
  focus: [0.68, 0.58], // focus point as a fraction of width/height
  edgeFade: 120, // px over which dots fade out at the edges
  ripple: { speed: 760, band: 140, boost: 0.75 }, // px/s, ring thickness, extra opacity
};

export function createDotGrid(canvas, host, options = {}) {
  const cfg = { ...DEFAULTS, ...options, ripple: { ...DEFAULTS.ripple, ...options.ripple } };
  const ctx = canvas.getContext("2d");

  let w = 0;
  let h = 0;
  let dots = [];
  const ripples = [];
  let raf = 0;

  function build() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = host.clientWidth;
    h = host.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const fx = w * cfg.focus[0];
    const fy = h * cfg.focus[1];
    const reach = Math.hypot(w, h) * 0.55;
    const [lo, hi] = cfg.baseAlpha;
    dots = [];
    for (let y = cfg.spacing / 2; y < h; y += cfg.spacing) {
      for (let x = cfg.spacing / 2; x < w; x += cfg.spacing) {
        const edge = Math.min(x, w - x, y, h - y) / cfg.edgeFade;
        const near = 1 - Math.min(1, Math.hypot(x - fx, y - fy) / reach);
        dots.push({ x, y, a: (lo + (hi - lo) * near) * Math.min(1, edge) });
      }
    }
  }

  function draw(now) {
    ctx.clearRect(0, 0, w, h);
    const { speed, band, boost } = cfg.ripple;
    const [r, g, b] = cfg.color;
    const [gr, gg, gb] = cfg.glowColor;
    for (let i = ripples.length - 1; i >= 0; i--) {
      if (((now - ripples[i].t0) / 1000) * speed > ripples[i].max + band) ripples.splice(i, 1);
    }
    for (const d of dots) {
      let lift = 0;
      for (const rp of ripples) {
        const front = ((now - rp.t0) / 1000) * speed;
        const k = 1 - Math.abs(Math.hypot(d.x - rp.x, d.y - rp.y) - front) / band;
        if (k > 0) lift = Math.max(lift, k * k * boost * rp.strength * (1 - front / (rp.max + band)));
      }
      const a = d.a + lift;
      if (a <= 0.004) continue;
      ctx.fillStyle = lift > 0.02 ? `rgba(${gr},${gg},${gb},${a})` : `rgba(${r},${g},${b},${a})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, cfg.radius + lift * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    raf = ripples.length ? requestAnimationFrame(draw) : 0;
  }

  function ripple(x, y, strength = 1) {
    if (document.hidden) return;
    const max = Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y));
    ripples.push({ x, y, t0: performance.now(), strength, max: max * 0.75 });
    if (!raf) raf = requestAnimationFrame(draw);
  }

  function rippleFrom(el, strength = 1) {
    if (!el) return;
    const hr = host.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    // host may be scaled (CSS zoom): convert screen px into canvas px
    const k = host.offsetWidth ? hr.width / host.offsetWidth : 1;
    ripple((er.left + er.width / 2 - hr.left) / k, (er.top + er.height / 2 - hr.top) / k, strength);
  }

  build();
  draw(performance.now());
  new ResizeObserver(() => {
    build();
    if (!raf) draw(performance.now());
  }).observe(host);

  return { ripple, rippleFrom };
}
