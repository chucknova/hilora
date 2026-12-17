/**
 * E8 COMPANY ACCOUNT (Figma 851:12888)
 *
 *   E8-01  company profile          /employer/settings.html
 *   E8-02  notifications            /employer/settings.html?tab=notifications
 *   E8-03  security                 /employer/settings.html?tab=security
 *   E8-04  close company account    "Close account" on E8-03 (…?tab=security&ask=close)
 *
 * Reached from the sidebar's Settings link and the account row at its foot.
 * Account keys (account.js):
 *   companyProfile  { industry, size, website, address, contact, phone }; missing
 *                   fields come from the E3 verification form, then Okafor's sample
 *   notify          { messages, requests, interviews, reminders, news } (booleans)
 * Closing the account empties this browser's "hilora:employer" record and goes
 * back to E0 (join). The company name and CAC number are read-only: only
 * support can change them, as the note says.
 */
import { loadAccount, saveAccount, SAMPLE } from "./account.js";
import { addPicker, esc, toast } from "./shell.js";
import { verification } from "./company.js";
import { watchFields, syncFilled, runFields, markFields, plan } from "./team.js";
import { liveCheck, busy } from "../shared/auth-kit.js";

export const SETTINGS_FRAMES = [
  ["e8-01", "E8-01 Company profile", "/employer/settings.html?company=verified"],
  ["e8-02", "E8-02 Notifications", "/employer/settings.html?tab=notifications"],
  ["e8-03", "E8-03 Security", "/employer/settings.html?tab=security"],
  ["e8-04", "E8-04 Close company account", "/employer/settings.html?tab=security&ask=close"],
];

const $ = (s, root = document) => root.querySelector(s);
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSample = () => loadAccount().company === SAMPLE.company;

/* the same lists as the E3 form (company.js) */
const OPTIONS = {
  industries: ["Logistics and transport", "Manufacturing", "Banking and finance", "Oil, gas and energy", "Retail and consumer goods", "Professional services", "Technology", "Health care", "Construction and real estate", "Agriculture", "Education", "Other"],
  sizes: ["1 to 10 people", "11 to 50 people", "51 to 200 people", "201 to 500 people", "501 to 1,000 people", "More than 1,000 people"],
};
/* Okafor Logistics as drawn in E8-01 */
const SAMPLE_PROFILE = { legalName: "Okafor Logistics Ltd", cac: "RC 1482930", industry: "Logistics and transport", size: "51 to 200 people", website: "okaforlogistics.ng", address: "14 Marina Road, Lagos Island, Lagos", contact: "Folake Okafor", phone: "0803 555 0144" };

export function companyProfile() {
  const acc = loadAccount();
  const f = verification().fields || {};
  const base = isSample() ? SAMPLE_PROFILE : { legalName: acc.company };
  const from3 = Object.fromEntries(Object.entries({ cac: f.cac, industry: f.industry, size: f.size, address: f.address, contact: f.contact, phone: f.phone }).filter(([, v]) => v));
  return { ...base, ...from3, ...acc.companyProfile };
}

/* E8-02 rows: [key, title, when, locked] */
const PREFS = [
  ["messages", "Messages", "When a professional replies"],
  ["requests", "Contact requests", "When one is accepted or declined"],
  ["interviews", "Interviews", "When a professional picks a time"],
  ["reminders", "Hiring project reminders", "On the day a reminder is due"],
  ["receipts", "Plan and receipts", "Renewal notices and invoices. Always on.", true],
  ["news", "Product news", "Occasional updates from Hilora"],
];
const NOTIFY = { messages: true, requests: true, interviews: true, reminders: true, news: false };

const PHONE_RE = /^(\+?\d[\d\s-]{6,}\d)$/;

export function initSettings() {
  const body = $(".em-acct-body");
  if (!body) return;
  const params = new URLSearchParams(location.search);

  /* ---------- the three tabs (links, so each has its own address) ---------- */
  const TABS = ["profile", "notifications", "security"];
  function show(tab, focus) {
    if (!TABS.includes(tab)) tab = "profile";
    body.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab));
    body.querySelectorAll("[data-tab]").forEach((a) => (a.dataset.tab === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    if (focus) $(`[data-panel="${tab}"] .em-acct__title`).focus();
  }
  show(params.get("tab"));
  $(".em-acct-menu").addEventListener("click", (e) => {
    const a = e.target.closest("[data-tab]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    history.pushState(null, "", a.getAttribute("href"));
    show(a.dataset.tab, true);
  });
  addEventListener("popstate", () => show(new URLSearchParams(location.search).get("tab")));

  /* ---------- E8-01 company profile ---------- */
  const pf = $("[data-profile-form]");
  pf.querySelectorAll("[data-options]").forEach((s) => {
    s.innerHTML = `<option value=""></option>${OPTIONS[s.dataset.options].map((o) => `<option>${esc(o)}</option>`).join("")}`;
  });
  const v = verification();
  const cp = companyProfile();
  const intl = v.type === "intl" && !cp.cac;
  $("[data-reg-label]").textContent = intl ? "Country of incorporation" : "CAC number";
  pf.elements.legalName.value = cp.legalName || "";
  pf.elements.reg.value = (intl ? v.fields?.country : cp.cac) || "Added when you verify";
  for (const k of ["industry", "size", "website", "address", "contact", "phone"]) pf.elements[k].value = cp[k] || "";
  watchFields(pf);

  const pill = $("[data-verify-pill]");
  const PILL = { verified: ["Verified", "is-ok"], review: ["In review", ""], declined: ["Not verified", "is-bad"], none: ["Not verified", ""], draft: ["Not verified", ""] };
  const [label, cls] = PILL[v.state] || PILL.none;
  pill.textContent = label;
  if (cls) pill.classList.add(cls);

  const rules = {
    industry: (x) => (x ? "" : "Choose your industry"),
    size: (x) => (x ? "" : "Choose how many people work at your company"),
    website: (x) => (!x || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(x) ? "" : "Enter a web address like okaforlogistics.ng"),
    address: (x) => (x ? "" : "Enter your registered address"),
    contact: (x) => (!x ? "Enter the contact person’s full name" : x.split(/\s+/).length < 2 ? "Enter their first and last name" : ""),
    phone: (x) => (!x ? "Enter a phone number" : PHONE_RE.test(x) && x.replace(/\D/g, "").length >= 10 ? "" : "Enter a Nigerian number like 0803 555 0148, or include the country code"),
  };
  liveCheck(pf, rules);
  pf.addEventListener("input", () => markFields(pf));
  pf.addEventListener("change", () => markFields(pf));
  pf.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!runFields(pf, rules)) return;
    const next = Object.fromEntries(Object.keys(rules).map((k) => [k, pf.elements[k].value.trim()]));
    const btn = pf.querySelector("[type=submit]");
    busy(btn, true);
    setTimeout(() => {
      busy(btn, false);
      saveAccount({ companyProfile: { ...loadAccount().companyProfile, ...next } });
      toast("Company profile saved.");
    }, reduce() ? 100 : 400);
  });

  /* ---------- E8-02 notifications ---------- */
  const notify = () => ({ ...NOTIFY, ...loadAccount().notify });
  const prefs = $("[data-prefs]");
  prefs.innerHTML = PREFS.map(([key, title, when, locked]) => {
    const on = locked || notify()[key];
    return `<li class="em-acct__pref">
      <div class="em-acct__pref-copy"><p class="em-acct__pref-title" id="em-n-${key}">${esc(title)}</p><p class="em-acct__pref-sub" id="em-n-${key}-when">${esc(when)}</p></div>
      <button type="button" class="em-switch em-acct__switch${locked ? " is-locked" : ""}" role="switch" aria-checked="${on}" aria-labelledby="em-n-${key}" aria-describedby="em-n-${key}-when"${locked ? ' aria-disabled="true"' : ""} data-pref="${key}"><span></span></button>
    </li>`;
  }).join("");
  prefs.addEventListener("click", (e) => {
    const sw = e.target.closest("[data-pref]");
    if (!sw) return;
    const [key, title] = PREFS.find(([k]) => k === sw.dataset.pref);
    if (sw.getAttribute("aria-disabled") === "true") return toast("Plan and receipt emails stay on, so you never miss a renewal or an invoice.");
    const on = sw.getAttribute("aria-checked") !== "true";
    sw.setAttribute("aria-checked", String(on));
    saveAccount({ notify: { ...notify(), [key]: on } });
    toast(`${esc(title)} emails ${on ? "on" : "off"}.`);
  });

  /* ---------- E8-03 password ---------- */
  const pw = $("[data-password-form]");
  watchFields(pw);
  const pwRules = {
    current: (_, raw) => (raw ? "" : "Enter your current password"),
    next: (_, raw) => (raw.length < 8 ? "Use at least 8 characters" : raw === pw.elements.current.value ? "Choose a password you haven’t used here before" : ""),
    again: (_, raw) => (!raw ? "Type the new password again" : raw !== pw.elements.next.value ? "The passwords don’t match" : ""),
  };
  liveCheck(pw, pwRules);
  pw.addEventListener("input", () => markFields(pw));
  pw.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!runFields(pw, pwRules)) return;
    const btn = pw.querySelector("[type=submit]");
    busy(btn, true);
    setTimeout(() => {
      busy(btn, false);
      pw.reset();
      syncFilled(pw);
      toast("Password updated. Use it next time you sign in.");
    }, reduce() ? 100 : 500);
  });

  /* ---------- E8-04 close the company account ---------- */
  const dlg = $("[data-close-dlg]");
  const cf = $("[data-close-form]");
  const opener = $("[data-close-open]");
  const names = () => [companyProfile().legalName, loadAccount().company].filter(Boolean).map((n) => n.trim().toLowerCase());
  const closeRules = {
    confirm: (x) => (!x ? `Type ${companyProfile().legalName || loadAccount().company} to confirm` : names().includes(x.toLowerCase()) ? "" : "That doesn’t match your company name. Check the spelling."),
  };
  liveCheck(cf, closeRules);
  cf.addEventListener("input", () => markFields(cf));
  watchFields(cf);
  function openClose() {
    cf.reset();
    cf.elements.confirm.removeAttribute("aria-invalid");
    $("#em-acct-confirm-err").hidden = true;
    markFields(cf);
    syncFilled(cf);
    $("[data-close-text]").textContent = `This cancels your ${plan().name} plan and removes your shortlists, notes and hiring projects. You can’t undo it.`;
    dlg.showModal();
    cf.elements.confirm.focus();
  }
  opener.addEventListener("click", openClose);
  dlg.querySelectorAll("[data-close-x]").forEach((b) => b.addEventListener("click", () => dlg.close()));
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  dlg.addEventListener("close", () => opener.focus());
  cf.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!runFields(cf, closeRules)) return;
    const yes = cf.querySelector("[type=submit]");
    busy(yes, true);
    yes.setAttribute("aria-label", "Closing your company account");
    setTimeout(() => {
      sessionStorage.removeItem("hilora:employer");
      location.replace("/employer/join.html");
    }, reduce() ? 300 : 900);
  });

  /* ---------- preview ---------- */
  const ask = params.get("ask");
  if (ask === "close" && params.get("tab") === "security") openClose();
  if (params.has("ask")) {
    params.delete("ask");
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
  }
  if (import.meta.env?.DEV || params.has("preview")) {
    const tab = params.get("tab");
    addPicker(SETTINGS_FRAMES, ask === "close" ? "e8-04" : tab === "notifications" ? "e8-02" : tab === "security" ? "e8-03" : "e8-01");
  }
}
