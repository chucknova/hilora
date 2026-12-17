/**
 * S10-01 SETTINGS (Figma Scout page, frame 851:21512), built on the professional side's settings
 * (src/pro/settings.js, styles/settings.css, ps-*).
 *
 *   Account       email (the one typed on S1, else Figma's), mobile, password
 *   Notifications four switches; "Verification updates" is locked on (stored as account.notify)
 *   Your data     Request download (a toast; the file is emailed), Delete account
 * Filled in (no frame): the Delete account dialog (type DELETE; clears this browser's scout record and
 * goes back to the application page), the notification switches' behaviour, the download toast.
 * Parked: Change password (not designed, as on the professional side). Not built: the "payout didn't go
 * through" alert strip above the page (hidden in Figma; the payout alert is on Payouts).
 */
import { loadAccount, saveAccount } from "./account.js";
import { esc, addPicker, showPicker, reduce } from "./shell.js";
import { scToast } from "./toast.js";

export const ACCOUNT_FRAMES = [
  ["s10-01", "S10-01 Settings", "/scout/settings.html"],
  ["s10-02", "S10-02 Your profile", "/scout/profile.html"],
  ["s10-03", "S10-03 Scout rules", "/scout/rules.html"],
];
const PREFS = [
  ["updates", "Referral updates", "Email and text"],
  ["bounties", "Bounties and payouts", "Email"],
  ["verification", "Verification updates", "Email. You can’t turn these off", true],
  ["tips", "Tips and news from Hilora", "Email"],
];
const DEFAULTS = { updates: true, bounties: true, tips: false };

export function initSettings() {
  const acc = loadAccount();
  const mail = acc.email || acc.draft?.fields?.email;
  if (mail) document.querySelector("[data-account-email]").textContent = mail;

  /* ---------- notifications ---------- */
  const notify = () => ({ ...DEFAULTS, ...loadAccount().notify });
  const prefs = document.querySelector("[data-prefs]");
  prefs.innerHTML = PREFS.map(([key, title, how, locked]) => `<li class="ps-pref">
      <div class="ps-line__copy"><p class="ps-line__title" id="ps-n-${key}">${esc(title)}</p><p class="ps-line__sub" id="ps-n-${key}-how">${esc(how)}</p></div>
      <button type="button" class="ps-switch${locked ? " is-locked" : ""}" role="switch" aria-checked="${locked || notify()[key]}" aria-labelledby="ps-n-${key}" aria-describedby="ps-n-${key}-how"${locked ? ' aria-disabled="true"' : ""} data-pref="${key}"><span class="ps-switch__knob"></span></button>
    </li>`).join("");
  const live = document.createElement("p");
  live.className = "sr-only";
  live.setAttribute("role", "status");
  document.body.append(live);
  prefs.addEventListener("click", (e) => {
    const sw = e.target.closest("[data-pref]");
    if (!sw) return;
    const [key, title] = PREFS.find(([k]) => k === sw.dataset.pref);
    if (sw.getAttribute("aria-disabled") === "true") {
      live.textContent = "Verification updates stay on. We need to reach you about your checks.";
      return;
    }
    const on = sw.getAttribute("aria-checked") !== "true";
    sw.setAttribute("aria-checked", String(on));
    saveAccount({ notify: { ...notify(), [key]: on } });
    live.textContent = `${title}: ${on ? "on" : "off"}.`;
  });

  /* ---------- your data ---------- */
  document.querySelector("[data-download]").addEventListener("click", () =>
    scToast({ title: "Download requested", text: "We’re preparing your file. We’ll email a link within 24 hours." }));

  const dialog = document.querySelector("[data-delete-dialog]");
  const form = dialog.querySelector("[data-delete-form]");
  const input = form.elements.confirm;
  const err = dialog.querySelector("#sc-del-err");
  let opener = null;
  const problem = (t) => { err.textContent = t || ""; err.hidden = !t; input.toggleAttribute("aria-invalid", !!t); };
  function openDelete(from) {
    opener = from || document.querySelector("[data-delete-open]");
    form.reset();
    problem("");
    dialog.showModal();
    input.focus();
  }
  document.querySelector("[data-delete-open]").addEventListener("click", (e) => openDelete(e.currentTarget));
  dialog.querySelectorAll("[data-delete-close]").forEach((b) => b.addEventListener("click", () => dialog.close()));
  dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());
  dialog.addEventListener("close", () => opener?.focus());
  input.addEventListener("input", () => input.value.trim().toUpperCase() === "DELETE" && problem(""));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (input.value.trim().toUpperCase() !== "DELETE") {
      problem(input.value.trim() ? "That doesn’t match. Type DELETE to confirm." : "Type DELETE to confirm.");
      return input.focus();
    }
    form.querySelector(".sc-del__yes").disabled = true;
    setTimeout(() => {
      sessionStorage.removeItem("hilora:scout");
      location.replace("/scout/apply.html");
    }, reduce() ? 200 : 600);
  });

  if (showPicker()) {
    const q = new URLSearchParams(location.search);
    if (q.get("ask") === "delete") openDelete();
    addPicker(ACCOUNT_FRAMES, "s10-01");
  }
}
