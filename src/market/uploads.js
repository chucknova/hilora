/**
 * ADDING PHOTOS (request a quote, report a problem): square previews with a
 * remove button, up to 20. A preview opens in the viewer (viewer.js). The line
 * under the previews counts them and says so when some didn't fit.
 *
 *   setupUploads(wrap) → { clear(), take() }   `wrap` is .qr-photos
 *     clear()  empties the list
 *     take()   empties it too, and returns the photos so they can be shown
 */
import { gsap } from "gsap";
import { openPhotos } from "./viewer.js";

export const MAX_PHOTOS = 20;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function setupUploads(wrap) {
  const list = wrap.querySelector(".qr-photos__list");
  const add = wrap.querySelector(".qr-photos__add-wrap");
  const input = wrap.querySelector('input[type="file"]');
  const note = document.createElement("p");
  note.className = "qr-photos__note";
  note.setAttribute("aria-live", "polite");
  list.after(note);
  let items = []; // { li, src, alt, image }

  const photos = () => items.filter((x) => x.image);
  function sync(left = 0) {
    add.hidden = items.length >= MAX_PHOTOS;
    note.textContent = left ? `You can add up to ${MAX_PHOTOS}. ${left} didn’t fit.` : items.length ? `${items.length} of ${MAX_PHOTOS} added` : "";
    note.classList.toggle("is-full", left > 0);
  }
  function empty() {
    items.forEach((x) => x.li.remove());
    items = [];
    sync();
  }

  input.addEventListener("change", () => {
    const files = [...input.files];
    const fit = files.slice(0, MAX_PHOTOS - items.length);
    const added = fit.map((file) => {
      const image = file.type.startsWith("image/");
      const item = { li: document.createElement("li"), src: image ? URL.createObjectURL(file) : "", alt: file.name, image };
      item.li.className = "qr-photo";
      item.li.innerHTML = `${image ? `<button type="button" class="qr-photo__open"><img src="${item.src}" alt="" /></button>` : `<span class="rp-file">PDF</span>`}
        <button type="button" class="qr-photos__rm"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3L3 9" /></svg></button>`;
      item.li.querySelector(".qr-photo__open")?.setAttribute("aria-label", `Open ${file.name}`);
      item.li.querySelector(".qr-photo__open")?.addEventListener("click", () => openPhotos(photos(), photos().indexOf(item), "Your photos"));
      const rm = item.li.querySelector(".qr-photos__rm");
      rm.setAttribute("aria-label", `Remove ${file.name}`);
      rm.addEventListener("click", () => {
        const at = items.indexOf(item);
        items.splice(at, 1);
        item.li.remove();
        if (image) URL.revokeObjectURL(item.src);
        sync();
        (items[at] || items[at - 1])?.li.querySelector(".qr-photos__rm").focus() ?? input.focus();
      });
      items.push(item);
      list.insertBefore(item.li, add);
      return item.li;
    });
    if (added.length && !reduce) gsap.from(added, { scale: 0.85, autoAlpha: 0, duration: 0.3, stagger: 0.02, ease: "back.out(2)", clearProps: "all" });
    sync(files.length - fit.length);
    input.value = "";
  });

  return {
    clear() {
      photos().forEach((x) => URL.revokeObjectURL(x.src));
      empty();
    },
    /** Small copies that can be kept for the tab (a file's own address only lasts one page). */
    small() {
      return photos().map(({ li }) => {
        const img = li.querySelector("img");
        if (!img.naturalWidth) return null;
        const k = Math.min(1, 560 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL("image/jpeg", 0.7);
      }).filter(Boolean);
    },
    take() {
      const out = photos().map(({ src, alt }) => ({ src, alt }));
      empty();
      return out;
    },
  };
}
