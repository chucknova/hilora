/**
 * J13-02 to J13-05 — the contractor application.
 *
 * "What do you do?" comes first (J13-02a) and decides the rest: a business
 * (J13-02/03), a nanny (J13-02b/03a), and in step 3 a licence (J13-04) or ID and
 * two references (J13-04a). application.js says which service needs what; parts
 * of the page marked data-for follow it, and hidden parts are never checked.
 *
 * Submitting step 3 opens the J13-05 dialog and marks the application "in
 * review" for the dashboard. ?fix is J13-04b: only step 3, with Hilora's message;
 * something has to change before it can go back, and J13-05a follows.
 *
 * Fields start empty. "Other" and "Add other places" open a text pill, so a
 * contractor can add as many of their own as they need. Everything is saved to
 * this browser as you go ("Progress saved"); documents keep only their name.
 * ?step=2|3 opens a step. ?sample=electrician|nanny fills in the Figma sample
 * for the "Preview state" picker (&sent opens the dialog).
 * A required field left empty gets a red outline and a small shake; the design
 * has no error copy, so none is shown.
 */
import { gsap } from "gsap";
import { store } from "./store.js";
import { softClose } from "./dialogs.js";
import { DRAFT, DRAFT_VERSION, PHOTO, SAMPLES, SERVICES, decision, emailOf, savedDraft } from "./application.js";
import { previewPicker } from "../market/preview.js";

/* [a business, a nanny]; the first list is for before a service is picked */
const START = { title1: "Tell us about your work", sub1: "Your answer decides what we ask next." };
const COPY = {
  panel: ["Get quote requests from customers near you", "Get quote requests from families near you"],
  step1: ["Business and service", "About you"], step2: ["Service area and badges", "Area and hours"],
  step2sub: ["Areas, badges and hours", "Areas, pay and hours"], step3sub: ["Licence, or ID and references", "ID and references"],
  title1: ["Tell us about your business", "Tell us about yourself"],
  sub1: ["Your business name and phone number stay hidden until you accept a booking.", "Families get your phone number only after you accept their booking."],
  who: ["Customers", "Families"], services: ["Which services do you offer? (Pick all that apply)", "What can you help with? (Pick all that apply)"],
  see: ["What should customers see?", "What should families see?"], terms: [" and confirm I’m authorised to list this business.", "."],
  opens: ["I open by", "I start at"], closes: ["I close by", "I finish at"], refs: ["Two customers you’ve worked for", "Two families you’ve worked for"],
};
const ID_LABEL = { "NIN slip": "NIN", "Voter’s card": "Card number", "Driver’s licence": "Licence number", "International passport": "Passport number" };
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

  const params = new URLSearchParams(location.search);
  const sample = params.get("sample");
  if (sample) {
    store.remove(PHOTO);
    if (SAMPLES[sample]) store.setJSON(DRAFT, { v: DRAFT_VERSION, step: 1, ...SAMPLES[sample] });
    else store.remove(DRAFT);
  }
  const fixing = params.has("fix");
  fillOptions(form);
  const entries = setupEntries(form, () => saveSoon());
  /* "Fix and resubmit" from a dashboard preview, with nothing sent yet: the sample */
  let draft = savedDraft();
  if (fixing && !draft?.fields?.trade) draft = { v: DRAFT_VERSION, step: 3, ...SAMPLES.electrician };
  const files = {};
  const trade = form.elements.trade;
  if (draft?.fields?.trade in SERVICES) trade.value = draft.fields.trade;
  followService();
  if (draft) restore(form, draft);
  syncFilled(form);
  const hours = form.querySelector("[data-hours]");
  const anyDay = () => !!form.querySelector('[data-chip="days"][aria-pressed="true"]');
  hours.hidden = !anyDay();
  const asked = Number(params.get("step"));
  let picker;
  let step = fixing ? 3 : !trade.value ? 1 : asked >= 1 && asked <= 3 ? asked : draft?.step || 1;

  /* ---------- the answer to "What do you do?" sets the rest of the form ---------- */
  function followService() {
    const s = SERVICES[trade.value];
    const care = !!s?.care;
    const on = { chosen: !!s, biz: !care, care, licence: !!s?.licence, id: !!s && !s.licence };
    form.querySelectorAll("[data-for]").forEach((el) => (el.hidden = !on[el.dataset.for]));
    document.querySelectorAll("[data-copy]").forEach((el) => {
      const k = el.dataset.copy;
      if (k === "nameHint") return void (el.textContent = `Use the name on your ${s?.licence ? s.licence.name.split(" ").pop() : "ID"}.`);
      el.textContent = (!s && START[k]) || COPY[k][care ? 1 : 0];
    });
    document.querySelectorAll("[data-email]").forEach((el) => (el.textContent = emailOf(trade.value)));
    /* the services on offer; your own written-in ones stay */
    const picks = form.querySelector("[data-picks]");
    picks.querySelectorAll('[data-chip="services"]:not([data-custom])').forEach((c) => c.remove());
    picks.insertAdjacentHTML("afterbegin", (s?.picks || []).map((p) => `<button type="button" class="bz-chip" aria-pressed="false" data-chip="services">${CHECK}${p}</button>`).join(""));

    const fix = decision(trade.value);
    const doc = s?.licence?.name;
    form.querySelector("[data-check-title]").textContent = fixing ? fix.title : doc ? `Upload your ${doc}` : "Add your ID and references";
    form.querySelector("[data-check-sub]").textContent = fixing ? fix.problem : doc ? `${s.licence.why}, so we check your ${doc.split(" ").pop()} before your profile goes live.` : "You don’t need a licence. We check these before your profile goes live.";
    form.querySelector("[data-fix-message]").textContent = fix.message;
    form.querySelectorAll("[data-doc]").forEach((el) => (el.textContent = doc?.endsWith("certificate") ? "Certificate" : "Licence"));
  }
  trade.addEventListener("change", () => {
    const rest = form.querySelector("[data-rest]");
    const first = rest.hidden;
    followService();
    showName();
    if (!reduce() && !rest.hidden) gsap.fromTo(rest.children, { autoAlpha: 0, y: first ? 14 : 6 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.05, ease: "power2.out", clearProps: "all" });
  });

  /* "Customers see “Adekunle O.”" follows the name being typed */
  function showName() {
    const [a, ...b] = form.elements.fullName.value.trim().split(/\s+/);
    const last = b[b.length - 1];
    form.querySelector("[data-short-name]").textContent = a ? (last ? `${a} ${last[0].toUpperCase()}.` : a) : SERVICES[trade.value]?.care ? "Blessing E." : "Adekunle O.";
  }
  form.elements.fullName.addEventListener("input", showName);
  showName();

  /* the ID number is called what it's called on that ID */
  const nameId = () => (form.querySelector("[data-id-label]").textContent = ID_LABEL[form.elements.idType.value] || "ID number");
  form.elements.idType.addEventListener("change", nameId);
  nameId();

  /* a nanny needs a price for each way of working they picked */
  const priceLiving = () => {
    const on = (v) => form.querySelector(`[name="living"][value="${v}"]`).checked;
    form.elements.dayRate.required = on("out");
    form.elements.liveRate.required = on("in");
  };
  form.querySelectorAll('[name="living"]').forEach((b) => b.addEventListener("change", priceLiving));
  priceLiving();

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
    next.textContent = fixing ? "Resubmit application" : n === 3 ? "Submit application" : "Continue";
    save();
    if (trade.value && !fixing) picker?.set(`sample=${trade.value === "Nanny" ? "nanny" : "electrician"}&step=${n}`);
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
    store.setJSON(DRAFT, collect(form, step, files));
  }
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      save();
      if (!reduce()) gsap.fromTo(saved, { opacity: 0.35 }, { opacity: 1, duration: 0.6, ease: "power1.out" });
    }, 400);
  }
  window.addEventListener("pagehide", save); // a reload right after typing keeps it too
  form.addEventListener("input", saveSoon);
  form.addEventListener("change", saveSoon);

  /* ---------- floating labels: up while focused or filled ---------- */
  const onField = (e) => {
    const box = e.target.closest?.(".bz-input");
    if (box) box.classList.toggle("is-filled", e.target.value !== "" || e.target.hasAttribute("data-keep-label"));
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

  /* ---------- photo of your face (a small copy is kept for the dashboard) ---------- */
  const preview = form.querySelector("[data-photo-preview]");
  const photoErr = form.querySelector("[data-photo-err]");
  const photoLabel = form.querySelector("[data-photo-label]");
  const keptPhoto = store.get(PHOTO);
  if (keptPhoto) {
    preview.src = keptPhoto;
    preview.hidden = false;
    photoLabel.textContent = "Change photo";
  }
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
      photoLabel.textContent = "Change photo";
      preview.onload = () => {
        const k = Math.max(240 / preview.naturalWidth, 240 / preview.naturalHeight);
        const c = Object.assign(document.createElement("canvas"), { width: 240, height: 240 });
        const [w, h] = [preview.naturalWidth * k, preview.naturalHeight * k];
        c.getContext("2d").drawImage(preview, (240 - w) / 2, (240 - h) / 2, w, h);
        store.set(PHOTO, c.toDataURL("image/jpeg", 0.8));
        preview.onload = null;
      };
      if (!reduce()) gsap.fromTo(preview, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" });
    })
  );

  /* ---------- documents: View / Replace (with an upload bar) ---------- */
  form.querySelectorAll("[data-file-row]").forEach((row) => {
    const key = row.dataset.fileRow;
    const q = (s) => row.querySelector(s);
    const err = row.nextElementSibling;
    const ok = q(".bz-file__ok");
    const view = q("[data-file-view]");
    let url = "";
    function fill(f) {
      files[key] = f;
      q("[data-file-name]").textContent = f.name;
      q("[data-file-size]").textContent = f.size;
      row.classList.remove("is-empty", "is-invalid");
      q("[data-file-label]").textContent = "Replace";
      view.hidden = !url && !f.sample; // after a reload the browser no longer has the file
    }
    if (draft?.files?.[key]) fill(draft.files[key]);
    q("[data-file]").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.stopPropagation();
      if (!file) return;
      if (!/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)) return say(err, "Upload it as a PDF, JPG or PNG.");
      if (file.size > 10 * 1048576) return say(err, `That file is ${(file.size / 1048576).toFixed(1)} MB. Upload one up to 10 MB.`);
      say(err, "");
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(file);
      fill({ name: file.name, size: file.size < 104858 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / 1048576).toFixed(1)} MB` });
      fixErr.hidden = true;
      saveSoon();
      if (reduce()) return;
      row.classList.add("is-uploading");
      gsap.set(ok, { autoAlpha: 0 });
      gsap.fromTo(q(".bz-file__bar i"), { scaleX: 0 }, {
        scaleX: 1, duration: 1.1, ease: "power1.inOut",
        onComplete: () => {
          row.classList.remove("is-uploading");
          ok.classList.remove("is-drawn");
          void ok.offsetWidth;
          ok.classList.add("is-drawn");
          gsap.to(ok, { autoAlpha: 1, duration: 0.3 });
        },
      });
    });
    view.addEventListener("click", () => window.open(url || sampleDocument(key), "_blank"));
  });

  /* a stand-in page for the sample PDFs, so View opens something */
  function sampleDocument(key) {
    const v = (n) => form.elements[n].value.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const [title, rows] = {
      licence: [SERVICES[trade.value].licence?.name || "Licence", [["Number", v("licNo")], ["Valid until", v("licDate")]]],
      id: [v("idType") || "ID", [[ID_LABEL[form.elements.idType.value] || "Number", v("idNo")]]],
      cert: ["Paediatric first aid certificate", [["Issued", "March 2025"]]],
    }[key];
    const html = `<!doctype html><meta charset="utf-8"><title>${files[key].name}</title><body style="margin:0;background:#eef0f5;font:17px/1.6 system-ui;color:#0d0d5e"><main style="max-width:620px;margin:40px auto;padding:56px;background:#fff;border:1px solid #c4cad6"><p style="margin:0;color:#575e6d">Sample document</p><h1 style="margin:8px 0 32px;font-size:28px">${title}</h1><dl style="display:grid;grid-template-columns:140px 1fr;gap:12px;margin:0"><dt>Name</dt><dd style="margin:0;font-weight:600">${v("fullName")}</dd>${rows.map(([a, b]) => `<dt>${a}</dt><dd style="margin:0;font-weight:600">${b}</dd>`).join("")}</dl></main></body>`;
    return URL.createObjectURL(new Blob([html], { type: "text/html" }));
  }

  /* J13-04b: only step 3, with the message from Hilora */
  const fixErr = form.querySelector("[data-fix-err]");
  const checksNow = () => JSON.stringify([...panes[2].querySelectorAll("input[name], select[name]")].map((i) => i.value).concat(Object.values(files).map((f) => f.name + f.size + !!f.sample)));
  const before = fixing ? checksNow() : "";
  if (fixing) {
    form.querySelector(".bz-progress").hidden = true;
    form.querySelector("[data-fix]").hidden = false;
    document.title = "Fix and resubmit · Hilora";
    panes[2].addEventListener("input", () => (fixErr.hidden = true));
  }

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
    /* parts for another service are hidden; a step being checked quietly is hidden itself */
    const list = (sel) => [...pane.querySelectorAll(sel)].filter((el) => {
      for (let p = el; p && p !== pane; p = p.parentElement) if (p.hidden) return false;
      return true;
    });
    const fields = list(".bz-input input[required], .bz-input select[required]");
    const groups = list("[data-required]");
    const boxes = list("[data-required-boxes]");
    const docs = list("[data-required-file]");
    const ticks = list(".bz-check input[required]");
    const picked = (g) => !!g.querySelector('[data-chip][aria-pressed="true"]');
    const boxed = (g) => !!g.querySelector("input:checked");
    if (quiet)
      return fields.every((i) => i.value.trim()) && groups.every(picked) && boxes.every(boxed) && !docs.some((r) => r.classList.contains("is-empty")) && ticks.every((b) => b.checked);
    fields.forEach((input) => {
      const ok = input.value.trim() !== "";
      input.closest(".bz-input").classList.toggle("is-invalid", !ok);
      if (ok) input.removeAttribute("aria-invalid");
      else input.setAttribute("aria-invalid", "true");
      if (!ok) bad.push(input.closest(".bz-input"));
    });
    boxes.forEach((group) => {
      group.classList.toggle("is-invalid", !boxed(group));
      if (!boxed(group)) bad.push(group.querySelector(".bz-options"));
    });
    groups.forEach((group) => {
      const ok = picked(group);
      group.classList.toggle("is-invalid", !ok);
      if (!ok) bad.push(group.querySelector(".bz-chips"));
    });
    docs.forEach((row) => {
      const ok = !row.classList.contains("is-empty");
      row.classList.toggle("is-invalid", !ok);
      if (!ok) bad.push(row);
    });
    ticks.forEach((box) => {
      box.closest(".bz-check").classList.toggle("is-invalid", !box.checked);
      if (!box.checked) bad.push(box.closest(".bz-check"));
    });
    if (bad.length) {
      bad.sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1));
      bad[0].scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" });
      (bad[0].querySelector("input, button") || bad[0]).focus({ preventScroll: true });
      if (!reduce()) gsap.fromTo(bad, { x: 0 }, { keyframes: { x: [-5, 5, -3, 3, 0] }, duration: 0.35, ease: "none", clearProps: "transform" });
    }
    return bad.length === 0;
  }

  /* ---------- footer bar ---------- */
  form.querySelector("[data-back]").addEventListener("click", () => {
    if (fixing) location.href = "/business/dashboard.html?state=declined";
    else if (step === 1) location.href = "/business/join.html";
    else show(step - 1, true);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (next.classList.contains("is-busy") || !check(panes[step - 1])) return;
    if (step < 3) return show(step + 1, true);
    if (fixing && checksNow() === before) {
      say(fixErr, "Nothing has changed yet. Correct the number or replace the document, then resubmit.");
      return fixErr.scrollIntoView({ block: "center" });
    }
    // a resubmit can open straight on step 3, so the earlier steps are checked too
    const gap = panes.slice(0, 2).findIndex((p) => !check(p, true));
    if (gap >= 0 && !fixing) {
      show(gap + 1, true);
      return void requestAnimationFrame(() => check(panes[gap]));
    }
    next.classList.add("is-busy");
    setTimeout(() => {
      next.classList.remove("is-busy");
      store.setJSON("hilora:biz", { status: "review", again: fixing });
      store.remove("hilora:biz-seen");
      save(); // kept, so "View application" and "Fix and resubmit" open the filled form
      openSent(dialog, fixing);
    }, reduce() ? 0 : 700);
  });

  show(step, false);
  if (params.has("sent")) {
    store.setJSON("hilora:biz", { status: "review", again: fixing });
    openSent(dialog, fixing);
  }

  /* prototype-only: every frame, filled in as in Figma */
  const at = (who, s) => `sample=${who}&step=${s}`;
  const now = !trade.value ? "sample=none" : `${trade.value === "Nanny" ? "sample=nanny" : "sample=electrician"}${fixing ? "&fix" : ""}${params.has("sent") ? "&sent" : fixing ? "" : `&step=${step}`}`;
  picker = previewPicker([
    ["Start", [["sample=none", "J13-02a Choose what you do"]]],
    ["Electrician", [[at("electrician", 1), "J13-02 Business and service"], [at("electrician", 2), "J13-03 Area and badges"], [at("electrician", 3), "J13-04 Licence"], ["sample=electrician&sent", "J13-05 In review"], ["sample=electrician&fix", "J13-04b Fix and resubmit"], ["sample=electrician&fix&sent", "J13-05a Resubmitted"]]],
    ["Nanny", [[at("nanny", 1), "J13-02b About you"], [at("nanny", 2), "J13-03a Area and hours"], [at("nanny", 3), "J13-04a ID and references"], ["sample=nanny&sent", "In review"], ["sample=nanny&fix", "Fix and resubmit"]]],
  ], now, (v) => (location.href = `/business/apply.html?${v}`), "bz-picker");
}

/* J13-05 (and J13-05a after a resubmit): the dialog rises in, then the timeline fills one stage at a time */
function openSent(dialog, again) {
  if (again)
    Object.entries({ title: "Thanks! We’re checking it again", step: "Changes sent", on: "Wed 25 Nov", due: "Due Fri 27 Nov" })
      .forEach(([k, v]) => (dialog.querySelector(`[data-sent="${k}"]`).textContent = v));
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
    const d = new Date(2026, 10, 20); // the prototype's today
    d.setDate(1);
    for (let i = 0; i < 72; i++, d.setMonth(d.getMonth() + 1)) {
      const label = d.toLocaleDateString("en-GB", { month: "long", year: "numeric" });
      sel.add(new Option(label, label));
    }
  });
}

/* ---------- draft: plain values, plus each document's name ---------- */
const boxKey = (b) => (b.value && b.value !== "on" ? `${b.name}:${b.value}` : b.name);
const label = (c) => c.textContent.trim();
function collect(form, step, files) {
  const fields = {};
  form.querySelectorAll("input[name]:not([type=file]):not([type=checkbox]), select[name]").forEach((el) => (fields[el.name] = el.value));
  const checks = [...form.querySelectorAll("input[type=checkbox]:checked")].map(boxKey);
  const chips = {};
  form.querySelectorAll('[data-chip][aria-pressed="true"]:not([data-custom])').forEach((c) => (chips[c.dataset.chip] ||= []).push(label(c)));
  const custom = {};
  form.querySelectorAll("[data-custom]").forEach((c) => (custom[c.dataset.chip] ||= []).push(c.dataset.label));
  return { v: DRAFT_VERSION, step, fields, checks, chips, custom, files };
}

function restore(form, d) {
  Object.entries(d.fields || {}).forEach(([name, v]) => {
    const el = form.elements[name];
    if (!el) return;
    if (el.options) {
      if ([...el.options].some((o) => o.value === v)) el.value = v;
    } else el.value = v;
  });
  form.querySelectorAll("input[type=checkbox]").forEach((b) => (b.checked = (d.checks || []).includes(boxKey(b))));
  Object.entries(d.custom || {}).forEach(([group, list]) => list.forEach((text) => addCustom(form, group, text)));
  form.querySelectorAll("[data-chip]:not([data-custom])").forEach((c) => c.setAttribute("aria-pressed", String((d.chips?.[c.dataset.chip] || []).includes(label(c)))));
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
    box.classList.toggle("is-filled", !!el && (el.value !== "" || el.hasAttribute("data-keep-label")));
  });
}
