/**
 * S1 APPLY AND GET APPROVED (Figma section 6760:7513)
 *
 *   S1-01  choose account type    /business/join.html?as=scout ("Become a scout" leads here)
 *   S1-02  about you              /scout/apply.html
 *   S1-03  HR credentials         /scout/apply.html?step=2
 *   S1-04  references             /scout/apply.html?step=3
 *   S1-05  application in review  the dialog after "Submit application"
 *
 * The contractor application's layout and styles (business.css bz-apply), with
 * a smaller script. Fields start empty; what's typed is kept in the scout
 * account (key `draft`) so "Save and finish later" and "View application"
 * reopen it. Submitting sets status "review" and the sent date.
 */
import { loadAccount, saveAccount } from "./account.js";
import { TODAY } from "./data.js";
import { addPicker, showPicker, fmt, addWorkingDays, reduce } from "./shell.js";

const FRAMES = [
  ["s1-01", "S1-01 Choose account type · HR scout", "/business/join.html?as=scout"],
  ["s1-02", "S1-02 About you", "/scout/apply.html?step=1"],
  ["s1-03", "S1-03 HR credentials", "/scout/apply.html?step=2"],
  ["s1-04", "S1-04 References", "/scout/apply.html?step=3"],
  ["s1-05", "S1-05 Application in review", "/scout/apply.html?step=3&sent"],
];

export function initApply() {
  const form = document.getElementById("apply-form");
  const panes = [...form.querySelectorAll("[data-pane]")];
  const bars = [...form.querySelectorAll(".bz-progress__bar i")];
  const navSteps = [...document.querySelectorAll("[data-step-nav]")];
  const next = form.querySelector("[data-next]");
  const saved = form.querySelector(".bz-bar__saved");
  const dialog = document.getElementById("sent-dialog");
  const params = new URLSearchParams(location.search);
  const draft = loadAccount().draft || { fields: {}, files: {} };
  const asked = Number(params.get("step"));
  let step = asked >= 1 && asked <= 3 ? asked : draft.step || 1;

  /* ---------- restore the draft ---------- */
  Object.entries(draft.fields || {}).forEach(([name, value]) => {
    const el = form.elements[name];
    if (!el || el.type === "file") return;
    if (el.type === "checkbox") el.checked = !!value;
    else el.value = value;
  });
  form.querySelectorAll(".bz-input").forEach((box) => {
    const el = box.querySelector("input, select");
    box.classList.toggle("is-filled", !!el?.value);
  });

  function collect() {
    const fields = {};
    [...form.elements].forEach((el) => {
      if (!el.name || el.type === "file") return;
      fields[el.name] = el.type === "checkbox" ? el.checked : el.value;
    });
    return { step, fields, files: draft.files };
  }
  let timer;
  const save = () => saveAccount({ draft: collect() });
  const saveSoon = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      save();
      if (!reduce()) saved.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 600, easing: "ease-out" });
    }, 400);
  };
  form.addEventListener("input", saveSoon);
  form.addEventListener("change", saveSoon);
  document.querySelector("[data-save-later]").addEventListener("click", save);

  /* floating labels: up while focused or filled */
  const onField = (e) => {
    const box = e.target.closest?.(".bz-input");
    if (box) box.classList.toggle("is-filled", e.target.value !== "");
  };
  ["input", "change", "focusout"].forEach((t) => form.addEventListener(t, onField));

  /* ---------- steps ---------- */
  function show(n, animate) {
    const from = step;
    step = n;
    panes.forEach((p) => (p.hidden = Number(p.dataset.pane) !== n));
    form.querySelector("[data-step-num]").textContent = n;
    bars.forEach((b, i) => b.classList.toggle("is-on", i < n));
    navSteps.forEach((li, i) => {
      li.classList.toggle("is-done", i + 1 < n);
      li.classList.toggle("is-now", i + 1 === n);
      if (i + 1 === n) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    next.textContent = n === 3 ? "Submit application" : "Continue";
    save();
    if (!animate) return;
    window.scrollTo(0, 0);
    const pane = panes[n - 1];
    pane.querySelector(".bz-pane__title").focus({ preventScroll: true });
    if (reduce()) return;
    const dir = n > from ? 1 : -1;
    [...pane.children].forEach((el, i) =>
      el.animate([{ opacity: 0, transform: `translateY(${10 * dir}px)` }, { opacity: 1, transform: "none" }], { duration: 400, delay: i * 40, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards" })
    );
  }

  /* ---------- the two uploads: View / Replace ---------- */
  form.querySelectorAll("[data-file-row]").forEach((row) => {
    const name = row.dataset.fileRow;
    const err = row.nextElementSibling;
    let url = "";
    const fill = (fileName, size) => {
      row.querySelector("[data-file-name]").textContent = fileName;
      row.querySelector("[data-file-size]").textContent = size;
      row.querySelector("[data-file-label]").textContent = "Replace";
      row.classList.remove("is-empty", "is-invalid");
    };
    const kept = draft.files?.[name];
    if (kept) fill(kept.name, kept.size);
    row.querySelector("[data-file]").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const say = (t) => { err.textContent = t; err.hidden = !t; };
      if (!/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)) return say("Upload a PDF, JPG or PNG.");
      if (file.size > 10 * 1048576) return say(`That file is ${(file.size / 1048576).toFixed(1)} MB. Upload one up to 10 MB.`);
      say("");
      const size = `${Math.max(0.1, file.size / 1048576).toFixed(1)} MB`;
      fill(file.name, size);
      draft.files = { ...draft.files, [name]: { name: file.name, size } };
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(file);
      save();
      if (reduce()) return;
      row.classList.add("is-uploading");
      row.querySelector(".bz-file__bar i").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 1100, easing: "ease-in-out" })
        .finished.then(() => row.classList.remove("is-uploading"));
    });
    row.querySelector("[data-file-view]").addEventListener("click", (e) => {
      e.preventDefault();
      if (url) window.open(url, "_blank", "noopener");
    });
  });

  /* ---------- checks ---------- */
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  form.addEventListener("input", (e) => {
    e.target.closest(".is-invalid")?.classList.remove("is-invalid");
    e.target.removeAttribute?.("aria-invalid");
  });
  function check(pane, quiet) {
    const bad = [];
    pane.querySelectorAll(".bz-input input[required], .bz-input select[required]").forEach((input) => {
      const v = input.value.trim();
      const ok = input.type === "email" ? EMAIL.test(v) : v !== "";
      if (!quiet) {
        input.closest(".bz-input").classList.toggle("is-invalid", !ok);
        input.toggleAttribute("aria-invalid", !ok);
      }
      if (!ok) bad.push(input.closest(".bz-input"));
    });
    pane.querySelectorAll("[data-required-file]").forEach((row) => {
      const ok = !row.classList.contains("is-empty");
      if (!quiet) row.classList.toggle("is-invalid", !ok);
      if (!ok) bad.push(row);
    });
    pane.querySelectorAll(".bz-check input[required]").forEach((box) => {
      if (!quiet) box.closest(".bz-check").classList.toggle("is-invalid", !box.checked);
      if (!box.checked) bad.push(box.closest(".bz-check"));
    });
    if (bad.length && !quiet) {
      bad[0].scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" });
      (bad[0].querySelector("input, select, button") || bad[0]).focus({ preventScroll: true });
      if (!reduce()) bad.forEach((b) => b.animate([{ transform: "translateX(0)" }, { transform: "translateX(-5px)" }, { transform: "translateX(5px)" }, { transform: "translateX(-3px)" }, { transform: "translateX(0)" }], { duration: 350 }));
    }
    return bad.length === 0;
  }

  form.querySelector("[data-back]").addEventListener("click", () => {
    if (step === 1) location.href = "/business/join.html?as=scout";
    else show(step - 1, true);
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (next.classList.contains("is-busy") || !check(panes[step - 1])) return;
    if (step < 3) return show(step + 1, true);
    const gap = panes.slice(0, 2).findIndex((p) => !check(p, true));
    if (gap >= 0) {
      show(gap + 1, true);
      return void requestAnimationFrame(() => check(panes[gap]));
    }
    next.classList.add("is-busy");
    setTimeout(() => {
      next.classList.remove("is-busy");
      save();
      saveAccount({ status: "review", sent: TODAY, email: form.elements.email.value.trim(), referrals: [], checklist: { payout: false, rules: false }, welcomed: false, frame: "review" });
      openSent();
    }, reduce() ? 0 : 700);
  });

  /* S1-05: rises in; Esc or × closes it and focus goes back to the button */
  function openSent() {
    const acc = loadAccount();
    dialog.querySelector("[data-sent-email]").textContent = acc.email || "bisola@talentbridge.ng";
    dialog.querySelector("[data-sent-on]").textContent = fmt(acc.sent || TODAY);
    dialog.querySelector("[data-sent-due]").textContent = `due ${fmt(addWorkingDays(acc.sent || TODAY, 3))}`;
    dialog.showModal();
    dialog.querySelector("[data-autofocus]").focus();
    if (reduce()) return dialog.classList.add("is-filled");
    dialog.animate([{ opacity: 0, transform: "translateY(16px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,.8,.2,1)" });
    setTimeout(() => dialog.classList.add("is-filled"), 500);
  }
  dialog.addEventListener("close", () => next.focus());

  show(step, false);
  if (params.has("sent")) {
    if (!loadAccount().email) saveAccount({ status: "review", sent: TODAY });
    openSent();
  }
  if (showPicker()) addPicker(FRAMES, params.has("sent") ? "s1-05" : `s1-0${step + 1}`);
}
