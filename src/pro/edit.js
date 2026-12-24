/**
 * F8 EDIT THE PROFILE AND STAY VERIFIED (professional/profile.html), Figma
 * "Professional · F8", section 4628:12843. Data: edit-data.js.
 *
 *   P8-01  the sections: verified ones (checked again before they show)
 *          and ones that update straight away
 *   P8-02  a verified section's side panel, "Send for checking" (edit-panels.js)
 *   P8-03  a change being checked: the blue banner and "Being checked";
 *          P8-03a opens it again with "Withdraw change"
 *   P8-04  ICAN runs out on 31 Dec: the amber banner, "Upload renewal" opens
 *          the credentials panel on the certificate
 *   P8-06  summary, skills (P8-06a) and preferences (P8-06b) save straight
 *          away, with the P8-07 toast. Skills and preferences are F3's panels
 *          (dash-panels.js) with F8's titles.
 * ?edit=<section> opens a panel on arrival (the picker frames, "View change").
 * P8-05, the profile paused, is on the dashboard (home.js).
 */
import { loadPro, savePro } from "./account.js";
import { esc, wordCount } from "./profile.js";
import { setError } from "../shared/auth-kit.js";
import { grow, watchFields } from "./build-ui.js";
import { initSkills, initPrefs } from "./dash-panels.js";
import { livePage } from "./talk.js";
import { initEditPanel } from "./edit-panels.js";
import { VERIFIED, INSTANT, TITLES, SAMPLE_PREFS, current, rowSub, rowStatus, pendingWords, skillsOf } from "./edit-data.js";
import { sampleSkills, icanEnds } from "./home-data.js";

const $ = (s, root = document) => root.querySelector(s);
const MIN_WORDS = 150;
const MAX_WORDS = 250;
const CHEV = `<img class="pe-row__chev" src="/assets/pro/edit/chev.svg" width="20" height="20" alt="" />`;

export function initProfile() {
  const page = livePage("profile");
  if (!page) return;
  const { home, announce } = page;
  /* a live profile always has skills and preferences (F3); fill Amaka's where this browser has none */
  const pro0 = loadPro();
  if (!pro0.skills?.length) savePro({ skills: [...sampleSkills(pro0)] });
  if (!pro0.prefs?.salary) savePro({ prefs: { ...SAMPLE_PREFS, move: `No, ${current(pro0).city || "Lagos"} only` } });

  /* ---------- P8-07 toast ---------- */
  const toastEl = $("[data-toast]");
  let toastTimer;
  function toast(title, text) {
    clearTimeout(toastTimer);
    $("[data-toast-title]").textContent = title;
    $("[data-toast-text]").textContent = text;
    toastEl.hidden = false;
    toastEl.classList.remove("is-in");
    void toastEl.offsetWidth;
    toastEl.classList.add("is-in");
    announce(`${title}. ${text}`);
    toastTimer = setTimeout(() => (toastEl.hidden = true), 6000);
  }
  $("[data-toast-close]").addEventListener("click", () => {
    clearTimeout(toastTimer);
    toastEl.hidden = true;
  });

  /* ---------- banners (P8-03, P8-04) ---------- */
  function drawBanner() {
    const h = home();
    const words = pendingWords(h);
    const first = VERIFIED.find(([k]) => h.pending?.[k])?.[0];
    const parts = [];
    if (words) {
      parts.push(`<div class="pe-banner pe-banner--info">
        <img class="pe-banner__icon" src="/assets/pro/edit/clock.svg" width="36" height="36" alt="" />
        <div class="pe-banner__copy"><p class="pe-banner__title">We’re checking your updated ${esc(words)}.</p><p class="pe-banner__text">Employers see your current version until we approve it, usually within 2 working days.</p></div>
        <button type="button" class="pe-banner__link" data-open="${first}" aria-haspopup="dialog">View change<span class="sr-only">: ${esc(TITLES[first].toLowerCase())}</span></button>
      </div>`);
    }
    if (icanEnds(loadPro())) {
      parts.push(`<div class="pe-banner pe-banner--warn">
        <span class="pe-banner__mark" aria-hidden="true">!</span>
        <div class="pe-banner__copy"><p class="pe-banner__title">Your ICAN membership expires on 31 December.</p><p class="pe-banner__text">Upload your renewal so your credentials stay verified.</p></div>
        <button type="button" class="pe-pillbtn" data-open="credentials" aria-haspopup="dialog">Upload renewal</button>
      </div>`);
    }
    $("[data-banners]").innerHTML = parts.join("");
  }

  /* ---------- the rows (P8-01) ---------- */
  function row(key, title, sub, status) {
    return `<li><button type="button" class="pe-row" data-open="${key}" aria-haspopup="dialog"${key === "skills" ? " data-open-skills" : key === "prefs" ? " data-open-prefs" : ""}>
      <span class="pe-row__copy"><span class="pe-row__title">${esc(title)}</span><span class="pe-row__sub">${esc(sub)}</span></span>
      ${status ? `<span class="pe-row__status is-${status[1]}">${esc(status[0])}</span>` : ""}${CHEV}</button></li>`;
  }
  function drawRows() {
    const pro = loadPro();
    $("[data-rows-verified]").innerHTML = VERIFIED.map(([k, t]) => row(k, t, rowSub(pro, k), rowStatus(pro, k))).join("");
    $("[data-rows-instant]").innerHTML = INSTANT.map(([k, t, sub]) => row(k, t, sub || rowSub(pro, k))).join("");
  }
  const draw = () => {
    drawBanner();
    drawRows();
  };

  /* ---------- verified sections ---------- */
  const edit = initEditPanel({
    onDone(sec, what) {
      draw();
      $(`.pe-row[data-open="${sec}"]`)?.focus();
      if (what === "sent") toast("Sent for checking", "Employers see your current version until we approve it.");
      else toast("Change withdrawn", "Employers still see your current version.");
    },
  });

  /* ---------- P8-06 summary ---------- */
  const sumPanel = $("[data-summary-panel]");
  const sumForm = $("[data-summary-form]");
  const sumArea = sumForm.elements.summary;
  const sumCount = $("[data-summary-count]");
  watchFields(sumForm);
  let sumTried = false;
  function countWords(quiet) {
    const n = wordCount(sumArea.value);
    sumCount.textContent = `${n} of ${MIN_WORDS} to ${MAX_WORDS} words`;
    let problem = "";
    if (n < MIN_WORDS) problem = `Add at least ${MIN_WORDS - n} more ${MIN_WORDS - n === 1 ? "word" : "words"} to save.`;
    else if (n > MAX_WORDS) problem = `Take out ${n - MAX_WORDS} ${n - MAX_WORDS === 1 ? "word" : "words"} to save.`;
    setError(sumArea, sumTried ? problem : "");
    if (!quiet && problem) sumArea.focus();
    return !problem;
  }
  sumArea.addEventListener("input", () => countWords(true));
  sumForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sumTried = true;
    if (!countWords(false)) return;
    const pro = loadPro();
    const text = sumArea.value.trim();
    if (pro.profile) savePro({ profile: { ...pro.profile, summary: text } });
    else savePro({ summary: text });
    sumPanel.close();
    toast("Summary saved", "Employers see the update straight away.");
  });
  function openSummary() {
    const pro = loadPro();
    sumArea.value = current(pro).summary;
    sumArea.closest(".bz-input").classList.add("is-filled");
    sumTried = false;
    countWords(true);
    sumPanel.showModal();
    grow(sumArea);
    sumArea.focus();
    sumArea.setSelectionRange(0, 0);
    sumArea.scrollTop = 0;
  }

  /* ---------- P8-06a, P8-06b: F3's panels, saving straight away ---------- */
  const skills = initSkills({ announce, onSave: () => {
    drawRows();
    toast("Skills saved", "Employers see the update straight away.");
  } });
  const prefs = initPrefs({ announce, onSave: () => {
    drawRows();
    toast("Preferences saved", "Employers see the update straight away.");
  } });

  /* ---------- opening ---------- */
  function open(key, from) {
    if (key === "summary") openSummary();
    else if (key === "skills") skills.open();
    else if (key === "prefs") prefs.open();
    else edit.open(key, from);
    if (["summary", "skills", "prefs"].includes(key)) lastInstant = from;
  }
  let lastInstant = null;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open]");
    if (b) open(b.dataset.open, b.closest(".pe-row") ? b : $(`.pe-row[data-open="${b.dataset.open}"]`));
  });
  for (const d of [sumPanel, $("[data-skills-panel]"), $("[data-prefs-panel]")]) {
    d.addEventListener("click", (e) => (e.target === d || e.target.closest("[data-close]")) && d.close());
    d.addEventListener("close", () => {
      (lastInstant || $(`.pe-row[data-open="${d === sumPanel ? "summary" : d.matches("[data-skills-panel]") ? "skills" : "prefs"}"]`))?.focus();
      lastInstant = null;
    });
  }

  draw();
  const params = new URLSearchParams(location.search);
  const ask = params.get("edit");
  if (ask && TITLES[ask]) {
    params.delete("edit");
    history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
    open(ask, $(`.pe-row[data-open="${ask}"]`));
  }
}
