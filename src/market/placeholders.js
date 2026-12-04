/**
 * TYPING EXAMPLE PLACEHOLDERS
 *
 * Fields with `data-examples="first|second|third"` show their examples as a
 * placeholder that types itself out, holds, erases and moves to the next one,
 * so people see what a good answer looks like.
 *
 *   - Keeps going while the field is empty, even when it's focused (the
 *     request form puts the cursor in the first field). Stops the moment the
 *     person types anything, and resumes if they clear it.
 *   - Only runs while the field is on screen (start()/stop() from the caller,
 *     e.g. when a dialog opens and closes).
 *   - Reduced motion: a still placeholder with the first example.
 *
 * Placeholders are hints only; every field still has a real <label>.
 */
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SPEED = {
  input: { type: 55, erase: 22, hold: 1800 },
  textarea: { type: 26, erase: 9, hold: 2800 },
};

export function typingPlaceholders(root) {
  const fields = [...root.querySelectorAll("[data-examples]")].map((el) => ({
    el,
    // read fresh each time, so a page can swap the examples (results: per trade)
    get examples() { return el.dataset.examples.split("|").map((t) => `e.g. ${t}`); },
    speed: SPEED[el.tagName === "TEXTAREA" ? "textarea" : "input"],
    i: 0,
    timer: 0,
  }));
  let running = false;

  const busy = (f) => f.el.value !== "";
  const later = (f, fn, ms) => (f.timer = setTimeout(fn, ms));

  function cycle(f) {
    if (!running) return;
    if (busy(f)) {
      f.el.placeholder = f.examples[f.i];
      return later(f, () => cycle(f), 500);
    }
    const text = f.examples[f.i];
    let n = 0;
    const type = () => {
      if (!running) return;
      if (busy(f)) return cycle(f);
      n += 1;
      f.el.placeholder = text.slice(0, n);
      if (n < text.length) return later(f, type, f.speed.type);
      later(f, erase, f.speed.hold);
    };
    const erase = () => {
      if (!running) return;
      if (busy(f)) return cycle(f);
      n -= 1;
      f.el.placeholder = n > 5 ? text.slice(0, n) : "e.g. "; // keep "e.g." so it never looks empty
      if (n > 5) return later(f, erase, f.speed.erase);
      f.i = (f.i + 1) % f.examples.length;
      later(f, () => cycle(f), 250);
    };
    type();
  }

  function start() {
    if (!running) fields.forEach((f) => (f.el.placeholder = f.examples[f.i])); // pick up swapped examples straight away
    if (reduce || running) return;
    running = true;
    // stagger so the fields don't all type in lockstep
    fields.forEach((f, k) => later(f, () => cycle(f), 400 + k * 700));
  }
  function stop() {
    running = false;
    fields.forEach((f) => {
      clearTimeout(f.timer);
      f.el.placeholder = f.examples[0];
      f.i = 0;
    });
  }
  fields.forEach((f) => (f.el.placeholder = f.examples[0]));
  return { start, stop };
}
