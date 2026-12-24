/**
 * The parts F2 step 3 (build-creds.js) and F8's credentials panel
 * (edit-panels.js) share:
 *   - "Do you also work as any of these?" and "Add another role"
 *     (P.also, a list of titles)
 *   - "Which do you hold?", then each body's details and certificate
 *   - "Certificates (optional)" for roles that need no licence
 *     (P.certs [{ id, name, year }], files "cert-<id>")
 * `at` is { P, title, discipline, prefix }: prefix keeps note ids apart.
 */
import { esc, NOW } from "./profile.js";
import { alsoFor, findTitle, titleOptions, titleFromOption } from "./disciplines.js";
import { certWords } from "./credentials.js";
import { chips, field, select, yearOptions, monthOptions, fileBox, fileProblem, dropFile } from "./build-ui.js";

const TICK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>`;

/* ---------- other roles ---------- */
export function alsoHtml({ P, title, discipline, prefix = "" }, adding, h = "h2") {
  if (!title || findTitle(title, discipline)?.graduate) return "";
  const ideas = alsoFor(title, discipline);
  const mine = (P.also || []).filter((t) => t !== title);
  const list = [...ideas, ...mine.filter((t) => !ideas.includes(t))];
  return `<section class="pb-section pb-also" aria-labelledby="${prefix}q-also">
      <${h} class="pb-q" id="${prefix}q-also">Do you also work as any of these?</${h}>
      <div class="bz-chips pb-chips" role="group" aria-labelledby="${prefix}q-also" data-also>${chips(list, mine)}</div>
      ${adding
        ? `<div class="pb-also__add">${select({ name: "also-role", label: "Another role you do", options: titleOptions("", "", { graduate: false, skip: [title, ...list] }) })}
          <div class="pb-also__btns"><button type="button" class="pb-sbtn pb-sbtn--lg" data-also-save>Add role</button><button type="button" class="pb-linkbtn" data-also-cancel>Cancel</button></div></div>`
        : `<p class="pb-also__more">Can’t see it? <button type="button" class="pb-linkbtn" data-also-open>Add another role</button></p>`}
    </section>`;
}

/* a click in that section. Returns { adding, focus } to redraw, "done" when only a chip changed, or null */
export function alsoClick(e, P, root) {
  const chip = e.target.closest("[data-also] [data-chip]");
  if (chip) {
    const on = chip.getAttribute("aria-pressed") !== "true";
    const rest = (P.also || []).filter((t) => t !== chip.dataset.chip);
    P.also = on ? [...rest, chip.dataset.chip] : rest;
    chip.setAttribute("aria-pressed", String(on));
    return "done";
  }
  if (e.target.closest("[data-also-open]")) return { adding: true, focus: '[name="also-role"]' };
  if (e.target.closest("[data-also-cancel]")) return { adding: false, focus: "[data-also-open]" };
  if (e.target.closest("[data-also-save]")) {
    const pick = titleFromOption(root.querySelector('[name="also-role"]').value);
    if (!pick) return { adding: true, focus: '[name="also-role"]', problem: "Choose a role to add" };
    P.also = [...(P.also || []).filter((t) => t !== pick.title), pick.title];
    return { adding: false, focus: "[data-also-open]", said: `${pick.title} added` };
  }
  return null;
}

/* ---------- which do you hold? ---------- */
export function holdHtml(list, creds, { prefix = "", noteId, optional = false }) {
  return `<fieldset class="pb-section" aria-describedby="${noteId}">
      <legend class="pb-q">Which do you hold?${optional ? " (optional)" : ""}</legend>
      <div class="pe-opts" data-cred-list>${list
        .map((c) => `<label class="pe-opt"><input type="checkbox" name="cred" value="${esc(c.id)}"${creds?.[c.id] ? " checked" : ""} /><span class="pe-opt__box" aria-hidden="true">${TICK}</span><span class="pe-opt__copy"><span class="pe-opt__name">${esc(c.id)}</span>${c.full ? `<span class="pe-opt__full">${esc(c.full)}</span>` : ""}</span></label>`)
        .join("")}</div>
      <p class="au-note is-error" id="${noteId}" hidden></p>
    </fieldset>`;
}

/* the number and date, then the certificate, of each one ticked */
export function heldHtml(held, P, { prefix = "", noteId, h = "h2", renewing = () => false }) {
  return held
    .map((c) => {
      const s = P.creds[c.id];
      const date = c.kind === "member"
        ? select({ name: `date-${c.id}`, label: c.dateLabel, options: yearOptions(s.date, NOW.y - 50, NOW.y), value: s.date || "" })
        : select({ name: `date-${c.id}`, label: c.dateLabel, options: monthOptions(s.date || "", { ahead: true }), value: s.date || "" });
      const renew = renewing(c.id);
      return `<section class="pb-section" aria-labelledby="${prefix}cd-${c.id}">
          <${h} class="pb-q" id="${prefix}cd-${c.id}">${esc(c.id)} details</${h}>
          <div class="pb-row">${field({ name: `num-${c.id}`, label: c.numLabel, value: s.number || "" })}${date}</div>
        </section>
        <section class="pb-section" aria-labelledby="${prefix}cc-${c.id}"${renew ? ` aria-describedby="${prefix}renew-${c.id}"` : ""}>
          <${h} class="pb-q" id="${prefix}cc-${c.id}">${esc(c.id)} certificate</${h}>
          ${renew ? `<p class="pb-q-sub" id="${prefix}renew-${c.id}">Your membership expires on 31 December. Replace this with your renewed certificate.</p>` : ""}
          ${fileBox(`cred-${c.id}`, P.files[`cred-${c.id}`], { label: `Upload your ${c.id} certificate` })}
          <p class="au-note is-error" id="${noteId(c.id)}" hidden></p>
        </section>`;
    })
    .join("");
}

/* ---------- certificates (optional) ---------- */
const NEW_ID = () => `c${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
const blank = (c, P) => !c.name && !c.year && !P.files[`cert-${c.id}`] && !fileProblem(`cert-${c.id}`);

/* there's always one row to fill in */
export function certRows(P) {
  if (!P.certs?.length) P.certs = [{ id: NEW_ID(), name: "", year: "" }];
  return P.certs;
}

export function certsHtml(P, { prefix = "", h = "h2" } = {}) {
  const rows = certRows(P);
  return `<section class="pb-section pb-certs" aria-labelledby="${prefix}q-certs">
      <${h} class="pb-q" id="${prefix}q-certs">Certificates (optional)</${h}>
      ${rows
        .map((c, i) => {
          const key = `cert-${c.id}`;
          return `<div class="pb-cert" role="group" aria-label="Certificate ${i + 1}" data-cert="${c.id}">
            <div class="pb-row pb-row--cert">${field({ name: `cname-${c.id}`, label: "Certificate", value: c.name || "", attrs: 'autocomplete="off" maxlength="90"' })}${select({ name: `cyear-${c.id}`, label: "Year issued", options: yearOptions(c.year, NOW.y - 50, NOW.y), value: c.year || "" })}</div>
            ${fileBox(key, P.files[key], { label: "Upload your certificate" })}
            <p class="au-note is-error" id="${prefix}n-${key}" hidden></p>
            ${rows.length > 1 || !blank(c, P) ? `<button type="button" class="pb-text-btn pb-cred__remove" data-cert-remove="${c.id}">Remove${c.name ? ` ${esc(certWords(c).name)}` : " this certificate"}</button>` : ""}
          </div>`;
        })
        .join("")}
      <p class="pb-certs__more"><button type="button" class="pb-linkbtn" data-cert-add>Add another certificate</button></p>
    </section>
    <p class="pb-note">We’ll check your degree, work history and references.</p>`;
}

/* add or remove a row; returns what to focus after a redraw, or null */
export function certClick(e, P) {
  if (e.target.closest("[data-cert-add]")) {
    const row = { id: NEW_ID(), name: "", year: "" };
    P.certs = [...certRows(P), row];
    return `[name="cname-${row.id}"]`;
  }
  const gone = e.target.closest("[data-cert-remove]")?.dataset.certRemove;
  if (!gone) return null;
  dropFile(`cert-${gone}`, P);
  P.certs = P.certs.filter((c) => c.id !== gone);
  return `[name="cname-${certRows(P).at(-1).id}"]`;
}

/* typing in a row; true when it was one of ours */
export function certEdit(t, P) {
  const m = /^c(name|year)-(.+)$/.exec(t.name || "");
  if (!m) return false;
  P.certs = certRows(P).map((c) => (c.id === m[2] ? { ...c, [m[1]]: t.value.trim() } : c));
  return true;
}

/* a row left empty is fine; a started one needs all three */
export function certProblems(P, root, prefix = "") {
  return certRows(P).flatMap((c) => {
    const key = `cert-${c.id}`;
    const skip = blank(c, P);
    const f = (n) => root.querySelector(`[name="${n}-${c.id}"]`);
    return [
      [f("cname"), skip || c.name ? "" : "Enter the certificate’s name"],
      [f("cyear"), skip || c.year ? "" : "Choose the year it was issued"],
      [root.querySelector(`[data-file-box="${key}"]`), skip || fileProblem(key) || P.files[key] ? "" : "Upload this certificate, or remove it.", `${prefix}n-${key}`],
    ];
  });
}

/* what's saved: no empty rows */
export const keptCerts = (P) => (P.certs || []).filter((c) => !blank(c, P));
