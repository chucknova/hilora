/**
 * J13-02 to J13-05 — the contractor application.
 *
 * Panes: 1 (J13-02), 2 (J13-03), 3 (J13-04). Submitting step 3 opens the
 * J13-05 dialog and marks the application "in review" for the dashboard.
 * Fields start empty. "Other" and "Add other places" open a text pill, so a
 * contractor can add as many of their own services or places as they need.
 * Everything typed or picked is saved to
 * this browser as you go ("Progress saved"); "Save and finish later" keeps the
 * step too, so the application reopens where it was left. ?step=2|3 opens a
 * step directly ("Fix and resubmit" uses step 3).
 * A required field left empty gets a red outline and a small shake; the design
 * has no error copy, so none is shown.
 */
import { gsap } from "gsap";
import { store } from "./store.js";
import { softClose } from "./dialogs.js";

const DRAFT = "hilora:biz-draft";
const DRAFT_VERSION = 2; // drafts from before this held the old sample values
const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>';
const CROSS = '<svg class="bz-chip__x" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>';
const PLUS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" /></svg>';
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function initApply() {
  const form = document.getElementById("apply-form");
  const panes = [...form.querySelectorAll("[data-pane]")];
  const stepNum = form.querySelector("[data-step-num]");
  const bars = [...form.querySelectorAll(".bz-progress__bar i")];
  const navSteps = [...document.querySelectorAll("[data-step-nav]")];
  const next = form.querySelector("[data-next]");
  const saved = form.querySelector(".bz-bar__saved");
  const dialog = document.getElementById("sent-dialog");

  fillOptions(form);
  const entries = setupEntries(form, () => saveSoon());
  const stored = store.getJSON(DRAFT);
  const draft = stored?.v === DRAFT_VERSION ? stored : null;
  if (draft) restore(form, draft);
  syncFilled(form);
  const hours = form.querySelector("[data-hours]");
  const anyDay = () => !!form.querySelector('[data-chip="days"][aria-pressed="true"]');
  hours.hidden = !anyDay();
  const asked = Number(new URLSearchParams(location.search).get("step"));
  let step = asked >= 1 && asked <= 3 ? asked : draft?.step || 1;

  /* ---------- step switching ---------- */
  function show(n, animate) {
    const from = step;
    step = n;
    panes.forEach((p) => (p.hidden = Number(p.dataset.pane) !== n));
    stepNum.textContent = n;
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
    gsap.fromTo(
      pane.children,
      { autoAlpha: 0, y: 10 * dir },
      { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.04, ease: "power2.out", clearProps: "all" }
    );
    gsap.fromTo(navSteps[n - 1].querySelector(".bz-step__dot"), { scale: 0.6 }, { scale: 1, duration: 0.45, ease: "back.out(2.2)", clearProps: "transform" });
  }

  /* ---------- saving as you go ---------- */
  let saveTimer;
  function save() {
    store.setJSON(DRAFT, collect(form, step));
  }
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      save();
      if (!reduce()) gsap.fromTo(saved, { opacity: 0.35 }, { opacity: 1, duration: 0.6, ease: "power1.out" });
    }, 400);
  }
  form.addEventListener("input", saveSoon);
  form.addEventListener("change", saveSoon);

  /* ---------- floating labels: up while focused or filled ---------- */
  const onField = (e) => {
    const box = e.target.closest?.(".bz-input");
    if (box) box.classList.toggle("is-filled", e.target.value !== "");
  };
  form.addEventListener("input", onField);
  form.addEventListener("change", onField);
  form.addEventListener("focusout", onField);

  /* ---------- opening hours appear once a working day is picked ---------- */
  function toggleHours() {
    const show = anyDay();
    if (show === !hours.hidden) return;
    if (reduce()) return void (hours.hidden = !show);
    gsap.killTweensOf(hours);
    if (show) {
      hours.hidden = false;
      gsap.fromTo(hours, { height: 0, autoAlpha: 0, overflow: "hidden" }, { height: "auto", autoAlpha: 1, duration: 0.35, ease: "power2.out", clearProps: "all" });
      gsap.fromTo(hours.querySelectorAll(".bz-input"), { y: -6 }, { y: 0, duration: 0.35, stagger: 0.05, ease: "power2.out", clearProps: "transform" });
    } else {
      gsap.to(hours, { height: 0, autoAlpha: 0, overflow: "hidden", duration: 0.25, ease: "power2.in", onComplete: () => { hours.hidden = true; gsap.set(hours, { clearProps: "all" }); } });
    }
  }
  document.querySelector(".bz-panel__save").addEventListener("click", save);

  /* ---------- chips (a written-in chip is removed instead of unticked) ---------- */
  form.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]");
    if (!chip) return;
    if (chip.hasAttribute("data-custom")) {
      const trigger = form.querySelector(`[data-add="${chip.dataset.chip}"]`);
      chip.removeAttribute("data-chip"); // out of the draft and the checks straight away
      chip.removeAttribute("data-custom");
      chip.disabled = true;
      saveSoon();
      trigger.focus();
      if (reduce()) chip.remove();
      else gsap.to(chip, { scale: 0.85, autoAlpha: 0, duration: 0.18, ease: "power2.in", onComplete: () => chip.remove() });
      return;
    }
    chip.setAttribute("aria-pressed", chip.getAttribute("aria-pressed") === "true" ? "false" : "true");
    chip.closest("[data-required]")?.classList.remove("is-invalid");
    if (chip.dataset.chip === "days") toggleHours();
    saveSoon();
  });

  /* ---------- call-out fee keeps the ₦10,000 format ---------- */
  form.querySelectorAll("[data-money]").forEach((input) =>
    input.addEventListener("blur", () => {
      const n = input.value.replace(/\D/g, "");
      input.value = n ? `₦${Number(n).toLocaleString("en-NG")}` : "";
      input.closest(".bz-input").classList.toggle("is-filled", !!n);
      saveSoon();
    })
  );

  /* ---------- photo or logo ---------- */
  const preview = form.querySelector("[data-photo-preview]");
  const photoErr = form.querySelector("[data-photo-err]");
  const fileErr = form.querySelector("[data-file-err]");
  const MB5 = 5 * 1048576;
  const say = (el, text) => { el.textContent = text; el.hidden = !text; };
  form.querySelectorAll("[data-photo]").forEach((input) =>
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return;
      if (!/^image\/(jpeg|png)$/.test(file.type)) return say(photoErr, "That file isn't a JPG or PNG. Choose a photo in one of those formats.");
      if (file.size > MB5) return say(photoErr, `That photo is ${(file.size / 1048576).toFixed(1)} MB. Choose one up to 5 MB.`);
      say(photoErr, "");
      preview.src = URL.createObjectURL(file);
      preview.hidden = false;
      if (!reduce()) gsap.fromTo(preview, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" });
    })
  );

  /* ---------- licence document: View / Replace (with an upload bar) ---------- */
  const fileRow = form.querySelector(".bz-file");
  const fileName = form.querySelector("[data-file-name]");
  const fileSize = form.querySelector("[data-file-size]");
  const fileOk = form.querySelector(".bz-file__ok");
  const fileLabel = form.querySelector("[data-file-label]");
  const fileBar = form.querySelector(".bz-file__bar i");
  let fileUrl = "";
  form.querySelector("[data-file]").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)) return say(fileErr, "Upload your licence as a PDF, JPG or PNG.");
    if (file.size > 10 * 1048576) return say(fileErr, `That file is ${(file.size / 1048576).toFixed(1)} MB. Upload one up to 10 MB.`);
    say(fileErr, "");
    fileName.textContent = file.name;
    fileSize.textContent = `${(file.size / 1048576).toFixed(1)} MB`;
    fileRow.classList.remove("is-empty", "is-invalid");
    fileLabel.textContent = "Replace";
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = URL.createObjectURL(file);
    if (reduce()) return;
    fileRow.classList.add("is-uploading");
    gsap.set(fileOk, { autoAlpha: 0 });
    gsap.fromTo(fileBar, { scaleX: 0 }, {
      scaleX: 1, duration: 1.1, ease: "power1.inOut",
      onComplete: () => {
        fileRow.classList.remove("is-uploading");
        fileOk.classList.remove("is-drawn");
        void fileOk.offsetWidth;
        fileOk.classList.add("is-drawn");
        gsap.to(fileOk, { autoAlpha: 1, duration: 0.3 });
      },
    });
  });
  form.querySelector("[data-file-view]").addEventListener("click", (e) => {
    e.preventDefault();
    if (fileUrl) window.open(fileUrl, "_blank", "noopener");
  });

  /* ---------- checks ---------- */
  const clear = (e) => {
    e.target.closest(".is-invalid")?.classList.remove("is-invalid");
    if (e.target.matches?.("[aria-invalid]")) e.target.removeAttribute("aria-invalid");
  };
  form.addEventListener("input", clear);
  form.addEventListener("change", clear);

  /* quiet: report only, so submit can find an earlier step that's incomplete */
  function check(pane, quiet = false) {
    const bad = [];
    entries.forEach((commit) => commit());
    if (quiet) {
      const inside = (el) => { const h = el.closest("[hidden]"); return !h || h === pane; };
      return ![...pane.querySelectorAll(".bz-input input[required], .bz-input select[required]")].some((i) => inside(i) && i.value.trim() === "")
        && ![...pane.querySelectorAll("[data-required]")].some((g) => !g.querySelector('[data-chip][aria-pressed="true"]'))
        && ![...pane.querySelectorAll("[data-required-file]")].some((r) => r.classList.contains("is-empty"))
        && ![...pane.querySelectorAll(".bz-check input[required]")].some((b) => !b.checked);
    }
    pane.querySelectorAll(".bz-input input[required], .bz-input select[required]").forEach((input) => {
      if (input.closest("[hidden]")) return;
      const ok = input.value.trim() !== "";
      input.closest(".bz-input").classList.toggle("is-invalid", !ok);
      if (ok) input.removeAttribute("aria-invalid");
      else input.setAttribute("aria-invalid", "true");
      if (!ok) bad.push(input.closest(".bz-input"));
    });
    pane.querySelectorAll("[data-required]").forEach((group) => {
      const ok = !!group.querySelector('[data-chip][aria-pressed="true"]');
      group.classList.toggle("is-invalid", !ok);
      if (!ok) bad.push(group.querySelector(".bz-chips"));
    });
    pane.querySelectorAll("[data-required-file]").forEach((row) => {
      const ok = !row.classList.contains("is-empty");
      row.classList.toggle("is-invalid", !ok);
      if (!ok) bad.push(row);
    });
    pane.querySelectorAll(".bz-check input[required]").forEach((box) => {
      box.closest(".bz-check").classList.toggle("is-invalid", !box.checked);
      if (!box.checked) bad.push(box.closest(".bz-check"));
    });
    if (bad.length) {
      bad[0].scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" });
      (bad[0].querySelector("input, button") || bad[0]).focus({ preventScroll: true });
      if (!reduce()) gsap.fromTo(bad, { x: 0 }, { keyframes: { x: [-5, 5, -3, 3, 0] }, duration: 0.35, ease: "none", clearProps: "transform" });
    }
    return bad.length === 0;
  }

  /* ---------- footer bar ---------- */
  form.querySelector("[data-back]").addEventListener("click", () => {
    if (step === 1) location.href = "/business/join.html";
    else show(step - 1, true);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (next.classList.contains("is-busy") || !check(panes[step - 1])) return;
    if (step < 3) return show(step + 1, true);
    // a resubmit can open straight on step 3, so the earlier steps are checked too
    const gap = panes.slice(0, 2).findIndex((p) => !check(p, true));
    if (gap >= 0) {
      show(gap + 1, true);
      return void requestAnimationFrame(() => check(panes[gap]));
    }
    next.classList.add("is-busy");
    setTimeout(() => {
      next.classList.remove("is-busy");
      store.setJSON("hilora:biz", { status: "review" });
      store.remove("hilora:biz-seen");
      save(); // kept, so "View application" and "Fix and resubmit" open the filled form
      openSent(dialog);
    }, reduce() ? 0 : 700);
  });

  show(step, false);
}

/* J13-05: the dialog rises in, then the timeline fills one stage at a time */
function openSent(dialog) {
  softClose(dialog);
  dialog.showModal();
  if (reduce()) return dialog.classList.add("is-filled");
  const dots = dialog.querySelectorAll(".bz-timeline__dot");
  gsap.timeline()
    .fromTo(dialog, { opacity: 0, y: 16, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out", clearProps: "transform" })
    .fromTo(dialog.querySelector(".bz-modal__art"), { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.8)" }, "-=0.2")
    .fromTo(dots, { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, stagger: 0.25, ease: "back.out(2.4)" }, "-=0.2")
    .add(() => dialog.classList.add("is-filled"), "-=0.45");
}

/* ---------- option lists for the dropdowns ---------- */
function fillOptions(form) {
  form.querySelectorAll("select[data-times]").forEach((sel) => {
    sel.add(new Option("", "", true, true));
    for (let h = 5; h <= 23; h++) {
      const label = `${h % 12 || 12}:00${h < 12 ? "am" : "pm"}`;
      sel.add(new Option(label, label));
    }
  });
  form.querySelectorAll("select[data-months]").forEach((sel) => {
    sel.add(new Option("", "", true, true));
    const d = new Date();
    d.setDate(1);
    for (let i = 0; i < 72; i++, d.setMonth(d.getMonth() + 1)) {
      const label = d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
      sel.add(new Option(label, label));
    }
  });
}

/* ---------- draft: plain values only (files stay in this page) ---------- */
function collect(form, step) {
  const fields = {};
  form.querySelectorAll("input[name]:not([type=file]):not([type=checkbox]), select[name]").forEach((el) => (fields[el.name] = el.value));
  const checks = {};
  form.querySelectorAll("input[type=checkbox]").forEach((el, i) => (checks[i] = el.checked));
  const chips = [...form.querySelectorAll("[data-chip]:not([data-custom])")].map((c) => c.getAttribute("aria-pressed") === "true");
  const custom = {};
  form.querySelectorAll("[data-custom]").forEach((c) => (custom[c.dataset.chip] ||= []).push(c.dataset.label));
  return { v: DRAFT_VERSION, step, fields, checks, chips, custom };
}

function restore(form, d) {
  Object.entries(d.fields || {}).forEach(([name, v]) => {
    const el = form.elements[name];
    if (!el) return;
    if (el.options) {
      if ([...el.options].some((o) => o.value === v)) el.value = v;
    } else el.value = v;
  });
  const boxes = form.querySelectorAll("input[type=checkbox]");
  Object.entries(d.checks || {}).forEach(([i, on]) => boxes[i] && (boxes[i].checked = on));
  Object.entries(d.custom || {}).forEach(([group, list]) => list.forEach((text) => addCustom(form, group, text)));
  const chips = form.querySelectorAll("[data-chip]:not([data-custom])");
  (d.chips || []).forEach((on, i) => chips[i]?.setAttribute("aria-pressed", on ? "true" : "false"));
}

/* ---------- "Other" / "Add other places": type an entry, Enter or + adds it ---------- */
function setupEntries(form, changed) {
  return [...form.querySelectorAll("[data-add]")].map((trigger) => {
    const group = trigger.dataset.add;
    const entry = document.createElement("span");
    entry.className = "bz-entry";
    entry.hidden = true;
    entry.innerHTML = `<input type="text" maxlength="40" autocomplete="off" /><button type="button" class="bz-entry__add" aria-label="Add">${PLUS}</button>`;
    const input = entry.querySelector("input");
    const add = entry.querySelector("button");
    input.setAttribute("aria-label", trigger.textContent.trim());
    trigger.before(entry);

    const commit = () => {
      const text = input.value.trim().replace(/\s+/g, " ");
      input.value = "";
      if (!text) return;
      addCustom(form, group, text, true);
      trigger.closest("[data-required]")?.classList.remove("is-invalid");
      changed();
    };
    const close = () => {
      entry.hidden = true;
      trigger.hidden = false;
    };
    trigger.addEventListener("click", () => {
      trigger.hidden = true;
      entry.hidden = false;
      input.focus();
      if (!reduce()) gsap.fromTo(entry, { scale: 0.92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25, ease: "power2.out", clearProps: "all" });
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        input.value = "";
        close();
        trigger.focus();
      }
    });
    add.addEventListener("mousedown", (e) => e.preventDefault()); // keep typing focus
    add.addEventListener("click", () => {
      commit();
      input.focus();
    });
    input.addEventListener("blur", () => {
      commit();
      close();
    });
    return commit;
  });
}

function addCustom(form, group, text, animate) {
  const trigger = form.querySelector(`[data-add="${group}"]`);
  const chips = trigger.closest(".bz-chips");
  const same = [...chips.querySelectorAll("[data-chip]")].find((c) => (c.dataset.label || c.textContent).trim().toLowerCase() === text.toLowerCase());
  if (same) {
    same.setAttribute("aria-pressed", "true");
    if (animate && !reduce()) gsap.fromTo(same, { scale: 1.06 }, { scale: 1, duration: 0.3, ease: "power2.out", clearProps: "transform" });
    return;
  }
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "bz-chip bz-chip--custom";
  chip.dataset.chip = group;
  chip.dataset.custom = "";
  chip.dataset.label = text;
  chip.setAttribute("aria-pressed", "true");
  chip.setAttribute("aria-label", `${text}, remove`);
  chip.innerHTML = CHECK;
  chip.append(text);
  chip.insertAdjacentHTML("beforeend", CROSS);
  const entry = trigger.previousElementSibling?.classList.contains("bz-entry") ? trigger.previousElementSibling : trigger;
  entry.before(chip);
  if (animate && !reduce()) gsap.fromTo(chip, { scale: 0.85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.3, ease: "back.out(2)", clearProps: "all" });
}

function syncFilled(form) {
  form.querySelectorAll(".bz-input").forEach((box) => {
    const el = box.querySelector("input, select");
    box.classList.toggle("is-filled", !!el && el.value !== "");
  });
}
