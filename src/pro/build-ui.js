/**
 * Building blocks for the F2 form: fields, selects, chips, notes and the
 * document upload box ("Form / File upload": empty, uploaded, error).
 * Everything is plain HTML strings; the steps re-render their own parts.
 */
import { esc, fileSize, MONTHS, NOW } from "./profile.js";
import { setError } from "../shared/auth-kit.js";

let uid = 0;
export const nid = (p = "n") => `${p}-${(uid += 1)}`;

const CHEV = `<svg class="bz-input__chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>`;
const TICK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>`;
const filled = (v) => (v !== "" && v != null ? " is-filled" : "");
const noteHtml = (id, hint) => `<p class="au-note" id="${id}"${hint ? ` data-hint="${esc(hint)}"` : " hidden"}>${esc(hint)}</p>`;

export function field({ name, label, value = "", type = "text", attrs = "", hint = "" }) {
  const id = nid();
  return `<div class="pb-field"><label class="bz-input${filled(value)}"><span class="bz-input__label">${esc(label)}</span><input name="${name}" type="${type}" value="${esc(value)}" aria-describedby="${id}" ${attrs} /></label>${noteHtml(id, hint)}</div>`;
}

export function area({ name, label, value = "", hint = "", rows = 2 }) {
  const id = nid();
  return `<div class="pb-field"><label class="bz-input pb-area${filled(value)}"><span class="bz-input__label">${esc(label)}</span><textarea name="${name}" rows="${rows}" aria-describedby="${id}">${esc(value)}</textarea></label>${noteHtml(id, hint)}</div>`;
}

/* list: ["Lagos", ...] or [[value, text], ...] */
export function optionsHtml(list, value) {
  return `<option value=""></option>${list
    .map((o) => {
      const [v, t] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(v)}"${String(v) === String(value ?? "") ? " selected" : ""}>${esc(t)}</option>`;
    })
    .join("")}`;
}

export function select({ name, label, options, value = "", hint = "", attrs = "" }) {
  const id = nid();
  return `<div class="pb-field"><label class="bz-input bz-input--select${filled(value)}"><span class="bz-input__label">${esc(label)}</span><select name="${name}" aria-describedby="${id}" ${attrs}>${options}</select>${CHEV}</label>${noteHtml(id, hint)}</div>`;
}

/* "September 2019" options, newest first, grouped by year */
export function monthOptions(value, { from = NOW.y - 45, to = NOW, ahead = false } = {}) {
  let html = `<option value=""></option>`;
  const years = [];
  if (ahead) for (let y = NOW.y; y <= NOW.y + 10; y += 1) years.push(y);
  else for (let y = to.y; y >= from; y -= 1) years.push(y);
  for (const y of years) {
    html += `<optgroup label="${y}">`;
    const months = [];
    for (let m = 1; m <= 12; m += 1) {
      if (!ahead && y === to.y && m > to.m) continue;
      if (ahead && y === NOW.y && m < NOW.m) continue;
      months.push(m);
    }
    if (!ahead) months.reverse();
    for (const m of months) {
      const v = `${y}-${String(m).padStart(2, "0")}`;
      html += `<option value="${v}"${v === value ? " selected" : ""}>${MONTHS[m - 1]} ${y}</option>`;
    }
    html += `</optgroup>`;
  }
  return html;
}

export function yearOptions(value, from, to) {
  const list = [];
  for (let y = to; y >= from; y -= 1) list.push(y);
  return optionsHtml(list, value);
}

/* day, month and year selects for one date (date of birth) */
export function dateSelects(key, d = {}) {
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = MONTHS.map((m, i) => [i + 1, m]);
  return [
    select({ name: `${key}-d`, label: "Day", options: optionsHtml(days, d.d), value: d.d ?? "" }),
    select({ name: `${key}-m`, label: "Month", options: optionsHtml(months, d.m), value: d.m ?? "" }),
    select({ name: `${key}-y`, label: "Year", options: yearOptions(d.y, NOW.y - 70, NOW.y - 16), value: d.y ?? "" }),
  ].join("");
}

export function chips(list, picked = [], attrs = "") {
  return list
    .map((t) => `<button type="button" class="bz-chip" aria-pressed="${picked.includes(t)}" data-chip="${esc(t)}" ${attrs}>${TICK}${esc(t)}</button>`)
    .join("");
}

/* a note under something that isn't a single field (photo, chips, radios, lists) */
export function setNote(id, text) {
  const note = document.getElementById(id);
  if (!note) return;
  note.textContent = text || note.dataset.hint || "";
  note.classList.toggle("is-error", !!text);
  note.hidden = !text && !note.dataset.hint;
}

/**
 * Check a list of [element, problem, noteId?]: inputs and selects get their
 * own error (setError), other things get a note. Focuses the first problem
 * unless `quiet`. Returns true when there's nothing to fix.
 */
export function report(list, quiet = false) {
  let first = null;
  for (const [el, problem, noteId] of list) {
    if (!el) continue;
    if (noteId) {
      setNote(noteId, problem);
      el.classList.toggle("is-invalid", !!problem);
    } else setError(el, problem);
    if (problem && !first) first = el;
  }
  if (first && !quiet) {
    const target = first.matches("input, select, textarea, button") ? first : first.querySelector("input, select, textarea, button") || first;
    target.focus();
    target.closest(".pb-field, .pb-section, .pb-editor")?.scrollIntoView?.({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  return !first;
}

/* ---------- documents (degree, NYSC, credentials) ---------- */
const OK_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const MAX = 10 * 1024 * 1024;
const blobs = {}; /* key -> object URL, for "View" in this visit */
const names = {}; /* key -> the file's name, for the stand-in page */
const problems = {}; /* key -> { name, msg } */

const PDF = `<span class="pb-file__icon" aria-hidden="true"><img src="/assets/pro/i-pdf.svg" width="22" height="22" alt="" /></span>`;
const ERR = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" /><path d="M8 4.5v4.2M8 10.9v.1" /></svg>`;

export function fileBox(key, file, { label = "Upload your certificate", what = "certificate" } = {}) {
  const input = (text, aria) => `<label class="pb-sbtn">${text}<input type="file" class="sr-only" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-file-input="${key}" aria-label="${esc(aria)}" /></label>`;
  const bad = problems[key];
  if (bad) {
    return `<div class="pb-file is-error" data-file-box="${key}">${PDF}<div class="pb-file__text"><strong>${esc(bad.name)}</strong><p class="pb-file__err" role="alert">${ERR}${esc(bad.msg)}</p></div>${input("Upload", `Upload a different ${what}`)}</div>`;
  }
  if (file) {
    names[key] = file.name;
    const view = `<button type="button" class="pb-sbtn" data-file-view="${key}" aria-label="View ${esc(file.name)}, opens in a new tab">View</button>`;
    return `<div class="pb-file" data-file-box="${key}">${PDF}<div class="pb-file__text"><strong>${esc(file.name)}</strong><p class="pb-file__meta">${fileSize(file.size)}<span class="pb-file__ok"><img src="/assets/pro/i-ok.svg" width="16" height="16" alt="" />Uploaded</span></p></div><div class="pb-file__actions">${view}${input("Replace", `Replace ${file.name}`)}</div></div>`;
  }
  return `<div class="pb-file is-empty" data-file-box="${key}">${PDF}<div class="pb-file__text"><strong>${esc(label)}</strong><p class="pb-file__meta">PDF, JPG or PNG, up to 10 MB</p></div>${input("Choose file", label)}</div>`;
}

/* a file was picked: keep it, or explain what's wrong with it */
export function takeFile(key, f, P) {
  delete problems[key];
  if (!OK_TYPES.includes(f.type) && !/\.(pdf|jpe?g|png)$/i.test(f.name)) {
    problems[key] = { name: f.name, msg: "This file type isn’t supported. Choose a PDF, JPG or PNG." };
  } else if (f.size > MAX) {
    problems[key] = { name: f.name, msg: "This file is over 10 MB. Choose a smaller file & try again." };
  } else {
    if (blobs[key]) URL.revokeObjectURL(blobs[key]);
    blobs[key] = URL.createObjectURL(f);
    P.files[key] = { name: f.name, size: f.size };
  }
  return !problems[key];
}

export const fileProblem = (key) => !!problems[key];
/* a file picked in this visit opens as it is; a sample one, or one from before a reload, opens a plain stand-in page */
export function viewFile(key) {
  const url = blobs[key] || URL.createObjectURL(new Blob([standIn(names[key] || "Your file")], { type: "text/html" }));
  window.open(url, "_blank", "noopener");
}
const standIn = (name) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(name)}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#eef0fa;font:16px/1.5 Figtree,system-ui,sans-serif;color:#0d0d5e}main{box-sizing:border-box;width:min(560px,calc(100vw - 32px));min-height:min(720px,calc(100vh - 32px));display:flex;flex-direction:column;justify-content:center;gap:8px;padding:40px;border-radius:8px;background:#fff;text-align:center;box-shadow:0 8px 24px rgba(13,13,94,.12)}h1{margin:0;font-size:22px;overflow-wrap:anywhere}p{margin:0;color:#4a4e5a}</style>
<main><h1>${esc(name)}</h1><p>This page stands in for the uploaded file. The prototype keeps the file’s name, not the file itself.</p></main></html>`;
export function dropFile(key, P) {
  delete problems[key];
  delete P.files[key];
  if (blobs[key]) URL.revokeObjectURL(blobs[key]);
  delete blobs[key];
}

/* keep floating labels and text areas right as people type */
export function watchFields(root) {
  const sync = (el) => {
    const box = el.closest(".bz-input");
    if (box) box.classList.toggle("is-filled", el.value !== "");
    if (el.tagName === "TEXTAREA") grow(el);
  };
  root.addEventListener("input", (e) => e.target.matches("input, select, textarea") && sync(e.target));
  root.addEventListener("change", (e) => e.target.matches("select") && sync(e.target));
}

export function grow(area) {
  area.style.height = "auto";
  area.style.height = `${area.scrollHeight}px`;
}
