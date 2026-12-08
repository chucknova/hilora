/**
 * One confetti burst, used when a subscription goes through (J13-12b).
 *
 * Pieces fly up and out from a point (the receipt's check mark), slow down,
 * flutter and fall, then fade. It runs once, for about two seconds, and draws
 * on a canvas that sits above the modal (a manual popover, so it shares the
 * dialog's top layer) and ignores the pointer. Skipped for reduced motion.
 */
const COLOURS = ["#ff6b4a", "#0d0d5e", "#1f2579", "#ffc94d", "#b9c0e8", "#f7a48f"];
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * x, y   where the burst starts
 * aim    the burst's middle direction in degrees (-90 is straight up)
 * shower optional { left, width, top }: a lighter fall across that width, a beat later
 */
export function confetti({ x, y, count = 110, aim = -90, spread = 70, shower = null } = {}) {
  if (reduce()) return;
  const canvas = document.createElement("canvas");
  canvas.className = "bz-confetti";
  canvas.setAttribute("aria-hidden", "true");
  const popover = "showPopover" in canvas;
  if (popover) canvas.popover = "manual";
  document.body.append(canvas);
  if (popover) canvas.showPopover();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  const ox = x ?? W / 2;
  const oy = y ?? H / 3;
  const rand = (a, b) => a + Math.random() * (b - a);
  const piece = (px, py, vx, vy, delay) => ({
    x: px,
    y: py,
    vx,
    vy,
    delay,
    w: rand(6, 10),
    h: rand(3.5, 6),
    round: Math.random() < 0.22,
    colour: COLOURS[(Math.random() * COLOURS.length) | 0],
    rot: rand(0, Math.PI * 2),
    spin: rand(-0.25, 0.25),
    flip: rand(0, Math.PI * 2),
    flipSpeed: rand(0.08, 0.2),
    life: delay + rand(1500, 2300),
  });
  const pieces = Array.from({ length: count }, () => {
    const angle = ((aim + rand(-spread, spread)) * Math.PI) / 180;
    const speed = rand(8, 16);
    return piece(ox + rand(-6, 6), oy + rand(-6, 6), Math.cos(angle) * speed * rand(0.75, 1.1), Math.sin(angle) * speed, 0);
  });
  if (shower) {
    for (let i = 0; i < Math.round(count * 0.55); i++) {
      pieces.push(piece(shower.left + rand(0, shower.width), shower.top - rand(10, 60), rand(-1.5, 1.5), rand(-2, 1), rand(120, 520)));
    }
  }

  let last = performance.now();
  let age = 0;
  function frame(now) {
    const dt = Math.min(Math.max(now - last, 0) / 16.67, 3); // in 60fps frames, capped after a stall
    last = now;
    age += dt * 16.67;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of pieces) {
      if (age > p.life) continue;
      alive++;
      if (age < p.delay) continue;
      p.vx *= Math.pow(0.975, dt);
      p.vy = p.vy * Math.pow(0.975, dt) + 0.32 * dt;
      p.x += p.vx * dt + Math.sin(p.flip) * 0.6 * dt; // a little side-to-side as it falls
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.flip += p.flipSpeed * dt;
      const fade = Math.min(1, (p.life - age) / (p.life * 0.35));
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.flip)); // the flutter: pieces turn edge-on and back
      ctx.fillStyle = p.colour;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.h * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (alive) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
