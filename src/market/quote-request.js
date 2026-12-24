/**
 * REQUEST A QUOTE (J12-03, 03a to 03d) — one <dialog>, four steps
 *
 *   describe → sign in (only if signed out) → confirm phone (only if not yet
 *   confirmed) → request sent
 *
 * Nannies get their own first step, "care" (J12-03d): ages, live-in or not,
 * days, hours and start. Nothing is picked for you in either form.
 * A sent request is kept in `hilora:requests`, so My job bookings lists it.
 *
 * Opened from the quote tray's send button on the results page. The dialog
 * is a native <dialog> (focus stays inside, Esc closes, page behind is inert).
 *
 * Motion: between steps the dialog box resizes to the next step's size
 * (FLIP: measure, swap, tween from the old size) while the new step's content
 * rises in. On "sent" the tick draws itself and each contractor row slides in.
 * Fades use opacity only (never visibility), so focus can move into a step
 * while it animates in. Reduced motion: steps swap instantly.
 *
 * Prototype state (sessionStorage, this tab only): `hilora:signed-in` and
 * `hilora:phone-ok`. Any email + password signs in; any 6 digits confirm.
 */
import { gsap } from "gsap";
import { initLocate } from "./locate.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = {
  get: (k) => { try { return sessionStorage.getItem(k) === "1"; } catch { return false; } },
  set: (k) => { try { sessionStorage.setItem(k, "1"); } catch {} },
};

/** Requests sent in this tab, newest first (jobs.js shows them). */
export function sentRequests() {
  try { return JSON.parse(sessionStorage.getItem("hilora:requests")) || []; } catch { return []; }
}
export function saveRequests(list) {
  try { sessionStorage.setItem("hilora:requests", JSON.stringify(list)); } catch {}
}
// the first sentence of the description, cut at a whole word
function shortTitle(text) {
  const first = text.trim().split(/(?<=[.!?])\s|\n/)[0].replace(/[.\s]+$/, "") || "Quote request";
  if (first.length <= 60) return first[0].toUpperCase() + first.slice(1);
  const cut = first.slice(0, 60).replace(/\s+\S*$/, "");
  return `${cut[0].toUpperCase()}${cut.slice(1)}…`;
}

export function initQuoteRequest({ getPicked, onSent, noun = (n) => (n === 1 ? "electrician" : "electricians") }) {
  const dialog = document.querySelector(".qr");
  if (!dialog) return { open() {} };
  const box = dialog.querySelector(".qr__box");
  const steps = Object.fromEntries([...dialog.querySelectorAll("[data-step]")].map((s) => [s.dataset.step, s]));
  let first = "describe"; // or "care" when nannies are asked
  let sent = false;

  const people = () => getPicked();
  const countText = (n) => `${n} ${noun(n)}`;
  const faces = (list) => list.map((p) => `<img src="${p.photo}" alt="" />`).join("");

  /* ---------- open / close ---------- */
  function open() {
    const list = people();
    if (!list.length) return;
    sent = false;
    first = list.every((p) => p.trade === "nanny") ? "care" : "describe";
    show(first, { instant: true });
    steps[first].querySelector(".qr__cta-label").textContent =
      list.length === 1 ? "Send quote request" : `Send quote request to all ${list.length}`;
    dialog.querySelectorAll(".qr__faces").forEach((el) => (el.innerHTML = faces(list)));
    dialog.querySelectorAll("[data-count-text]").forEach((el) => (el.textContent = countText(list.length)));
    const n = list.length;
    dialog.querySelectorAll("[data-count-people]").forEach((el) => (el.textContent = n === 1 ? (first === "care" ? "nanny" : "contractor") : first === "care" ? countText(n) : `${n} contractors`));
    dialog.showModal();
    forms[first].area.prefillIfAllowed();
    if (!reduce) gsap.fromTo(box, { y: 24, opacity: 0, scale: 0.98 }, { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: "power3.out", clearProps: "all" });
    steps[first].querySelector("input, textarea").focus();
  }
  dialog.querySelector(".qr__close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => e.target === dialog && dialog.close()); // backdrop
  dialog.addEventListener("close", () => {
    stopTimer();
    if (sent) {
      Object.values(forms).forEach((f) => f.clear());
      clearPhotos();
    }
  });

  /* ---------- step change, with the box resizing ---------- */
  function show(name, { instant = false } = {}) {
    const from = box.getBoundingClientRect();
    Object.entries(steps).forEach(([k, el]) => (el.hidden = k !== name));
    dialog.dataset.size = name === "signin" ? "narrow" : "";
    dialog.setAttribute("aria-labelledby", ""); // re-pointed below
    const title = steps[name].querySelector(".qr__title");
    if (!title.id) title.id = `qr-title-${name}`;
    dialog.setAttribute("aria-labelledby", title.id);
    if (instant || reduce || !dialog.open) return;
    const to = box.getBoundingClientRect();
    gsap.fromTo(dialog, { width: from.width }, { width: to.width, duration: 0.45, ease: "power3.inOut", clearProps: "width" });
    gsap.fromTo(box, { height: from.height }, { height: to.height, duration: 0.45, ease: "power3.inOut", clearProps: "height" });
    gsap.from(steps[name].children, { y: 12, opacity: 0, duration: 0.45, stagger: 0.04, delay: 0.12, ease: "power2.out", clearProps: "all" });
  }
  const next = () => {
    if (!store.get("hilora:signed-in")) return show("signin"), focusFirst("signin");
    if (!store.get("hilora:phone-ok")) return show("phone"), startPhone();
    finish();
  };
  const focusFirst = (name) => steps[name].querySelector("input, textarea, button:not(.qr__close)")?.focus();

  /* ---------- 1 · describe the job, or the childcare ---------- */
  const TODAY = "2026-11-20"; // Fri 20 Nov 2026 in this prototype
  const forms = {
    describe: setupForm(steps.describe, { job: 10, area: 2, street: 2 }),
    care: setupForm(steps.care, { ages: 1, days: 2, hours: 2, area: 2, street: 2 }),
  };

  /* `needs`: the text fields that must be filled, with their shortest answer.
     Radio groups must have a choice; "dates" shows one or two date fields. */
  function setupForm(form, needs) {
    const area = initLocate(form.querySelector("[data-area]"));
    const datesRow = form.querySelector(".qr-when__dates");
    const datesErr = form.querySelector("[data-dates-err]");
    const { from, to } = form.elements; // the childcare form only has a start date
    const dates = [from, to].filter(Boolean);
    const groups = [...form.querySelectorAll("[data-pick-err]")];

    const mark = (field, bad) => {
      field.closest(".qr-field").classList.toggle("is-invalid", bad);
      field.setAttribute("aria-invalid", String(bad));
    };
    const checkText = (field) => {
      const ok = field.value.trim().length >= needs[field.name];
      mark(field, !ok);
      return ok;
    };
    const checkPick = (err) => (err.hidden = !!form.elements[err.dataset.pickErr].value);
    function checkDates() {
      if (form.elements.when.value !== "dates") return (datesErr.hidden = true);
      const early = from.value && from.value < TODAY;
      const swapped = to && from.value && to.value && to.value < from.value;
      const msg = dates.some((f) => !f.value) ? (to ? "Pick both dates, or choose another option." : "Pick a start date, or choose another option.")
        : early ? `The ${to ? "first" : "start"} date can’t be in the past.`
        : swapped ? "The last date has to be on or after the first."
        : "";
      dates.forEach((f) => mark(f, !!msg && (!f.value || (f === from && !!early) || (f === to && !!swapped))));
      datesErr.textContent = msg;
      datesErr.hidden = !msg;
      return !msg;
    }

    // once something has shown an error, it re-checks as you change it
    Object.keys(needs).forEach((name) => {
      const field = form.elements[name];
      field.addEventListener("input", () => field.getAttribute("aria-invalid") === "true" && checkText(field));
    });
    dates.forEach((f) => f.addEventListener("change", () => datesErr.hidden || checkDates()));
    form.addEventListener("change", (e) => {
      if (e.target.type !== "radio") return;
      groups.forEach((g) => g.hidden || checkPick(g));
      if (e.target.name !== "when") return;
      datesRow.hidden = e.target.value !== "dates";
      if (!datesErr.hidden) checkDates();
      if (!datesRow.hidden && !reduce) gsap.from(datesRow, { height: 0, autoAlpha: 0, duration: 0.3, ease: "power2.out", clearProps: "all" });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      Object.keys(needs).forEach((name) => checkText(form.elements[name]));
      groups.forEach(checkPick);
      checkDates();
      // go to the first problem, top to bottom
      const bad = [...form.elements].find((f) => f.type === "radio" ? groups.some((g) => !g.hidden && g.dataset.pickErr === f.name) : f.getAttribute("aria-invalid") === "true");
      bad ? bad.focus() : next();
    });

    return {
      area,
      clear() {
        form.reset();
        area.reset();
        datesRow.hidden = true;
        [datesErr, ...groups].forEach((el) => (el.hidden = true));
        form.querySelectorAll(".is-invalid").forEach((f) => f.classList.remove("is-invalid"));
        form.querySelectorAll("[aria-invalid]").forEach((f) => f.removeAttribute("aria-invalid"));
      },
    };
  }

  // photos (jobs only): up to 6, previewed as thumbnails with a remove button
  const form = steps.describe;
  const MAX_PHOTOS = 6;
  const photoList = form.querySelector(".qr-photos__list");
  const addWrap = form.querySelector(".qr-photos__add-wrap");
  const fileInput = form.querySelector('input[type="file"]');
  const photoCount = () => photoList.querySelectorAll(".qr-photo").length;
  fileInput.addEventListener("change", () => {
    [...fileInput.files].slice(0, MAX_PHOTOS - photoCount()).forEach((file) => {
      const url = URL.createObjectURL(file);
      const li = document.createElement("li");
      li.className = "qr-photo";
      li.innerHTML = `<img src="${url}" alt="" /><button type="button" class="qr-photos__rm" aria-label="Remove ${file.name.replace(/"/g, "")}"><svg viewBox="0 0 12 12"><path d="M3 3l6 6M9 3L3 9" /></svg></button>`;
      li.querySelector("button").addEventListener("click", () => {
        URL.revokeObjectURL(url);
        li.remove();
        addWrap.hidden = false;
      });
      photoList.insertBefore(li, addWrap);
      if (!reduce) gsap.from(li, { scale: 0.85, autoAlpha: 0, duration: 0.3, ease: "back.out(2)", clearProps: "all" });
    });
    addWrap.hidden = photoCount() >= MAX_PHOTOS;
    fileInput.value = "";
  });
  function clearPhotos() {
    photoList.querySelectorAll(".qr-photo").forEach((li) => {
      URL.revokeObjectURL(li.querySelector("img").src);
      li.remove();
    });
    addWrap.hidden = false;
  }

  /* ---------- 2 · sign in ---------- */
  const signin = steps.signin;
  const eye = signin.querySelector(".qr-pass__eye");
  eye.addEventListener("click", () => {
    const show = eye.getAttribute("aria-pressed") !== "true";
    eye.setAttribute("aria-pressed", String(show));
    eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
    signin.password.type = show ? "text" : "password";
  });
  signin.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = signin.email.value.includes("@") && signin.password.value.length > 0;
    signin.querySelector(".qr-signin__err").classList.toggle("is-shown", !ok);
    if (!ok) return (signin.email.value.includes("@") ? signin.password : signin.email).focus();
    store.set("hilora:signed-in");
    document.dispatchEvent(new CustomEvent("hilora:signed-in"));
    next();
  });

  /* ---------- 3 · confirm phone ---------- */
  const phone = steps.phone;
  const boxes = [...phone.querySelectorAll(".qr-code__boxes input")];
  const confirmBtn = phone.querySelector(".qr__cta");
  const resend = phone.querySelector(".qr-code__resend");
  let timer = null;
  const code = () => boxes.map((b) => b.value).join("");
  const sync = () => (confirmBtn.disabled = code().length !== 6);
  function startPhone() {
    boxes.forEach((b) => (b.value = ""));
    sync();
    startTimer(42);
    boxes[0].focus();
  }
  function startTimer(secs) {
    stopTimer();
    let left = secs;
    const paint = () => {
      if (left > 0) {
        resend.innerHTML = `Didn’t get it? You can resend in <span class="qr-code__time">0:${String(left).padStart(2, "0")}</span>.`;
      } else {
        resend.innerHTML = `Didn’t get it? <a href="#" class="qr-link">Resend code</a>`;
        resend.querySelector("a").addEventListener("click", (e) => { e.preventDefault(); startTimer(42); boxes[0].focus(); });
        stopTimer();
      }
      left -= 1;
    };
    paint();
    timer = setInterval(paint, 1000);
  }
  function stopTimer() { clearInterval(timer); timer = null; }

  boxes.forEach((b, i) => {
    b.addEventListener("input", () => {
      b.value = b.value.replace(/\D/g, "").slice(-1);
      if (b.value && i < 5) boxes[i + 1].focus();
      if (b.value && !reduce) gsap.fromTo(b, { scale: 0.92 }, { scale: 1, duration: 0.25, ease: "back.out(3)", clearProps: "transform" });
      sync();
    });
    b.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !b.value && i > 0) { boxes[i - 1].focus(); boxes[i - 1].value = ""; sync(); }
      if (e.key === "ArrowLeft" && i > 0) boxes[i - 1].focus();
      if (e.key === "ArrowRight" && i < 5) boxes[i + 1].focus();
    });
    b.addEventListener("paste", (e) => {
      const digits = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
      if (!digits) return;
      e.preventDefault();
      digits.split("").forEach((d, k) => boxes[k] && (boxes[k].value = d));
      boxes[Math.min(digits.length, 5)].focus();
      sync();
    });
  });
  // "Use a different number": edit the number inline, then a new code is "sent"
  const numberOut = phone.querySelector(".qr__lead strong");
  const help = phone.querySelector(".qr-code__help");
  help.querySelector(".qr-link--alert").addEventListener("click", (e) => {
    e.preventDefault();
    if (phone.querySelector(".qr-newnum")) return;
    const row = document.createElement("div");
    row.className = "qr-newnum";
    row.innerHTML = `<label class="sr-only" for="qr-newnum">New phone number</label><input id="qr-newnum" type="tel" inputmode="tel" placeholder="0803 000 0000" autocomplete="tel" /><button type="button" class="qr-newnum__send">Send code</button>`;
    help.after(row);
    const input = row.querySelector("input");
    input.focus();
    row.querySelector("button").addEventListener("click", () => {
      const digits = input.value.replace(/\D/g, "");
      if (digits.length < 10) return input.focus();
      numberOut.textContent = `${digits.slice(0, 4)} ••• ${digits.slice(-4)}`;
      row.remove();
      startPhone();
    });
  });
  phone.addEventListener("submit", (e) => {
    e.preventDefault();
    if (code().length !== 6) return;
    store.set("hilora:phone-ok");
    stopTimer();
    finish();
  });

  /* ---------- 4 · sent ---------- */
  function remember(list) {
    const f = steps[first].elements;
    const trades = new Set(list.map((p) => p.trade));
    saveRequests([{
      id: `request-${Date.now()}`,
      trade: trades.size === 1 ? list[0].trade : null, // null: a mix of trades
      title: first === "care" ? `${f.live.value === "in" ? "Live-in" : "Live-out"} nanny, ${f.days.value.trim()}` : shortTitle(f.job.value),
      area: f.area.value.trim().replace(/,\s*Lagos$/i, ""),
      to: countText(list.length),
      faces: list.map((p) => p.photo),
    }, ...sentRequests()]);
    document.dispatchEvent(new CustomEvent("hilora:request-sent"));
  }
  function finish() {
    const list = people();
    const ul = steps.sent.querySelector(".qr-sent");
    ul.innerHTML = list
      .map((p) => `<li><img src="${p.photo}" alt="" /><div class="qr-sent__who"><p class="qr-sent__name">${p.name}</p><p class="qr-sent__meta">Usually replies in ${p.replies}</p></div><span class="qr-sent__chip">Waiting for quote</span></li>`)
      .join("");
    sent = true;
    remember(list);
    onSent?.();
    show("sent");
    steps.sent.querySelector(".qr__title").focus();
    if (reduce) return;
    const path = steps.sent.querySelector(".qr__tick path");
    const len = path.getTotalLength();
    gsap.timeline({ delay: 0.15 })
      .from(steps.sent.querySelector(".qr__tick svg"), { scale: 0.6, duration: 0.4, ease: "back.out(2)" }) // show() already fades the circle in
      .fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 0.45, ease: "power2.out" }, "-=0.15")
      .from(ul.children, { x: 16, autoAlpha: 0, duration: 0.4, stagger: 0.08, ease: "power3.out" }, "-=0.2");
  }

  return { open };
}
