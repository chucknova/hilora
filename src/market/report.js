/**
 * GET HELP AND REPORTS (J12-15, J12-10, J12-14a/b, J1, J3)
 *
 * One native <dialog> (partials/report-dialogs.html) with three steps:
 *   help        "How can we help?" — job problem or the contractor's behaviour
 *   job         Report a problem with the job (what went wrong, details, photos)
 *   contractor  Report the contractor (problem, what happened, optionally hold
 *               the payment while Hilora reviews)
 *
 * Booking page: "Need help" opens `help`; "Report a problem" opens `job`
 * directly (Back then returns to the chooser). Profile page: "Report this
 * contractor" opens `contractor` on its own (Back becomes Cancel, no booking
 * details, and a note that messages are attached).
 *
 * Validation: the details box needs a sentence (10+ characters); the error
 * shows under it and focus moves there. Sending calls the page's callback
 * (the booking page moves to "Problem reported"); without one, a toast
 * confirms ("Report sent").
 *
 * Motion: steps crossfade inside the dialog (opacity only, so focus can land).
 * Reduced motion: instant.
 */
import { gsap } from "gsap";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initReport({ context = "booking", data = {}, onJob, onContractor } = {}) {
  const dlg = document.querySelector(".rp");
  if (!dlg) return { openHelp() {}, openJob() {}, openContractor() {} };
  const steps = Object.fromEntries([...dlg.querySelectorAll("[data-step]")].map((s) => [s.dataset.step, s]));
  let current = "help";
  let entry = "help"; // where this visit started, so Back knows what to do

  // fill names and money, and show only this page's bits
  Object.entries(data).forEach(([k, v]) => {
    dlg.querySelectorAll(`[data-bind="${k}"]`).forEach((el) => (el.textContent = v));
    dlg.querySelectorAll(`[data-bind-src="${k}"]`).forEach((el) => (el.src = v));
  });
  dlg.querySelectorAll("[data-only]").forEach((el) => (el.hidden = el.dataset.only !== context));
  const cTitle = steps.contractor.querySelector(".rp__title");
  cTitle.textContent = cTitle.dataset[context === "profile" ? "titleProfile" : "titleBooking"];

  function show(name) {
    Object.entries(steps).forEach(([k, el]) => (el.hidden = k !== name));
    current = name;
    const title = steps[name].querySelector(".rp__title");
    if (!title.id) title.id = `rp-title-${name}`;
    dlg.setAttribute("aria-labelledby", title.id);
    // Back: to the chooser if we came from it, otherwise it closes (Cancel)
    const back = steps[name].querySelector("[data-back]");
    if (back) back.textContent = entry === "help" ? "Back" : "Cancel";
    if (dlg.open && !reduce) gsap.from(steps[name].children, { opacity: 0, y: 8, duration: 0.3, stagger: 0.05, ease: "power2.out", clearProps: "all" });
    const first = steps[name].querySelector("input:checked, textarea, input");
    (name === "help" ? first : steps[name].querySelector("textarea"))?.focus();
  }
  function open(name) {
    entry = name;
    Object.values(steps).forEach((f) => {
      f.reset();
      f.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
      f.querySelectorAll(".qr-photo").forEach((li) => li.remove());
    });
    dlg.showModal();
    show(name);
    if (!reduce) gsap.fromTo(dlg, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.3, ease: "power3.out", clearProps: "all" });
  }

  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target.closest(".rp__close, [data-close]")) return dlg.close();
    if (e.target.closest("[data-back]")) return entry === "help" ? show("help") : dlg.close();
  });

  // chooser → the right form
  steps.help.addEventListener("submit", (e) => {
    e.preventDefault();
    show(steps.help.about.value === "contractor" ? "contractor" : "job");
  });

  // both forms: the details box needs a sentence
  const valid = (form) => {
    const box = form.querySelector("textarea");
    const ok = box.value.trim().length >= 10;
    box.closest(".qr-field").classList.toggle("is-invalid", !ok);
    box.setAttribute("aria-invalid", String(!ok));
    if (!ok) box.focus();
    return ok;
  };
  steps.job.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!valid(steps.job)) return;
    dlg.close();
    onJob ? onJob(steps.job.querySelector("textarea").value.trim()) : toast("Problem reported. Hilora is reviewing it.");
  });
  steps.contractor.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!valid(steps.contractor)) return;
    const hold = steps.contractor.hold?.checked && context === "booking";
    dlg.close();
    onContractor ? onContractor({ hold }) : toast("Report sent. We’ll email you within 2 working days.");
  });

  // photos: small previews with remove (up to 6)
  const list = steps.job.querySelector(".qr-photos__list");
  const addWrap = list.querySelector(".qr-photos__add-wrap");
  const input = list.querySelector('input[type="file"]');
  input.addEventListener("change", () => {
    const room = 6 - list.querySelectorAll(".qr-photo").length;
    [...input.files].slice(0, room).forEach((file) => {
      const li = document.createElement("li");
      li.className = "qr-photo";
      const isImg = file.type.startsWith("image/");
      const url = isImg ? URL.createObjectURL(file) : "";
      li.innerHTML = `${isImg ? `<img src="${url}" alt="" />` : `<span class="rp-file">PDF</span>`}<button type="button" class="qr-photos__rm" aria-label="Remove ${file.name.replace(/"/g, "")}"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3L3 9" /></svg></button>`;
      li.querySelector("button").addEventListener("click", () => {
        if (url) URL.revokeObjectURL(url);
        li.remove();
        addWrap.hidden = false;
      });
      list.insertBefore(li, addWrap);
    });
    addWrap.hidden = list.querySelectorAll(".qr-photo").length >= 6;
    input.value = "";
  });

  const toastEl = document.querySelector(".rp-toast");
  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (toastEl.hidden = true), 3800);
  }

  return { openHelp: () => open("help"), openJob: () => open("job"), openContractor: () => open("contractor") };
}
