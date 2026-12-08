/**
 * EDIT YOUR PROFILE — Figma J13-17 (385:4214).
 *
 * The form starts with the profile customers see now (profile-data.js), since
 * this edits existing details. Save keeps the changes for the session; the
 * dashboard's "How customers see you" card reads them.
 * Filled in (no frame): real photo upload (new photos show first), adding and
 * removing service rows, the title check (the hint turns red), the
 * "Add a display title." message and the "Changes saved" toast.
 */
import { gsap } from "gsap";
import { loadProfile, saveProfile } from "./profile-data.js";
import { initToast } from "./toast.js";
import { fadeClose, riseOpen } from "./dialogs.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SHOWN = 5; // photo tiles in the frame before the add tile
const NOT_ALLOWED = /(\+?\d[\d\s-]{6,}\d)|(\S+@\S+\.\S+)|(https?:\/\/|www\.)|(\.(com|ng|net|org)\b)|\b(adekunle|ojo|bright spark)\b/i;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const shake = (el) => !reduce() && gsap.fromTo(el, { x: 0 }, { keyframes: [{ x: -5 }, { x: 5 }, { x: -3 }, { x: 0 }], duration: 0.3, ease: "none" });

export function initProfile() {
  const profile = loadProfile();
  const form = document.querySelector(".bz-pf");
  const title = form.querySelector("#pf-title");
  const titleHint = form.querySelector("#pf-title-hint");
  const about = form.querySelector("#pf-about");
  const photosEl = form.querySelector("[data-photos]");
  const addTile = photosEl.querySelector(".bz-pf__add");
  const photoInput = form.querySelector("[data-photo-input]");
  const countEl = form.querySelector("[data-photo-count]");
  const rowsEl = form.querySelector("[data-services]");
  const saveBtn = form.querySelector('[type="submit"]');
  const toast = initToast();
  const added = []; // photos added on this visit, shown first: { src, saved }
  let pending = 0; // of those, how many are not saved yet

  title.value = profile.title;
  about.value = profile.about;

  /* ---------- photos ---------- */
  function renderPhotos() {
    photosEl.querySelectorAll(".bz-pf__photo").forEach((li) => li.remove());
    const real = added.map(({ src }, i) => `<li class="bz-pf__photo is-real"><img src="${src}" alt="New photo ${i + 1}" />
      <button type="button" class="bz-pf__unphoto" aria-label="Remove new photo ${i + 1}" data-unphoto="${i}"><img src="/assets/business/f7/i-close.svg" width="16" height="16" alt="" /></button></li>`);
    const blanks = Array.from({ length: Math.max(0, SHOWN - added.length) }, () =>
      `<li class="bz-pf__photo"><img src="/assets/business/f7/i-image.svg" width="22" height="22" alt="" /></li>`);
    addTile.insertAdjacentHTML("beforebegin", [...real, ...blanks].join(""));
    countEl.textContent = `(${profile.photos + pending})`;
  }
  photoInput.addEventListener("change", () => {
    const files = [...photoInput.files].filter((f) => f.type.startsWith("image/"));
    files.forEach((f) => added.unshift({ src: URL.createObjectURL(f), saved: false }));
    pending += files.length;
    photoInput.value = "";
    if (!files.length) return;
    renderPhotos();
    if (!reduce()) gsap.from(photosEl.querySelectorAll(".bz-pf__photo.is-real"), { scale: 0.85, autoAlpha: 0, duration: 0.35, stagger: 0.05, ease: "back.out(1.7)", clearProps: "all" });
  });
  renderPhotos();
  /* a photo added on this visit can be taken off again */
  photosEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-unphoto]");
    if (!btn) return;
    const i = Number(btn.dataset.unphoto);
    const [gone] = added.splice(i, 1);
    URL.revokeObjectURL(gone.src);
    if (gone.saved) {
      profile.photos -= 1;
      saveProfile(profile);
    } else pending -= 1;
    renderPhotos();
    (photosEl.querySelector(`[data-unphoto="${Math.min(i, added.length - 1)}"]`) || photoInput).focus();
  });

  /* ---------- services ---------- */
  let uid = 0;
  function rowHTML({ name = "", price = "" } = {}) {
    const id = `svc-${++uid}`;
    return `<li class="bz-pf__row">
      <input class="bz-pf__input bz-pf__svc" id="${id}" value="${esc(name)}" autocomplete="off" maxlength="60" aria-label="Service" aria-describedby="pf-services-hint" />
      <label class="bz-pf__price"><span aria-hidden="true">₦</span><input value="${esc(price)}" autocomplete="off" maxlength="20" inputmode="text" aria-label="Guide price" /></label>
      <button type="button" class="bz-pf__remove" aria-label="Remove service" data-remove><img src="/assets/business/f7/i-close.svg" width="20" height="20" alt="" /></button>
    </li>`;
  }
  function labelRow(li) {
    const name = li.querySelector(".bz-pf__svc").value.trim() || "this service";
    li.querySelector(".bz-pf__price input").setAttribute("aria-label", `Guide price for ${name}`);
    li.querySelector("[data-remove]").setAttribute("aria-label", `Remove ${name}`);
  }
  rowsEl.innerHTML = profile.services.map(rowHTML).join("");
  rowsEl.querySelectorAll(".bz-pf__row").forEach(labelRow);
  rowsEl.addEventListener("input", (e) => {
    const li = e.target.closest(".bz-pf__row");
    if (!li) return;
    if (e.target.classList.contains("bz-pf__svc")) {
      labelRow(li);
      e.target.removeAttribute("aria-invalid");
    }
  });
  rowsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove]");
    if (!btn) return;
    const li = btn.closest(".bz-pf__row");
    const next = li.nextElementSibling || li.previousElementSibling;
    const done = () => {
      li.remove();
      (next?.querySelector("[data-remove]") || form.querySelector("[data-add-service]")).focus();
    };
    if (reduce()) return done();
    gsap.to(li, { autoAlpha: 0, height: 0, marginTop: -10, duration: 0.28, ease: "power2.inOut", onComplete: done });
  });
  form.querySelector("[data-add-service]").addEventListener("click", () => {
    rowsEl.insertAdjacentHTML("beforeend", rowHTML());
    const li = rowsEl.lastElementChild;
    labelRow(li);
    if (!reduce()) gsap.from(li, { opacity: 0, y: -6, duration: 0.3, ease: "power2.out", clearProps: "all" });
    li.querySelector(".bz-pf__svc").focus();
  });

  /* ---------- title check ---------- */
  function titleError(text) {
    const on = !!text;
    title.toggleAttribute("aria-invalid", on);
    titleHint.classList.toggle("is-error", on);
    titleHint.textContent = text || titleHint.dataset.hint;
  }
  title.addEventListener("input", () => {
    if (titleHint.classList.contains("is-error") && title.value.trim() && !NOT_ALLOWED.test(title.value)) titleError("");
  });

  /* ---------- save ---------- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const t = title.value.trim();
    if (!t || NOT_ALLOWED.test(t)) {
      titleError(t ? titleHint.dataset.hint : "Add a display title.");
      title.focus();
      shake(title);
      return;
    }
    const rows = [...rowsEl.querySelectorAll(".bz-pf__row")];
    const nameless = rows.find((li) => !li.querySelector(".bz-pf__svc").value.trim() && li.querySelector(".bz-pf__price input").value.trim());
    if (nameless) {
      const input = nameless.querySelector(".bz-pf__svc");
      input.setAttribute("aria-invalid", "true");
      input.focus();
      shake(input);
      return;
    }
    const services = rows
      .map((li) => ({ name: li.querySelector(".bz-pf__svc").value.trim(), price: li.querySelector(".bz-pf__price input").value.trim() }))
      .filter((s) => s.name);
    rows.filter((li) => !li.querySelector(".bz-pf__svc").value.trim()).forEach((li) => li.remove());

    const titleChanged = t !== profile.title;
    saveBtn.classList.add("is-busy");
    setTimeout(() => {
      Object.assign(profile, { title: t, about: about.value.trim(), services, photos: profile.photos + pending });
      pending = 0;
      added.forEach((p) => (p.saved = true));
      saveProfile(profile);
      snapshot = state();
      saveBtn.classList.remove("is-busy");
      renderPhotos();
      toast({
        title: "Changes saved",
        text: titleChanged ? "Changes to your display title are checked before they go live." : "Customers see the changes on your profile now.",
      });
    }, 600);
  });

  /* ---------- leaving with unsaved edits (Cancel, Back) ---------- */
  function state() {
    const rows = [...rowsEl.querySelectorAll(".bz-pf__row")].map((li) => [li.querySelector(".bz-pf__svc").value.trim(), li.querySelector(".bz-pf__price input").value.trim()]);
    return JSON.stringify([title.value.trim(), about.value.trim(), rows.filter((r) => r[0] || r[1])]);
  }
  let snapshot = state();
  const dirty = () => pending > 0 || state() !== snapshot;
  const discard = document.getElementById("discard-dialog");
  let leaveTo = "/business/dashboard.html";
  let opener = null;
  document.querySelectorAll(".bz-pf [data-cancel], .bz-top .bz-back").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (!dirty()) return;
      e.preventDefault();
      leaveTo = a.href;
      opener = a;
      discard.querySelector("[data-discard]").href = leaveTo;
      riseOpen(discard);
      discard.querySelector("[data-autofocus]").focus();
    })
  );
  const keep = () => fadeClose(discard, () => opener?.focus());
  discard.querySelector("[data-keep]").addEventListener("click", keep);
  discard.addEventListener("cancel", (e) => { e.preventDefault(); keep(); });
  discard.addEventListener("click", (e) => { if (e.target === discard) keep(); });

  if (!reduce()) gsap.from(form, { autoAlpha: 0, y: 10, duration: 0.45, ease: "power2.out", clearProps: "all" });
}
