/**
 * S10-02 YOUR PROFILE (Figma Scout page, frame 851:21615): what the scout told us in the application.
 * Values come from the application draft when one was typed in this browser (apply.js), else
 * Figma's Bisola Adebayo. Everything is read-only here. Parked: "Edit" and "Update" (editing a
 * profile or re-sending credentials isn't designed). The credentials and references show "Checked"
 * because the sample scout is approved; in review they read "In review" (undesigned).
 */
import { loadAccount, status } from "./account.js";
import { esc, addPicker, showPicker } from "./shell.js";
import { ACCOUNT_FRAMES } from "./settings.js";

const SAMPLE = {
  fullName: "Bisola Adebayo", email: "bisola@talentbridge.ng", role: "Senior HR Consultant, Talentbridge", years: "9 years",
  cipmNo: "CIPM/M/22841", ref1Name: "Femi Okoro", ref1Knows: "Former line manager", ref2Name: "Adaora Nwosu", ref2Knows: "Client I recruited for",
};

export function initProfile() {
  const acc = loadAccount();
  const f = { ...SAMPLE, ...Object.fromEntries(Object.entries(acc.draft?.fields || {}).filter(([, v]) => v)) };
  const tag = status() === "approved" ? `<span class="sc-tag">Checked</span>` : `<span class="sc-tag sc-tag--wait">In review</span>`;
  const row = (k, v) => `<div class="sc-prof__row"><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  const check = (label) => `<div class="sc-prof__row sc-prof__row--tag"><dt>${esc(label)}</dt><dd>${tag}</dd></div>`;
  const card = (id, title, link, body) => `<section class="sc-prof__card" aria-labelledby="${id}"><div class="sc-prof__head"><h2 id="${id}">${title}</h2>${link ? `<a href="#" class="sc-prof__link" data-parked>${link}<span class="sr-only">: ${title}</span></a>` : ""}</div><dl>${body}</dl></section>`;
  document.querySelector("[data-profile]").innerHTML =
    card("sc-p-about", "About you", "Edit", row("Full name", f.fullName) + row("Work email", acc.email || f.email) + row("Current role", f.role) + row("Years in HR or recruitment", f.years)) +
    card("sc-p-cred", "HR credentials", "Update", check(`CIPM membership · ${f.cipmNo}`) + check("Government ID · NIN slip")) +
    card("sc-p-refs", "References", "", check(`${f.ref1Name} · ${f.ref1Knows}`) + check(`${f.ref2Name} · ${f.ref2Knows}`)) +
    `<p class="sc-prof__note">Changing your credentials sends them back to us for a quick check. You can keep referring while we look.</p>`;
  if (showPicker()) addPicker(ACCOUNT_FRAMES, "s10-02");
}
