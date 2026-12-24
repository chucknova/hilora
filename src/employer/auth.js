/**
 * E0 sign up and sign in
 *   em-join    E0-01 create your employer account, E0-01a with problems to fix
 *   em-verify  E0-02 check your email (6-digit code, resend countdown)
 *              then the dashboard with "Your first month is free" (E0-02a, home.js)
 *   em-signin  E0-03 sign in
 * Reviewers only: the picker opens a page with ?state=<frame>, filled in like the design.
 * Any 6 digits confirm the code; this is a prototype with no real email.
 */
import { SAMPLE, loadAccount, newAccount, saveAccount } from "./account.js";
import { addPicker } from "./shell.js";
import { EMAIL_RE, watchFilled, run, liveCheck, busy, codeBoxes, countdown } from "../shared/auth-kit.js";

const SEARCH = "/employer/search.html";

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

  const err = form.querySelector("#code-err");
  const code = codeBoxes(form.querySelector("[data-code]"), {
    onInput: () => {
      code.invalid(false);
      err.hidden = true;
    },
  });

  /* resend countdown */
  const wait = form.querySelector("[data-resend-wait]");
  const ready = form.querySelector("[data-resend-ready]");
  const time = form.querySelector("[data-resend-time]");
  let stop;
  const count = () => {
    stop?.();
    wait.hidden = false;
    ready.hidden = true;
    stop = countdown(60, (t) => (time.textContent = t), () => {
      wait.hidden = true;
      ready.hidden = false;
    });
  };
  count();
  form.querySelector("[data-resend-btn]").addEventListener("click", () => {
    code.clear();
    code.invalid(false);
    err.hidden = true;
    count();
    wait.firstChild.textContent = "New code sent. You can resend again in ";
    code.boxes[0].focus();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (code.value().length < 6) {
      code.invalid(true);
      err.textContent = "Enter all 6 digits from the email";
      err.hidden = false;
      code.focusFirstEmpty();
      return;
    }
    newAccount({ verified: true, signedIn: true, typed: null, intro: true });
    busy(form.querySelector("[type=submit]"));
    setTimeout(() => location.assign("/employer/dashboard.html"), 500);
  });
  code.boxes[0].focus();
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

/* ---------- "Preview state" picker, reviewers only ---------- */
const FRAMES = [
  ["e0-01", "E0-01 Create your account", "/employer/join.html?state=e0-01"],
  ["e0-01a", "E0-01a Create account, errors", "/employer/join.html?state=e0-01a"],
  ["e0-02", "E0-02 Check your email", "/employer/verify.html?state=e0-02"],
  ["e0-02a", "E0-02a Your first month is free", "/employer/dashboard.html?home=e0-02a"],
  ["e0-03", "E0-03 Sign in", "/employer/sign-in.html?state=e0-03"],
];
const state = new URLSearchParams(location.search).get("state");

function fill(form, values) {
  for (const [name, value] of Object.entries(values)) {
    form.elements[name].value = value;
    form.elements[name].dispatchEvent(new Event("input", { bubbles: true }));
  }
}

function preview() {
  const params = new URLSearchParams(location.search);
  if (!import.meta.env?.DEV && !params.has("preview")) return;
  const form = document.querySelector("form");
  const { company, email } = SAMPLE;
  if (state === "e0-01") fill(form, { company, email, password: "sample1234" });
  if (state === "e0-01a") {
    fill(form, { company, email: email.replace(/\.ng$/, ""), password: "samp" });
    form.requestSubmit();
    document.activeElement.blur();
  }
  if (state === "e0-02") {
    const boxes = form.querySelectorAll("[data-code] input");
    [..."4829"].forEach((n, i) => (boxes[i].value = n));
    boxes[4].focus();
  }
  if (state === "e0-03") fill(form, { email, password: "sample123456" });
  const known = FRAMES.some(([k]) => k === state);
  addPicker(known ? FRAMES : [["live", "Nothing typed yet", location.pathname], ...FRAMES], known ? state : "live");
}

export function initAuth(page) {
  if (state === "e0-02") saveAccount({ company: SAMPLE.company, email: SAMPLE.email });
  if (page === "em-join") initSignup();
  if (page === "em-verify") initVerify();
  if (page === "em-signin") initSignin();
  preview();
}
