/**
 * EDIT YOUR PROFILE (Figma Hra6K: J13-17 6760:65687, J13-17a with nothing
 * uploaded 6820:4241).
 *
 * The form starts with the profile customers see now (profile-data.js), since
 * this edits existing details. Nothing changes until Save; the dashboard's "How
 * customers see you" card and the sidebar then follow.
 * Filled in (no frame): the file checks, every photo of work opening in the
 * viewer, "Show all 14", removing a photo or a service, the field errors and the
 * "Changes saved" toast. Someone new (profile-data.js) gets their application's
 * details; nannies have no photos of work or business branding.
 * Links: #photo, #work, #branding and #prices go straight to that part.
 */
import { gsap } from "gsap";
import { loadProfile, saveProfile, resetProfile, setStage, stage, shortName, nameInitials, initials } from "./profile-data.js";
import { problemWith, shrink } from "./pictures.js";
import { renderMe } from "./sidebar.js";
import { initToast } from "./toast.js";
import { fadeClose, riseOpen } from "./dialogs.js";
import { openPhotos } from "../market/viewer.js";
import { previewPicker } from "../market/preview.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const SHOWN = 5; // photo tiles in the frame before the add tile
const MOST = 20;
const CONTACT = /(\+?\d[\d\s-]{6,}\d)|(\S+@\S+\.\S+)|(https?:\/\/|www\.)|(\.(com|ng|net|org)\b)/i;
const PHONE = /^(\+?234|0)[789][01]\d{8}$/;
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const shake = (el) => !reduce() && gsap.fromTo(el, { x: 0 }, { keyframes: [{ x: -5 }, { x: 5 }, { x: -3 }, { x: 0 }], duration: 0.3, ease: "none" });

/** Before the sidebar is drawn: the picker's links say whose profile this is. */
export function pickProfile() {
  const params = new URLSearchParams(location.search);
  const want = ["full", "bare", "new"].find((k) => params.has(k));
  if (!want) return;
  setStage(want === "new" ? "new" : "active");
  resetProfile(want === "new" ? "new" : "active");
  if (want === "bare") saveProfile({ ...loadProfile("active"), photo: "", logo: "", cover: "" }, "active");
  history.replaceState(null, "", location.pathname + location.hash);
}

export function initProfile() {
  const profile = loadProfile();
  const form = document.querySelector(".bz-pf");
  const $ = (s) => form.querySelector(s);
  const title = $("#pf-title");
  const name = $("#pf-name");
  const phone = $("#pf-phone");
  const about = $("#pf-about");
  const photosEl = $("[data-photos]");
  const addTile = photosEl.querySelector(".bz-pf__add");
  const photoInput = $("[data-photo-input]");
  const rowsEl = $("[data-services]");
  const saveBtn = $('[type="submit"]');
  const toast = initToast();
  const now = { photo: profile.photo, logo: profile.logo, cover: profile.cover, work: [...profile.work] };
  let showAll = false;

  name.value = profile.name;
  phone.value = profile.phone;
  title.value = profile.title;
  about.value = profile.about;
  form.querySelectorAll("[data-biz-only]").forEach((el) => (el.hidden = profile.care));
  if (profile.care) {
    const walk = document.createTreeWalker(form, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) walk.currentNode.data = walk.currentNode.data.replace(/\bCustomers\b/g, "Families").replace(/\bcustomers\b/g, "families");
    form.querySelectorAll("[data-hint]").forEach((el) => (el.dataset.hint = el.textContent));
  }

  /* ---------- profile photo, logo and cover photo ---------- */
  const SIZE = { photo: 320, logo: 240, cover: 1200 };
  const WORD = { photo: "photo", logo: "logo", cover: "cover photo" };
  function drawPicture(k) {
    const box = $(`[data-pic="${k}"]`);
    const has = !!now[k];
    const view = box.querySelector("[data-pic-view]");
    view.classList.toggle("is-empty", !has);
    if (has) view.replaceChildren(Object.assign(new Image(), { src: now[k], alt: `Your ${WORD[k]}` }));
    else view.textContent = k === "photo" ? nameInitials(name.value || profile.name) : k === "logo" ? initials(profile.business) : "";
    box.querySelector("[data-pic-do]").textContent = `${has ? "Change" : "Upload"} ${WORD[k]}`;
    box.querySelector("[data-pic-remove]").hidden = !has;
    box.querySelector("[data-pic-types]").hidden = has;
  }
  Object.keys(SIZE).forEach((k) => {
    const box = $(`[data-pic="${k}"]`);
    const input = box.querySelector("input");
    const err = box.querySelector(".bz-pf__err");
    const say = (text) => { err.textContent = text; err.hidden = !text; };
    input.addEventListener("change", async () => {
      const file = input.files[0];
      input.value = "";
      if (!file) return;
      const bad = problemWith(file);
      if (bad) return say(bad);
      try {
        now[k] = await shrink(file, SIZE[k]);
      } catch {
        return say("We couldn’t open that picture. Try another one.");
      }
      say("");
      drawPicture(k);
      if (!reduce()) gsap.from(box.querySelector("[data-pic-view] img"), { opacity: 0, scale: 1.06, duration: 0.45, ease: "power2.out", clearProps: "all" });
    });
    box.querySelector("[data-pic-remove]").addEventListener("click", () => {
      now[k] = "";
      say("");
      drawPicture(k);
      input.focus();
    });
    drawPicture(k);
  });

  /* ---------- photos of work ---------- */
  const workErr = $("#pf-work-err");
  const allBtn = $("[data-photos-all]");
  function renderPhotos() {
    photosEl.querySelectorAll(".bz-pf__photo").forEach((li) => li.remove());
    const n = now.work.length;
    addTile.insertAdjacentHTML("beforebegin", now.work.slice(0, showAll ? n : SHOWN).map((p, i) => `<li class="bz-pf__photo">
      <button type="button" class="bz-pf__open" data-open="${i}" aria-label="Open photo ${i + 1} of ${n}: ${esc(p.alt)}"><img src="${esc(p.src)}" alt="" /></button>
      <button type="button" class="bz-pf__unphoto" aria-label="Remove photo ${i + 1}: ${esc(p.alt)}" data-unphoto="${i}"><img src="/assets/business/f7/i-close.svg" width="16" height="16" alt="" /></button></li>`).join(""));
    $("[data-photo-count]").textContent = `(${n})`;
    allBtn.hidden = n <= SHOWN;
    allBtn.textContent = showAll ? "Show fewer" : `Show all ${n}`;
    allBtn.setAttribute("aria-expanded", showAll);
  }
  photoInput.addEventListener("change", async () => {
    const files = [...photoInput.files];
    photoInput.value = "";
    const good = files.filter((f) => !problemWith(f));
    const room = Math.max(0, MOST - now.work.length);
    let text = good.length < files.length ? problemWith(files.find(problemWith)) : "";
    if (good.length > room) text = `You can show up to ${MOST} photos. Remove one to add another.`;
    const made = (await Promise.all(good.slice(0, room).map((f) => shrink(f, 640).catch(() => null)))).filter(Boolean);
    workErr.textContent = text;
    workErr.hidden = !text;
    if (!made.length) return;
    now.work.unshift(...made.map((src) => ({ src, alt: "Photo you added" })));
    renderPhotos();
    if (!reduce()) gsap.from([...photosEl.querySelectorAll(".bz-pf__photo")].slice(0, made.length), { scale: 0.85, autoAlpha: 0, duration: 0.35, stagger: 0.05, ease: "back.out(1.7)", clearProps: "all" });
  });
  photosEl.addEventListener("click", (e) => {
    const open = e.target.closest("[data-open]");
    if (open) return openPhotos(now.work, Number(open.dataset.open), "Photos of your work");
    const btn = e.target.closest("[data-unphoto]");
    if (!btn) return;
    const i = Number(btn.dataset.unphoto);
    now.work.splice(i, 1);
    workErr.hidden = true;
    renderPhotos();
    const left = photosEl.querySelectorAll("[data-unphoto]");
    (left[Math.min(i, left.length - 1)] || photoInput).focus();
  });
  allBtn.addEventListener("click", () => {
    showAll = !showAll;
    renderPhotos();
    if (showAll && !reduce()) gsap.from([...photosEl.querySelectorAll(".bz-pf__photo")].slice(SHOWN), { opacity: 0, duration: 0.3, stagger: 0.03, clearProps: "all" });
  });
  renderPhotos();

  /* ---------- services ---------- */
  let uid = 0;
  function rowHTML({ name: service = "", price = "" } = {}) {
    const id = `svc-${++uid}`;
    return `<li class="bz-pf__row">
      <input class="bz-pf__input bz-pf__svc" id="${id}" value="${esc(service)}" autocomplete="off" maxlength="60" aria-label="Service" aria-describedby="pf-services-hint" />
      <label class="bz-pf__price"><span aria-hidden="true">₦</span><input value="${esc(price)}" autocomplete="off" maxlength="20" inputmode="text" aria-label="Guide price" /></label>
      <button type="button" class="bz-pf__remove" aria-label="Remove service" data-remove><img src="/assets/business/f7/i-close.svg" width="20" height="20" alt="" /></button>
    </li>`;
  }
  function labelRow(li) {
    const service = li.querySelector(".bz-pf__svc").value.trim() || "this service";
    li.querySelector(".bz-pf__price input").setAttribute("aria-label", `Guide price for ${service}`);
    li.querySelector("[data-remove]").setAttribute("aria-label", `Remove ${service}`);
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
      (next?.querySelector("[data-remove]") || $("[data-add-service]")).focus();
    };
    if (reduce()) return done();
    gsap.to(li, { autoAlpha: 0, height: 0, marginTop: -10, duration: 0.28, ease: "power2.inOut", onComplete: done });
  });
  $("[data-add-service]").addEventListener("click", () => {
    rowsEl.insertAdjacentHTML("beforeend", rowHTML());
    const li = rowsEl.lastElementChild;
    labelRow(li);
    if (!reduce()) gsap.from(li, { opacity: 0, y: -6, duration: 0.3, ease: "power2.out", clearProps: "all" });
    li.querySelector(".bz-pf__svc").focus();
  });

  /* ---------- name, phone and title checks: the hint under the field turns red ---------- */
  const seenAs = () => { const s = shortName(name.value); return `Use the name on your ${profile.care ? "ID" : "licence"}.${s ? ` ${profile.care ? "Families" : "Customers"} see “${s}”` : ""}`; };
  const hints = { name: seenAs, phone: () => $("#pf-phone-hint").dataset.hint, title: () => $("#pf-title-hint").dataset.hint };
  const named = () => {
    const own = [...name.value.split(/\s+/), profile.business].map((w) => w.trim()).filter((w) => w.length > 2);
    return own.some((w) => title.value.toLowerCase().includes(w.toLowerCase()));
  };
  const checks = {
    name: () => (name.value.trim().split(/\s+/).filter(Boolean).length < 2 ? "Enter your first and last name." : ""),
    phone: () => (!phone.value.trim() ? "Enter your phone number." : PHONE.test(phone.value.replace(/[\s()-]/g, "")) ? "" : "Enter a Nigerian mobile number, like 0803 123 4567."),
    title: () => (!title.value.trim() ? "Add a display title." : CONTACT.test(title.value) || named() ? hints.title() : ""),
  };
  const fields = { name, phone, title };
  const mark = (k, text) => {
    const hint = $(`#pf-${k}-hint`);
    if (text) fields[k].setAttribute("aria-invalid", "true");
    else fields[k].removeAttribute("aria-invalid");
    hint.classList.toggle("is-error", !!text);
    hint.textContent = text || hints[k]();
  };
  Object.keys(fields).forEach((k) => fields[k].addEventListener("input", () => {
    if (fields[k].hasAttribute("aria-invalid")) mark(k, checks[k]());
    else if (k === "name") mark("name", "");
    if (k === "name" && !now.photo) drawPicture("photo");
  }));
  mark("name", "");

  /* ---------- save ---------- */
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (saveBtn.classList.contains("is-busy")) return;
    const wrong = Object.keys(fields).filter((k) => { const t = checks[k](); mark(k, t); return t; });
    if (wrong.length) {
      fields[wrong[0]].focus();
      shake(fields[wrong[0]]);
      return;
    }
    const rows = [...rowsEl.querySelectorAll(".bz-pf__row")];
    const read = (li) => ({ name: li.querySelector(".bz-pf__svc").value.trim(), price: li.querySelector(".bz-pf__price input").value.trim() });
    const nameless = rows.find((li) => !read(li).name && read(li).price);
    if (nameless) {
      const input = nameless.querySelector(".bz-pf__svc");
      input.setAttribute("aria-invalid", "true");
      input.focus();
      shake(input);
      return;
    }
    rows.filter((li) => !read(li).name).forEach((li) => li.remove());
    const t = title.value.trim();
    const titleChanged = t !== profile.title;
    saveBtn.classList.add("is-busy");
    setTimeout(() => {
      Object.assign(profile, {
        name: name.value.trim().replace(/\s+/g, " "), phone: phone.value.trim(), title: t, about: about.value.trim(),
        services: rows.map(read).filter((s) => s.name), photo: now.photo, logo: now.logo, cover: now.cover, work: [...now.work],
      });
      const kept = saveProfile(profile);
      saveBtn.classList.remove("is-busy");
      if (!kept) return toast({ title: "Changes not saved", text: "There are too many photos for this browser. Remove some and save again." });
      snapshot = state();
      renderMe();
      const live = stage() === "active";
      const who = profile.care ? "Families" : "Customers";
      toast({
        title: "Changes saved",
        text: titleChanged ? "Changes to your display title are checked before they go live." : live ? `${who} see the changes on your profile now.` : "Your profile is one step closer to ready.",
      });
    }, 600);
  });

  /* ---------- leaving with unsaved edits (Cancel, Back) ---------- */
  function state() {
    const rows = [...rowsEl.querySelectorAll(".bz-pf__row")].map((li) => [li.querySelector(".bz-pf__svc").value.trim(), li.querySelector(".bz-pf__price input").value.trim()]);
    return JSON.stringify([name.value.trim(), phone.value.trim(), title.value.trim(), about.value.trim(), rows.filter((r) => r[0] || r[1]), now]);
  }
  let snapshot = state();
  const discard = document.getElementById("discard-dialog");
  let opener = null;
  document.querySelectorAll(".bz-pf [data-cancel], .bz-top .bz-back").forEach((a) =>
    a.addEventListener("click", (e) => {
      if (state() === snapshot) return;
      e.preventDefault();
      opener = a;
      discard.querySelector("[data-discard]").href = a.href;
      riseOpen(discard);
      discard.querySelector("[data-autofocus]").focus();
    })
  );
  const keep = () => fadeClose(discard, () => opener?.focus());
  discard.querySelector("[data-keep]").addEventListener("click", keep);
  discard.addEventListener("cancel", (e) => { e.preventDefault(); keep(); });
  discard.addEventListener("click", (e) => { if (e.target === discard) keep(); });

  if (!reduce()) gsap.from(form, { autoAlpha: 0, y: 10, duration: 0.45, ease: "power2.out", clearProps: "all" });

  /* from the dashboard's checklist: straight to that part */
  const part = location.hash && form.querySelector(`[data-part="${CSS.escape(location.hash.slice(1))}"]`);
  if (part) {
    part.scrollIntoView({ block: "center" });
    (part.dataset.part === "prices" ? part.querySelector(".bz-pf__price input") : part.querySelector("input, button"))?.focus({ preventScroll: true });
  }

  const at = stage() === "new" ? "new" : now.photo || now.logo || now.cover ? "full" : "bare";
  previewPicker([["Edit profile", [["full", "J13-17 · Edit profile"], ["bare", "J13-17a · No photo, logo or cover"], ["new", "New contractor, not set up yet"]]]], at,
    (k) => (location.href = `/business/profile.html?${k}`), "bz-picker");
}
