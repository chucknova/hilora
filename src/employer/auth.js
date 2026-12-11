/**
 * E0 sign up and sign in
 *   em-join    E0-01 create your employer account, E0-01a with problems to fix
 *   em-verify  E0-02 check your email (6-digit code, resend countdown)
 *   em-signin  E0-03 sign in
 * Any 6 digits confirm the code; this is a prototype with no real email.
 */
import { loadAccount, saveAccount } from "./account.js";

const SEARCH = "/employer/search.html";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* floating labels: lift the label while the field has a value */
function watchFilled(form) {
  form.querySelectorAll(".bz-input input").forEach((input) => {
    const sync = () => input.closest(".bz-input").classList.toggle("is-filled", input.value !== "");
    input.addEventListener("input", sync);
    sync();
  });
}

/* show or clear one field's problem; a hint (data-hint) comes back when it's fixed */
function setError(input, text) {
  const box = input.closest(".bz-input");
  const note = document.getElementById(input.getAttribute("aria-describedby"));
  box.classList.toggle("is-invalid", !!text);
  if (text) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
  if (!note) return;
  if (note.dataset.hint) {
    note.textContent = text || note.dataset.hint;
    note.classList.toggle("is-error", !!text);
  } else {
    note.textContent = text || "";
    note.hidden = !text;
  }
}

/* check every field, show the problems, and focus the first one */
function run(form, rules) {
  let first = null;
  for (const [name, check] of Object.entries(rules)) {
    const input = form.elements[name];
    const problem = check(input.value.trim(), input.value);
    setError(input, problem);
    if (problem && !first) first = input;
  }
  first?.focus();
  return !first;
}

/* after a failed try, re-check a field as it's corrected */
function liveCheck(form, rules) {
  for (const [name, check] of Object.entries(rules)) {
    const input = form.elements[name];
    input.addEventListener("input", () => {
      if (input.getAttribute("aria-invalid")) setError(input, check(input.value.trim(), input.value));
    });
  }
}

function busy(btn) {
  btn.classList.add("is-busy");
  btn.setAttribute("aria-busy", "true");
  btn.disabled = true;
}

function initSignup() {
  const form = document.querySelector("[data-signup]");
  if (!form) return;
  /* coming back from "Use a different email" puts back what they typed */
  const saved = loadAccount();
  if (saved.typed) {
    form.elements.company.value = saved.typed.company || "";
    form.elements.email.value = saved.typed.email || "";
  }
  watchFilled(form);
  const rules = {
    company: (v) => (v ? "" : "Enter your company name"),
    email: (v) => (!v ? "Enter your business email" : EMAIL_RE.test(v) ? "" : "Enter a full email address, like name@company.ng"),
    password: (_, raw) => (raw.length >= 8 ? "" : "Use at least 8 characters"),
  };
  liveCheck(form, rules);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!run(form, rules)) return;
    const company = form.elements.company.value.trim();
    const email = form.elements.email.value.trim();
    saveAccount({ company, email, typed: { company, email }, verified: false, signedIn: false });
    busy(form.querySelector("[type=submit]"));
    setTimeout(() => location.assign("/employer/verify.html"), 500);
  });
}

function initVerify() {
  const form = document.querySelector("[data-code-form]");
  if (!form) return;
  const { email } = loadAccount();
  document.querySelectorAll("[data-email]").forEach((el) => (el.textContent = email));

  const group = form.querySelector("[data-code]");
  const boxes = [...group.querySelectorAll("input")];
  const err = form.querySelector("#code-err");
  const clearErr = () => {
    group.classList.remove("is-invalid");
    boxes.forEach((b) => b.removeAttribute("aria-invalid"));
    err.hidden = true;
  };

  /* spread several digits (a paste or the phone's one-time-code fill) from box i on */
  const spread = (i, digits) => {
    digits.split("").slice(0, boxes.length - i).forEach((d, k) => (boxes[i + k].value = d));
    boxes[Math.min(i + digits.length, boxes.length - 1)].focus();
  };

  boxes.forEach((box, i) => {
    box.addEventListener("input", () => {
      const digits = box.value.replace(/\D/g, "");
      clearErr();
      if (!digits) return (box.value = "");
      box.value = digits[0];
      if (digits.length > 1) spread(i, digits);
      else if (i < boxes.length - 1) boxes[i + 1].focus();
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !box.value && i > 0) {
        e.preventDefault();
        boxes[i - 1].value = "";
        boxes[i - 1].focus();
      } else if (e.key === "ArrowLeft" && i > 0) {
        e.preventDefault();
        boxes[i - 1].focus();
      } else if (e.key === "ArrowRight" && i < boxes.length - 1) {
        e.preventDefault();
        boxes[i + 1].focus();
      }
    });
    box.addEventListener("paste", (e) => {
      const digits = (e.clipboardData?.getData("text") || "").replace(/\D/g, "");
      if (!digits) return;
      e.preventDefault();
      clearErr();
      spread(i, digits);
    });
    box.addEventListener("focus", () => box.select());
  });

  /* resend countdown */
  const wait = form.querySelector("[data-resend-wait]");
  const ready = form.querySelector("[data-resend-ready]");
  const time = form.querySelector("[data-resend-time]");
  let timer;
  const count = (secs) => {
    clearInterval(timer);
    wait.hidden = false;
    ready.hidden = true;
    const tick = () => {
      time.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
      if (secs-- <= 0) {
        clearInterval(timer);
        wait.hidden = true;
        ready.hidden = false;
      }
    };
    tick();
    timer = setInterval(tick, 1000);
  };
  count(60);
  form.querySelector("[data-resend-btn]").addEventListener("click", () => {
    boxes.forEach((b) => (b.value = ""));
    clearErr();
    count(60);
    wait.firstChild.textContent = "New code sent. You can resend again in ";
    boxes[0].focus();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = boxes.map((b) => b.value).join("");
    if (code.length < boxes.length) {
      group.classList.add("is-invalid");
      boxes.forEach((b) => b.setAttribute("aria-invalid", "true"));
      err.textContent = "Enter all 6 digits from the email";
      err.hidden = false;
      boxes.find((b) => !b.value).focus();
      return;
    }
    saveAccount({ verified: true, signedIn: true, typed: null });
    busy(form.querySelector("[type=submit]"));
    setTimeout(() => location.assign(SEARCH), 500);
  });
  boxes[0].focus();
}

function initSignin() {
  const form = document.querySelector("[data-signin]");
  if (!form) return;
  watchFilled(form);
  const rules = {
    email: (v) => (!v ? "Enter your email address" : EMAIL_RE.test(v) ? "" : "Enter a full email address, like name@company.ng"),
    password: (_, raw) => (raw ? "" : "Enter your password"),
  };
  liveCheck(form, rules);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!run(form, rules)) return;
    saveAccount({ email: form.elements.email.value.trim(), verified: true, signedIn: true });
    busy(form.querySelector("[type=submit]"));
    setTimeout(() => location.assign(SEARCH), 500);
  });
}

export function initAuth(page) {
  if (page === "em-join") initSignup();
  if (page === "em-verify") initVerify();
  if (page === "em-signin") initSignin();
}
