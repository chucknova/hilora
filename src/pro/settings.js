/**
 * F10 SETTINGS AND YOUR DATA, Figma "Professional · F10", section 4628:15725.
 *
 *   professional/settings.html
 *     P10-01  account details, notifications, your data
 *     P10-02  "Request download": the toast (the file is emailed)
 *     P10-03  "Delete account": type DELETE to confirm
 *   professional/goodbye.html
 *     P10-04  account deleted, optional feedback
 *     P10-05  feedback sent
 *
 * Deleting clears this browser's "hilora:pro" record; only the first name
 * is kept (in "hilora:bye") for the goodbye page. Reached from the sidebar's
 * Settings link and the account row at its foot. Changing the email, phone
 * or password isn't designed, so "Change password" is parked.
 * sessionStorage "hilora:pro" gets `settings`: { notify: { requests,
 * interviews, tips } }. The picker opens P10-02/P10-03 with ?toast=download
 * and ?ask=delete.
 */
import { loadPro, savePro } from "./account.js";
import { esc } from "./profile.js";
import { busy } from "../shared/auth-kit.js";
import { livePage } from "./talk.js";
import { person } from "./home-data.js";

const $ = (s, root = document) => root.querySelector(s);
const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const BYE_KEY = "hilora:bye";

/* the switches: [key, title, how, locked] */
const PREFS = [
  ["requests", "Contact requests", "Email and text"],
  ["interviews", "Interview reminders", "Email"],
  ["verification", "Verification updates", "Email. You can’t turn these off", true],
  ["tips", "Tips and news from Hilora", "Email"],
];
const DEFAULTS = { requests: true, interviews: true, tips: false };

/* "0803 555 0117" -> "+234 803 555 0117" */
const intl = (phone) => {
  const d = String(phone || "").replace(/\D/g, "");
  if (d.length === 11 && d[0] === "0") return `+234 ${d.slice(1, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return phone || "+234 803 555 0117";
};

export function initSettings() {
  const page = livePage("settings");
  if (!page) return;
  const { announce } = page;
  const pro = loadPro();
  $("[data-account-email]").textContent = pro.email || "amaka.obi@gmail.com";
  $("[data-account-phone]").textContent = intl(pro.phone);

  /* ---------- notifications ---------- */
  const notify = () => ({ ...DEFAULTS, ...loadPro().settings?.notify });
  const prefs = $("[data-prefs]");
  prefs.innerHTML = PREFS.map(([key, title, how, locked]) => {
    const on = locked || notify()[key];
    return `<li class="ps-pref">
      <div class="ps-line__copy"><p class="ps-line__title" id="ps-n-${key}">${esc(title)}</p><p class="ps-line__sub" id="ps-n-${key}-how">${esc(how)}</p></div>
      <button type="button" class="ps-switch${locked ? " is-locked" : ""}" role="switch" aria-checked="${on}" aria-labelledby="ps-n-${key}" aria-describedby="ps-n-${key}-how"${locked ? ' aria-disabled="true"' : ""} data-pref="${key}"><span class="ps-switch__knob"></span></button>
    </li>`;
  }).join("");
  prefs.addEventListener("click", (e) => {
    const sw = e.target.closest("[data-pref]");
    if (!sw) return;
    const [key, title] = PREFS.find(([k]) => k === sw.dataset.pref);
    if (sw.getAttribute("aria-disabled") === "true") {
      announce("Verification updates stay on. We need to reach you about your checks.");
      return;
    }
    const on = sw.getAttribute("aria-checked") !== "true";
    sw.setAttribute("aria-checked", String(on));
    const p = loadPro();
    savePro({ settings: { ...p.settings, notify: { ...DEFAULTS, ...p.settings?.notify, [key]: on } } });
    announce(`${title}: ${on ? "on" : "off"}.`);
  });

  /* ---------- P10-02 download your data ---------- */
  const toastEl = $("[data-toast]");
  let toastTimer;
  function toast(text) {
    clearTimeout(toastTimer);
    $("[data-toast-text]").textContent = text;
    toastEl.hidden = false;
    toastEl.classList.remove("is-in");
    void toastEl.offsetWidth;
    toastEl.classList.add("is-in");
    announce(text);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 6000);
  }
  const DOWNLOAD = "We’re preparing your file. We’ll email a link within 24 hours.";
  $("[data-download]").addEventListener("click", () => toast(DOWNLOAD));

  /* ---------- P10-03 delete your account ---------- */
  const dialog = $("[data-delete-dialog]");
  const form = $("[data-delete-form]");
  const input = form.elements.confirm;
  const note = $("#ps-confirm-note");
  const box = input.closest(".bz-input");
  let opener = null;
  function setProblem(text) {
    note.textContent = text || "";
    note.hidden = !text;
    note.classList.toggle("is-error", !!text);
    box.classList.toggle("is-invalid", !!text);
    if (text) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
  function openDelete(from) {
    opener = from || $("[data-delete-open]");
    form.reset();
    box.classList.remove("is-filled");
    setProblem("");
    dialog.showModal();
    input.focus();
  }
  $("[data-delete-open]").addEventListener("click", (e) => openDelete(e.currentTarget));
  dialog.querySelectorAll("[data-delete-close]").forEach((b) => b.addEventListener("click", () => dialog.close()));
  dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());
  dialog.addEventListener("close", () => opener?.focus());
  input.addEventListener("input", () => {
    box.classList.toggle("is-filled", input.value !== "");
    if (input.value.trim().toUpperCase() === "DELETE") setProblem("");
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (input.value.trim().toUpperCase() !== "DELETE") {
      setProblem(input.value.trim() ? "That doesn’t match. Type DELETE to confirm." : "Type DELETE to confirm.");
      input.focus();
      return;
    }
    const yes = $("[data-delete-yes]");
    busy(yes, true);
    yes.setAttribute("aria-label", "Deleting your account");
    const first = person(loadPro()).first;
    setTimeout(() => {
      sessionStorage.removeItem("hilora:pro");
      sessionStorage.setItem(BYE_KEY, first);
      location.replace("/professional/goodbye.html");
    }, reduce() ? 300 : 900);
  });

  /* the picker's frames */
  const params = new URLSearchParams(location.search);
  if (params.get("toast") === "download") toast(DOWNLOAD);
  if (params.get("ask") === "delete") openDelete();
  if (params.has("toast") || params.has("ask")) {
    params.delete("toast");
    params.delete("ask");
    history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
  }
}

/* ---------- P10-04 / P10-05 ---------- */
export function initGoodbye() {
  const params = new URLSearchParams(location.search);
  const first = sessionStorage.getItem(BYE_KEY) || (loadPro().email ? person(loadPro()).first : "");
  $("[data-bye-title]").textContent = first ? `We’re sorry to see you go, ${first}` : "We’re sorry to see you go";
  const ask = $("[data-bye-ask]");
  const done = $("[data-bye-done]");
  const form = $("[data-bye-form]");
  const err = $("#bye-err");
  const area = form.elements.more;

  function finish(focus) {
    ask.hidden = true;
    done.hidden = false;
    if (focus) {
      $("#bye-done-title").focus();
      if (!reduce()) done.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 350, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  }
  area.addEventListener("input", () => {
    area.closest(".bz-input").classList.toggle("is-filled", area.value !== "");
    area.style.height = "auto";
    area.style.height = `${area.scrollHeight}px`;
  });
  form.addEventListener("change", () => (err.hidden = true));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.elements.why.value && !area.value.trim()) {
      err.hidden = false;
      form.querySelector("[name=why]").focus();
      return;
    }
    const send = form.querySelector("[type=submit]");
    busy(send, true);
    setTimeout(() => {
      sessionStorage.removeItem(BYE_KEY);
      finish(true);
    }, reduce() ? 200 : 600);
  });
  if (params.has("sent")) finish(false);

  if (import.meta.env?.DEV || params.has("preview")) {
    const box = document.createElement("label");
    box.className = "bz-picker";
    const now = params.has("sent") ? "sent" : "ask";
    box.innerHTML = `Preview state<select><option value="ask"${now === "ask" ? " selected" : ""}>P10-04 Account deleted · feedback</option><option value="sent"${now === "sent" ? " selected" : ""}>P10-05 Feedback sent</option></select>`;
    box.querySelector("select").addEventListener("change", (e) => (location.href = e.target.value === "sent" ? "?sent" : location.pathname));
    document.body.append(box);
  }
}
