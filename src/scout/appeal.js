/**
 * S7-02 / S7-02a APPEAL YOUR SUSPENSION (Figma Scout page, section 851:20621).
 *
 * A dialog on the dashboard. "What happened" is the one required field; the evidence file is
 * optional (PDF, JPG or PNG, up to 10 MB, chosen or dropped). Send appeal stays off until there is text.
 * Sending sets the account's `suspension` to "appealed" and keeps { text, file, sent } in `appeal`;
 * the dashboard banner then reads "We're reviewing your appeal" (no frame; filled in).
 * Preview only: ?appeal opens it, ?appeal&fill types Figma's sample (S7-02a); the sample file's View does nothing.
 */
import { loadAccount, saveAccount } from "./account.js";
import { TODAY } from "./data.js";
import { addWorkingDays, fmt, reduce, showPicker } from "./shell.js";
import { scToast } from "./toast.js";

export function decisionBy(acc = loadAccount()) {
  return addWorkingDays(acc.appeal?.sent || TODAY, 3);
}

export function initAppeal(onSent) {
  const dlg = document.querySelector("[data-appeal]");
  if (!dlg) return;
  const q = (s) => dlg.querySelector(s);
  const form = q("[data-appeal-form]");
  const text = q("[data-appeal-text]");
  const send = q("[data-appeal-send]");
  const drop = q("[data-drop]");
  const row = q("[data-appeal-file]");
  const input = q("#sc-ap-file");
  const err = q("[data-appeal-err]");
  let opener = null;
  let file = null; // { name, size }
  let url = "";

  const say = (t) => { err.textContent = t; err.hidden = !t; };
  const sync = () => { send.disabled = !text.value.trim(); };
  function show(f) {
    file = f;
    drop.hidden = !!f;
    row.hidden = !f;
    if (f) {
      q("[data-file-name]").textContent = f.name;
      q("[data-file-size]").textContent = f.size;
    }
  }
  function take(f) {
    if (!f) return;
    if (!/^(application\/pdf|image\/(jpeg|png))$/.test(f.type)) return say("Upload a PDF, JPG or PNG.");
    if (f.size > 10 * 1048576) return say(`That file is ${(f.size / 1048576).toFixed(1)} MB. Upload one up to 10 MB.`);
    say("");
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(f);
    show({ name: f.name, size: `${Math.max(0.1, f.size / 1048576).toFixed(1)} MB` });
    if (reduce()) return;
    row.classList.add("is-uploading");
    row.querySelector(".bz-file__bar i").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 1100, easing: "ease-in-out" })
      .finished.then(() => row.classList.remove("is-uploading"));
  }
  input.addEventListener("change", () => { take(input.files?.[0]); input.value = ""; });
  q("[data-file-view]").addEventListener("click", (e) => { e.preventDefault(); if (url) window.open(url, "_blank", "noopener"); });
  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("is-over"); }));
  drop.addEventListener("drop", (e) => take(e.dataTransfer?.files?.[0]));
  text.addEventListener("input", sync);

  function open(from) {
    opener = from;
    form.reset();
    if (url) URL.revokeObjectURL(url);
    url = "";
    show(null);
    say("");
    sync();
    dlg.showModal();
    text.focus();
  }
  const close = () => { dlg.close(); opener?.isConnected && opener.focus(); };
  dlg.querySelectorAll("[data-appeal-close]").forEach((b) => b.addEventListener("click", close));
  dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-appeal-open]");
    if (b) open(b);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!text.value.trim()) { sync(); return text.focus(); }
    const next = saveAccount({ suspension: "appealed", appeal: { text: text.value.trim(), file: file?.name, sent: TODAY } });
    dlg.close();
    onSent?.();
    scToast({ title: "Appeal sent", text: `We’ll email you our decision by ${fmt(decisionBy(next))}.` });
    document.getElementById("main")?.focus({ preventScroll: true });
  });

  if (new URLSearchParams(location.search).has("appeal") && loadAccount().suspension === "suspended") {
    requestAnimationFrame(() => {
      open(document.querySelector("[data-appeal-open]"));
      if (showPicker() && new URLSearchParams(location.search).has("fill")) {
        text.value = "I didn’t name the company. Chinedu asked if it was a bank and I said I couldn’t say. I’ve attached our messages.";
        show({ name: "messages-with-chinedu.pdf", size: "1.2 MB" });
        sync();
      }
    });
  }
}
