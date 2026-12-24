/**
 * PHOTOS on the customer pages: the rows of square tiles and the viewer.
 *
 *   photoRow(photos, { title, small })   tiles for any number of photos. Five
 *       show on wide screens and six on phones (four in a chat); the last one
 *       becomes "See all 20" when there are more. Every tile opens the viewer.
 *   openPhotos(photos, i, title)     the viewer (J12-02b): arrows, arrow keys, a
 *       swipe or the strip of thumbnails move between photos; Esc closes and
 *       focus goes back to the tile.
 *
 * A photo is { src, alt }. `alt` doubles as the caption in the viewer. The
 * dialog is made the first time it's needed, so pages carry no markup for it.
 */
import { gsap } from "gsap";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const rows = new Map();

export function photoRow(photos, { title = "Photos", small = false } = {}) {
  const n = photos.length;
  if (!n) return "";
  const id = `row-${rows.size + 1}`;
  rows.set(id, { photos, title });
  /* the wide layout ends at tile 5, phones at tile 6; each carries its own "See all" */
  const ends = small ? [[4, "all"]] : [[5, "wide"], [6, "phone"]];
  const most = small ? 4 : 6;
  const tiles = photos.slice(0, most).map((p, i) => {
    const more = ends.filter(([at]) => at === i + 1 && n > at).map(([, on]) => `<span class="ph-tile__more ph-tile__more--${on}" aria-hidden="true">See all ${n}</span>`).join("");
    return `<li><button type="button" class="ph-tile" data-row="${id}" data-i="${i}" aria-label="Open photo ${i + 1} of ${n}: ${esc(p.alt)}"><img src="${p.src}" alt="" loading="lazy" />${more}</button></li>`;
  });
  return `<ul class="ph-row${small ? " ph-row--small" : ""}${n < 5 ? " ph-row--few" : ""}" aria-label="${n} ${n === 1 ? "photo" : "photos"}">${tiles.join("")}</ul>`;
}

document.addEventListener("click", (e) => {
  const tile = e.target.closest(".ph-tile");
  const row = tile && rows.get(tile.dataset.row);
  if (row) openPhotos(row.photos, Number(tile.dataset.i), row.title);
});

const chevron = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>`;
let view = null;

function build() {
  const dlg = document.createElement("dialog");
  dlg.className = "pv";
  dlg.setAttribute("aria-labelledby", "pv-title");
  dlg.innerHTML = `<div class="pv__box">
      <div class="pv__head">
        <h2 class="pv__title" id="pv-title"></h2>
        <p class="pv__count" aria-live="polite"></p>
        <button type="button" class="pv__close" aria-label="Close photos">${chevron("M6 6l12 12M18 6L6 18")}</button>
      </div>
      <div class="pv__stage">
        <img class="pv__img" alt="" draggable="false" />
        <button type="button" class="pv__nav pv__nav--prev" aria-label="Previous photo">${chevron("M14 7l-5 5 5 5")}</button>
        <button type="button" class="pv__nav pv__nav--next" aria-label="Next photo">${chevron("M10 7l5 5-5 5")}</button>
      </div>
      <p class="pv__caption"></p>
      <ul class="pv__strip" aria-label="All photos"></ul>
    </div>`;
  document.body.append(dlg);
  const $ = (s) => dlg.querySelector(s);
  const [img, stage, strip] = [$(".pv__img"), $(".pv__stage"), $(".pv__strip")];
  let photos = [];
  let at = 0;

  function show(i, dir = 0) {
    const n = photos.length;
    at = (i + n) % n;
    img.src = photos[at].src;
    img.alt = photos[at].alt;
    $(".pv__caption").textContent = photos[at].alt;
    $(".pv__count").textContent = `${at + 1} of ${n}`;
    [at + 1, at - 1].forEach((k) => (new Image().src = photos[(k + n) % n].src)); // the next one is ready before it's asked for
    strip.querySelectorAll("button").forEach((b, k) => (k === at ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    const thumb = strip.children[at];
    if (thumb) strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2, behavior: dir && !reduce ? "smooth" : "auto" });
    if (dir && !reduce) gsap.fromTo(img, { x: dir * 24, opacity: 0.2 }, { x: 0, opacity: 1, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }
  const step = (d) => photos.length > 1 && show(at + d, d);

  $(".pv__nav--prev").addEventListener("click", () => step(-1));
  $(".pv__nav--next").addEventListener("click", () => step(1));
  $(".pv__close").addEventListener("click", () => dlg.close());
  strip.addEventListener("click", (e) => {
    const b = e.target.closest("[data-to]");
    if (b && Number(b.dataset.to) !== at) show(Number(b.dataset.to), Number(b.dataset.to) > at ? 1 : -1);
  });
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  /* it can sit on top of another dialog: Esc and close stop here */
  ["close", "cancel"].forEach((t) => dlg.addEventListener(t, (e) => e.stopPropagation()));
  dlg.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });
  let startX = null;
  stage.addEventListener("pointerdown", (e) => (startX = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    const moved = startX === null ? 0 : e.clientX - startX;
    startX = null;
    if (Math.abs(moved) > 40) step(moved < 0 ? 1 : -1);
  });

  return (list, i, title) => {
    photos = list;
    const one = list.length < 2;
    $(".pv__title").textContent = title;
    dlg.querySelectorAll(".pv__nav").forEach((b) => (b.hidden = one));
    strip.hidden = one;
    strip.innerHTML = list.map((p, k) => `<li><button type="button" data-to="${k}" aria-label="Photo ${k + 1}: ${esc(p.alt)}"><img src="${p.src}" alt="" /></button></li>`).join("");
    dlg.showModal();
    show(i);
  };
}

export function openPhotos(photos, i = 0, title = "Photos") {
  view ||= build();
  view(photos, i, title);
}
