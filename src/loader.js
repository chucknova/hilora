/**
 * PAGE LOADER
 *
 * A white screen with the logo and a thin lilac line holds the page (and
 * scrolling) until what the hero needs is actually ready:
 *   - the fonts the hero and header use (so SplitText measures real glyphs)
 *   - the woman photo and the background pattern
 * The line fills as each one finishes. Then the loader fades and lifts and the
 * intro starts underneath it. Scrolling stays locked until the hero's search
 * demo starts typing (a `hero:typing` event, ~0.4s later; 1.5s at most), so
 * nobody scrolls past the hero before it comes alive.
 *
 * Limits: it shows for at least `minTime` (no flash on fast connections) and
 * at most `maxTime` (a slow asset never traps anyone; the page carries on).
 *
 * The markup and its styles are inline in index.html so the loader paints
 * before the main CSS/JS arrive. Without JS it never shows.
 */
const CONFIG = {
  minTime: 250, // ms
  maxTime: 2500, // ms
  fonts: ['400 1em "Bitter"', '400 1em "Figtree"', '600 1em "Figtree"', '400 1em "DM Sans"'],
  images: ["/assets/hero-v2/woman.webp", "/assets/hero/pattern-bg.webp"],
};

export function createLoader() {
  const el = document.querySelector(".loader");
  const bar = el?.querySelector(".loader__bar i");
  const start = performance.now();

  // a reload part-way down would skip the hero intro; start from the top
  // (unless the URL points at a section)
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (!location.hash) window.scrollTo(0, 0);

  const loadImage = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = resolve; // loaded is enough; waiting on decode can stall in background tabs
      img.onerror = resolve; // never block on a failed asset
      img.src = src;
    });

  const tasks = [
    ...CONFIG.fonts.map((f) => document.fonts.load(f).catch(() => {})),
    ...CONFIG.images.map(loadImage),
  ];
  let done = 0;
  const step = () => {
    done += 1;
    if (bar) bar.style.transform = `scaleX(${0.06 + 0.94 * (done / tasks.length)})`;
  };
  tasks.forEach((t) => t.then(step));

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ready = Promise.race([Promise.all(tasks), wait(CONFIG.maxTime)]).then(async () => {
    const elapsed = performance.now() - start;
    if (elapsed < CONFIG.minTime) await wait(CONFIG.minTime - elapsed);
  });

  function hide() {
    if (bar) bar.style.transform = "scaleX(1)";
    const unlock = () => document.documentElement.classList.remove("is-loading");
    document.addEventListener("hero:typing", unlock, { once: true });
    setTimeout(unlock, 1500); // reduced motion (no demo) or anything unexpected
    if (!el) return;
    el.classList.add("is-done");
    el.addEventListener("transitionend", () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 1200); // in case transitionend never fires
  }

  return { ready, hide };
}
