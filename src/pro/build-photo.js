/**
 * The corporate headshot in step 1 (P2-01 uploaded, P2-01b missing) and the
 * "Crop your headshot" dialog (P2-01a): drag or use the arrow keys to place
 * the face in the circle, zoom with the slider, then "Use this photo".
 * The cropped 320px square is kept as a data URL in the profile.
 */
import { setNote } from "./build-ui.js";

const RING = 240;
const OUT = 320;
const MAX = 5 * 1024 * 1024;

export function initPhoto(ctx) {
  const box = document.querySelector("[data-photo]");
  const pic = box.querySelector("[data-photo-pic]");
  const nameEl = box.querySelector("[data-photo-name]");
  const hintEl = box.querySelector("[data-photo-hint]");
  const pickText = box.querySelector("[data-photo-pick-text]");
  const pickInput = box.querySelector('input[type="file"]');
  const removeBtn = box.querySelector("[data-photo-remove]");

  const dlg = document.querySelector("[data-crop]");
  const stage = dlg.querySelector("[data-crop-stage]");
  const img = dlg.querySelector("[data-crop-img]");
  const zoom = dlg.querySelector("[data-crop-zoom]");
  const another = dlg.querySelector("[data-crop-another]");
  let file = null;
  let pos = { x: 0, y: 0 };
  let base = 1;

  function show() {
    const has = !!ctx.P.photo;
    pic.innerHTML = has ? `<img src="${ctx.P.photo}" width="80" height="80" alt="Your headshot" />` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3L7.17 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.17L15 3H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z" /><circle cx="12" cy="13" r="3.2" /></svg>`;
    pic.classList.toggle("is-empty", !has);
    nameEl.textContent = has ? ctx.P.photoName || "headshot.jpg" : "Corporate headshot";
    hintEl.textContent = has ? "Employers see this after our team checks it." : "Plain background, face forward. JPG or PNG, up to 5 MB.";
    pickText.textContent = has ? "Replace" : "Upload photo";
    pickInput.setAttribute("aria-label", has ? "Replace your headshot" : "Upload a headshot");
    removeBtn.hidden = !has;
  }

  function problem(f) {
    if (!/^image\/(jpeg|png)$/.test(f.type)) return "Choose a JPG or PNG photo.";
    if (f.size > MAX) return "This photo is over 5 MB. Choose a smaller one.";
    return "";
  }

  function load(f) {
    const p = problem(f);
    if (p) {
      setNote("n-photo", p);
      box.classList.add("is-invalid");
      if (dlg.open) dlg.close();
      return;
    }
    file = f;
    openCrop(URL.createObjectURL(f));
  }

  /* put a picture in the crop dialog and open it */
  function openCrop(url) {
    img.onload = () => {
      base = Math.max(RING / img.naturalWidth, RING / img.naturalHeight);
      zoom.value = 1;
      pos = { x: 0, y: 0 };
      place();
      if (!dlg.open) dlg.showModal();
      stage.focus();
    };
    img.src = url;
  }

  const scale = () => base * +zoom.value;
  function clamp() {
    const s = scale();
    const mx = Math.max(0, (img.naturalWidth * s - RING) / 2);
    const my = Math.max(0, (img.naturalHeight * s - RING) / 2);
    pos.x = Math.min(mx, Math.max(-mx, pos.x));
    pos.y = Math.min(my, Math.max(-my, pos.y));
  }
  function place() {
    clamp();
    const s = scale();
    img.style.width = `${img.naturalWidth * s}px`;
    img.style.height = `${img.naturalHeight * s}px`;
    img.style.transform = `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`;
    zoom.style.setProperty("--fill", `${((+zoom.value - 1) / 2) * 100}%`);
  }

  function use() {
    const s = scale();
    const sx = (img.naturalWidth * s) / 2 - pos.x - RING / 2;
    const sy = (img.naturalHeight * s) / 2 - pos.y - RING / 2;
    const c = document.createElement("canvas");
    c.width = OUT;
    c.height = OUT;
    c.getContext("2d").drawImage(img, sx / s, sy / s, RING / s, RING / s, 0, 0, OUT, OUT);
    ctx.P.photo = c.toDataURL("image/jpeg", 0.85);
    ctx.P.photoName = file?.name || "headshot.jpg";
    ctx.save();
    setNote("n-photo", "");
    box.classList.remove("is-invalid");
    dlg.close();
    show();
    pickInput.focus();
  }

  pickInput.addEventListener("change", () => {
    if (pickInput.files[0]) load(pickInput.files[0]);
    pickInput.value = "";
  });
  another.addEventListener("change", () => {
    if (another.files[0]) load(another.files[0]);
    another.value = "";
  });
  removeBtn.addEventListener("click", () => {
    ctx.P.photo = null;
    ctx.P.photoName = null;
    ctx.save();
    show();
    pickInput.focus();
  });
  zoom.addEventListener("input", place);
  dlg.querySelector("[data-crop-use]").addEventListener("click", use);
  dlg.querySelector("[data-crop-close]").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  dlg.addEventListener("close", () => pickInput.focus());

  /* drag to move */
  let drag = null;
  stage.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX - pos.x, y: e.clientY - pos.y };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    pos = { x: e.clientX - drag.x, y: e.clientY - drag.y };
    place();
  });
  stage.addEventListener("pointerup", () => (drag = null));
  stage.addEventListener("pointercancel", () => (drag = null));
  stage.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 30 : 10;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!move) return;
    e.preventDefault();
    pos.x += move[0];
    pos.y += move[1];
    place();
  });

  show();
  return {
    check: (quiet) => !!ctx.P.photo,
    show,
    /* the picker's P2-01a: the dialog with the sample headshot in it */
    crop(name, url) {
      file = { name };
      openCrop(url);
    },
  };
}
