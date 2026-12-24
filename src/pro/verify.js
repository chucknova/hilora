/**
 * pro-verify  P1-02 confirm your phone number, P1-02a wrong code, P1-02b too many attempts
 * pro-signin  P1-03 sign in
 * pro-back    P1-05 welcome back, carry on where you left off
 *
 * Prototype rule for the code: any 6 digits work, except a code of one digit
 * repeated (000000, 111111 …) and the design's own 482917, which count as wrong. Five wrong codes pause
 * it for 30 minutes (kept for this browser session).
 */
import { loadPro, savePro, SAMPLE, PROFILE_STEPS, firstName } from "./account.js";
import { signupPicker, startState } from "./signup-picker.js";
import { EMAIL_RE, watchFilled, run, liveCheck, busy, codeBoxes, countdown } from "../shared/auth-kit.js";

const BUILD = "/professional/build.html";
const TRIES = 5;
const WRONG = "482917";

const clock = (ms) => {
  const d = new Date(ms);
  const h = d.getHours() % 12 || 12;
  return `${h}:${String(d.getMinutes()).padStart(2, "0")}${d.getHours() < 12 ? "am" : "pm"}`;
};
const fillEmail = (email) => document.querySelectorAll("[data-email]").forEach((el) => (el.textContent = email));

function initVerify() {
  const pro = { ...SAMPLE, ...loadPro() };
  fillEmail(pro.email);
  const [a, , c] = pro.phone.split(" ");
  document.querySelector("[data-phone]").textContent = `${a} ••• ${c}`;

  const card = document.querySelector("[data-code-card]");
  const locked = document.querySelector("[data-locked]");
  const form = card.querySelector("[data-code-form]");
  const err = form.querySelector("#code-err");
  const submit = form.querySelector("[data-submit]");
  const code = codeBoxes(form.querySelector("[data-code]"), {
    onInput: () => code.invalid(false),
  });

  const lock = (until, { focus = true } = {}) => {
    card.hidden = true;
    locked.hidden = false;
    locked.querySelector("[data-until]").textContent = clock(until);
    if (focus) locked.querySelector("h1").focus();
  };
  if (pro.lockedUntil && pro.lockedUntil > Date.now()) return lock(pro.lockedUntil, { focus: false });
  if (pro.lockedUntil) savePro({ lockedUntil: null, tries: 0 });

  /* resend countdown; after a wrong code it reads "Send a new code in 0:42" */
  const wait = form.querySelector("[data-resend-wait]");
  const ready = form.querySelector("[data-resend-ready]");
  const waitText = form.querySelector("[data-wait-text]");
  const waitDot = form.querySelector("[data-wait-dot]");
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
    count();
    code.boxes[0].focus();
  });

  const wrongLook = (on) => {
    form.classList.toggle("is-wrong", on);
    submit.textContent = on ? "Verify" : "Confirm and continue";
    waitText.innerHTML = on ? "Didn’t get it? <b>Send a new code in</b>" : "Didn’t get it? You can resend in";
    waitDot.hidden = on;
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const value = code.value();
    if (value.length < 6) {
      code.invalid(true);
      err.textContent = "Enter all 6 digits from the text message.";
      err.hidden = false;
      code.focusFirstEmpty();
      return;
    }
    if (/^(\d)\1{5}$/.test(value) || value === WRONG) {
      const tries = (loadPro().tries || 0) + 1;
      if (tries >= TRIES) {
        const until = Date.now() + 30 * 60 * 1000;
        savePro({ tries, lockedUntil: until });
        stop?.();
        return lock(until);
      }
      savePro({ tries });
      const left = TRIES - tries;
      wrongLook(true);
      code.invalid(true);
      err.textContent = `That code didn’t work. You have ${left} ${left === 1 ? "try" : "tries"} left.`;
      err.hidden = false;
      code.boxes[0].focus();
      return;
    }
    const now = loadPro();
    savePro({ phoneOk: true, tries: 0, typed: null, signedIn: true, stepsDone: now.stepsDone || 0, taken: [...new Set([...(now.taken || []), (now.email || "").toLowerCase()])] });
    busy(submit);
    setTimeout(() => location.assign(BUILD), 500);
  });
  code.boxes[0].focus();
  if (startState() === "P1-02a") {
    code.boxes.forEach((b, i) => (b.value = WRONG[i]));
    form.requestSubmit();
  }
}

function initSignin() {
  const form = document.querySelector("[data-signin]");
  watchFilled(form);
  const rules = {
    email: (v) => (!v ? "Enter your email address" : EMAIL_RE.test(v) ? "" : "Enter a full email address, like name@gmail.com"),
    password: (_, raw) => (raw ? "" : "Enter your password"),
  };
  liveCheck(form, rules);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!run(form, rules)) return;
    const email = form.elements.email.value.trim();
    const pro = loadPro();
    /* a different email from the one made here gets the sample's progress */
    const same = pro.email && pro.email.toLowerCase() === email.toLowerCase();
    savePro({ email, signedIn: true, stepsDone: same ? pro.stepsDone || 0 : SAMPLE.stepsDone });
    busy(form.querySelector("[type=submit]"));
    /* a submitted profile goes to the F3 dashboard; an unfinished one to "welcome back" */
    setTimeout(() => location.assign(loadPro().submitted ? "/professional/dashboard.html" : "/professional/welcome-back.html"), 500);
  });
}

function initBack() {
  const pro = { ...SAMPLE, ...loadPro() };
  fillEmail(pro.email);
  const done = Math.min(pro.stepsDone ?? SAMPLE.stepsDone, PROFILE_STEPS.length - 1);
  const name = pro.profile?.first || firstName(pro.email);
  document.querySelector("[data-hello]").textContent = name ? `Welcome back, ${name}` : "Welcome back";
  document.querySelector("[data-steps-text]").textContent =
    done === 0 ? "You haven’t started your profile yet. It takes about 25 minutes." : `You’re ${done} of ${PROFILE_STEPS.length} steps in. We saved everything.`;
  const bar = document.querySelector("[data-progress]");
  bar.setAttribute("aria-label", `${done} of ${PROFILE_STEPS.length} profile steps done`);
  [...bar.children].forEach((i, k) => i.classList.toggle("is-done", k < done));
  document.querySelector("[data-next]").textContent = `Next: ${PROFILE_STEPS[done]}`;
  const go = document.querySelector("[data-continue]");
  go.textContent = done === 0 ? "Start your profile" : "Continue where I left off";
  go.href = `${BUILD}?step=${done + 1}`;
}

export function initVerifyPages(page) {
  startState(); /* a picker frame loads its sample first */
  if (page === "pro-verify") initVerify();
  if (page === "pro-signin") initSignin();
  if (page === "pro-back") initBack();
  signupPicker(startState() || { "pro-verify": "P1-02", "pro-signin": "P1-03", "pro-back": "P1-05" }[page]);
}
