/**
 * E3 VERIFY YOUR COMPANY (Figma 851:5924)
 *
 *   E3-01  verify prompt (modal)   Message or Shortlist while the company isn't
 *                                  verified (profile panel, search cards), or
 *                                  /employer/profile.html?id=amaka&ask=verify
 *   E3-02  verify your company     /employer/verify-company.html
 *   E3-02a international company   /employer/verify-company.html?type=intl
 *   E3-03  company in review       search page banner after submitting
 *   E3-04  company verified        search page banner (?company=verified to preview)
 *   E3-05  company not verified    search page banner (?company=declined to preview);
 *                                  "Fix and resubmit" reopens the form with the reason
 *
 * State lives in the account's "verification" key (see account.js). Preview
 * URLs carry ?company=none|review|verified|declined, which sets that state
 * first, so each frame opens the same way from a fresh tab.
 */
import { loadAccount, saveAccount } from "./account.js";
import { addPicker, esc, toast } from "./shell.js";

export const VERIFY_FRAMES = [
  ["e3-01", "E3-01 Verify prompt", "/employer/profile.html?plan=sample&id=amaka&ask=verify&company=none"],
  ["e3-02", "E3-02 Verify your company", "/employer/verify-company.html?company=none"],
  ["e3-02a", "E3-02a International company", "/employer/verify-company.html?type=intl&company=none"],
  ["e3-03", "E3-03 Company in review", "/employer/search.html?company=review"],
  ["e3-04", "E3-04 Company verified", "/employer/search.html?company=verified"],
  ["e3-05", "E3-05 Company not verified", "/employer/search.html?company=declined"],
];

const STATES = ["none", "draft", "review", "verified", "declined"];
const DECLINED_REASON = { ng: "The CAC number doesn’t match the company name. Check it and send it again.", intl: "The certificate doesn’t match the company name. Check it and send it again." };

export function verification() {
  const v = loadAccount().verification || {};
  return { state: "none", type: "ng", fields: {}, ...v };
}
export const isVerified = () => verification().state === "verified";
function setVerification(patch) {
  return saveAccount({ verification: { ...verification(), ...patch } }).verification;
}

/* dev preview: ?company=<state> sets the state before the page draws */
export function applyPreviewState() {
  const want = new URLSearchParams(location.search).get("company");
  if (!STATES.includes(want)) return;
  const v = verification();
  if (want === "declined") setVerification({ state: "declined", reason: DECLINED_REASON[v.type] || DECLINED_REASON.ng });
  else if (want === "none") saveAccount({ verification: undefined });
  else setVerification({ state: want, dismissed: false });
}
export const isVerifyPreview = () => {
  const p = new URLSearchParams(location.search);
  return p.has("company") || p.get("ask") === "verify";
};
export function verifyPickerKey() {
  const p = new URLSearchParams(location.search);
  if (p.get("ask") === "verify") return "e3-01";
  if (document.body.dataset.page === "em-verify-company") return p.get("type") === "intl" ? "e3-02a" : "e3-02";
  return { review: "e3-03", verified: "e3-04", declined: "e3-05" }[verification().state] || "e3-01";
}

/* ---------- E3-03 / E3-04 / E3-05 status banner (search page, above the results) ---------- */
export function initVerifyBanner() {
  const slot = document.querySelector("[data-verify-banner]");
  if (!slot) return;
  const v = verification();
  const acc = loadAccount();
  let html = "";
  if (v.state === "review")
    html = `<div class="em-vb em-vb--review">
      <img class="em-vb__icon" src="/assets/employer/v/clock.svg" width="36" height="36" alt="" />
      <div class="em-vb__text"><p class="em-vb__title">Your company is in review. We’ll email you when it’s done.</p><p>You can keep browsing. Messaging and shortlists open once we’ve approved it.</p></div>
      <a href="#" class="em-vb__link" data-parked>View details<span class="sr-only"> of your company check</span></a>
    </div>`;
  else if (v.state === "verified" && !v.dismissed)
    html = `<div class="em-vb em-vb--ok">
      <span class="em-vb__icon em-vb__icon--ok" aria-hidden="true"><img src="/assets/employer/v/tick.svg" width="20" height="20" alt="" /></span>
      <div class="em-vb__text"><p class="em-vb__title">Your Business, ${esc(acc.company)} is verified.</p><p><a href="/employer/shortlists.html">Go to shortlists</a></p></div>
      <button type="button" class="em-vb__close" aria-label="Dismiss" data-verify-dismiss><img src="/assets/employer/v/dismiss.svg" width="20" height="20" alt="" /></button>
    </div>`;
  else if (v.state === "declined")
    html = `<div class="em-vb em-vb--declined">
      <span class="em-vb__icon em-vb__icon--bad" aria-hidden="true">!</span>
      <div class="em-vb__text"><p class="em-vb__title">We couldn’t verify your company.</p><p class="em-vb__reason">${esc(v.reason || DECLINED_REASON[v.type] || DECLINED_REASON.ng)}</p></div>
      <a href="/employer/verify-company.html" class="em-vb__fix">Fix and resubmit</a>
    </div>`;
  slot.innerHTML = html;
  slot.hidden = !html;
  slot.querySelector("[data-verify-dismiss]")?.addEventListener("click", () => {
    setVerification({ dismissed: true });
    slot.hidden = true;
    slot.innerHTML = "";
    document.querySelector("[data-count]")?.focus?.();
  });
}

/* ---------- E3-01 verify prompt ---------- */
/* Anything marked data-needs-verify="message|shortlist" (with data-person="<first name>")
   opens the prompt until the company is verified. Once verified, Shortlist
   opens E4-02 (shortlists.js); Message is parked until E5 is built. */
export function initVerifyPrompt() {
  const dlg = document.querySelector("[data-verify-prompt]");
  if (!dlg) return;
  const title = dlg.querySelector("[data-verify-prompt-title]");
  let back = null;

  function open(action = "message", person = "Amaka", from = null) {
    title.textContent = `Verify your company to ${action === "shortlist" ? "shortlist" : "message"} ${person}`;
    back = from;
    dlg.showModal();
    dlg.querySelector(".em-vp__go").focus();
  }
  dlg.querySelector("[data-verify-prompt-close]").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
  dlg.addEventListener("close", () => back?.focus());

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-needs-verify]");
    if (!btn) return;
    const { state } = verification();
    if (state === "verified") return; /* Shortlist opens E4-02 (shortlists.js); Message waits for E5 */
    e.preventDefault();
    e.stopPropagation();
    if (state === "review") return toast("Your company is in review. Messaging and shortlists open once we’ve approved it.");
    open(btn.dataset.needsVerify, btn.dataset.person, btn);
  }, true);

  const p = new URLSearchParams(location.search);
  if (p.get("ask") === "verify" && !isVerified()) {
    const person = document.querySelector("[data-needs-verify]")?.dataset.person || "Amaka";
    open("message", person, document.querySelector('[data-needs-verify="message"]'));
  }
}

/* ---------- E3-02 / E3-02a the form ---------- */
const OPTIONS = {
  industries: ["Logistics and transport", "Manufacturing", "Banking and finance", "Oil, gas and energy", "Retail and consumer goods", "Professional services", "Technology", "Health care", "Construction and real estate", "Agriculture", "Education", "Other"],
  sizes: ["1 to 10 people", "11 to 50 people", "51 to 200 people", "201 to 500 people", "501 to 1,000 people", "More than 1,000 people"],
  countries: ["United Kingdom", "United States", "Canada", "Ghana", "South Africa", "Kenya", "United Arab Emirates", "Germany", "Netherlands", "France", "China", "India", "Other"],
};
const FIELDS = { ng: ["cac", "industry", "size", "address", "contact", "phone"], intl: ["certificate", "country", "industry", "size", "address", "agent", "agentEmail", "contact", "phone"] };
const MSG = {
  cac: "Enter your CAC registration number, like RC 1234567",
  cacBad: "Enter the number as it appears on your CAC certificate, like RC 1234567",
  certificate: "Upload your certificate of incorporation",
  country: "Choose the country your company is registered in",
  industry: "Choose your industry",
  size: "Choose how many people work at your company",
  address: "Enter your registered address",
  agent: "Enter the name of your Nigerian entity or agent",
  agentEmail: "Enter your agent’s email",
  agentEmailBad: "Enter an email address like name@company.com",
  contact: "Enter the contact person’s full name",
  contactShort: "Enter their first and last name",
  phone: "Enter a phone number",
  phoneBad: "Enter a Nigerian number like 0803 555 0148, or include the country code",
};

export function initVerifyForm() {
  const form = document.querySelector("[data-verify-form]");
  if (!form) return;
  const params = new URLSearchParams(location.search);
  const v = verification();
  const acc = loadAccount();
  /* the variant: the link or the picker's ?type, else what they sent last time */
  const type = params.get("type") === "intl" || (!params.has("type") && v.type === "intl") ? "intl" : "ng";
  const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  form.elements.company.value = acc.company;
  form.querySelectorAll("[data-only]").forEach((el) => (el.hidden = el.dataset.only !== type));
  /* hidden fields shouldn't block or be sent */
  form.querySelectorAll("[data-only] :is(input, select)").forEach((el) => (el.disabled = el.closest("[data-only]").dataset.only !== type));
  const sw = form.querySelector("[data-switch]");
  if (type === "intl") {
    sw.textContent = "Registered in Nigeria? Use your CAC number instead";
    sw.href = "/employer/verify-company.html?type=ng";
  }
  /* keep the preview flag when switching, so the picker stays */
  if (params.has("preview")) sw.href += "&preview";

  form.querySelectorAll("select[data-options]").forEach((s) => {
    s.innerHTML = `<option value=""></option>${OPTIONS[s.dataset.options].map((o) => `<option>${esc(o)}</option>`).join("")}`;
  });

  /* floating labels */
  const fill = (el) => el.closest(".em-field")?.classList.toggle("is-filled", !!el.value);
  form.querySelectorAll(".em-field :is(input, select)").forEach(fill);

  /* ---------- certificate upload: Choose file → uploading bar → View / Replace ---------- */
  const fileBox = form.querySelector("[data-file]");
  const fileInput = form.querySelector("[data-file-input]");
  const fileName = form.querySelector("[data-file-name]");
  const fileMeta = form.querySelector("[data-file-meta]");
  const fileLabel = form.querySelector("[data-file-label]");
  const fileView = form.querySelector("[data-file-view]");
  let fileUrl = "";
  let certificate = "";
  function showFile(name, size) {
    certificate = name;
    fileName.textContent = name;
    fileMeta.innerHTML = `<span>${esc(size)}</span><span class="em-file__ok"><img src="/assets/employer/v/ok.svg" width="16" height="16" alt="" />Uploaded</span>`;
    fileBox.classList.remove("is-empty", "is-invalid");
    fileLabel.textContent = "Replace";
    fileView.hidden = !fileUrl;
  }
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (!/^(application\/pdf|image\/(jpeg|png))$/.test(file.type)) return err("certificate", "Upload your certificate as a PDF, JPG or PNG");
    if (file.size > 10 * 1048576) return err("certificate", `That file is ${(file.size / 1048576).toFixed(1)} MB. Upload one up to 10 MB`);
    err("certificate", "");
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    fileUrl = URL.createObjectURL(file);
    const size = `${Math.max(0.1, file.size / 1048576).toFixed(1)} MB`;
    if (reduce()) return showFile(file.name, size);
    fileName.textContent = file.name;
    fileMeta.textContent = "Uploading…";
    fileBox.classList.remove("is-empty", "is-invalid");
    fileBox.classList.add("is-uploading");
    setTimeout(() => {
      fileBox.classList.remove("is-uploading");
      showFile(file.name, size);
    }, 900);
  });
  fileView.addEventListener("click", (e) => {
    e.preventDefault();
    if (fileUrl) window.open(fileUrl, "_blank", "noopener");
  });

  /* ---------- what they saved or sent before (their own answers, not prefill) ---------- */
  const saved = v.type === type ? v.fields || {} : {};
  for (const k of FIELDS[type]) {
    if (k === "certificate") continue;
    const el = form.elements[k];
    if (el && saved[k]) {
      el.value = saved[k];
      fill(el);
    }
  }
  if (saved.certificate) showFile(saved.certificate, saved.certificateSize || "");

  /* E3-05: the reason it was declined, on the field it's about */
  if (v.state === "declined") {
    const box = form.querySelector("[data-declined]");
    box.hidden = false;
    box.querySelector("[data-declined-reason]").textContent = v.reason || DECLINED_REASON[type];
    if (type === "ng" && saved.cac) err("cac", `This doesn’t match ${acc.company} on the CAC register. Check the number on your certificate`);
  }

  /* ---------- checks ---------- */
  function err(name, msg) {
    const note = form.querySelector(`#em-vc-${name === "certificate" ? "doc" : name}-err`);
    if (!note) return;
    note.textContent = msg;
    note.hidden = !msg;
    const holder = name === "certificate" ? fileBox : form.elements[name]?.closest(".em-field");
    holder?.classList.toggle("is-invalid", !!msg);
    if (name !== "certificate") form.elements[name]?.setAttribute("aria-invalid", String(!!msg));
  }
  const val = (k) => (form.elements[k]?.value || "").trim();
  function problem(k) {
    const x = k === "certificate" ? certificate : val(k);
    if (!x) return MSG[k];
    if (k === "cac" && !/^(RC|BN|IT)?\s*-?\s*\d{4,8}$/i.test(x)) return MSG.cacBad;
    if (k === "agentEmail" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(x)) return MSG.agentEmailBad;
    if (k === "contact" && x.split(/\s+/).length < 2) return MSG.contactShort;
    if (k === "phone") {
      const d = x.replace(/[\s()-]/g, "");
      if (!/^(0[789][01]\d{8}|\+?234[789][01]\d{8}|\+\d{8,15})$/.test(d)) return MSG.phoneBad;
    }
    return "";
  }
  form.addEventListener("input", (e) => {
    fill(e.target);
    if (e.target.name && e.target.closest(".is-invalid")) err(e.target.name, "");
  });
  form.addEventListener("change", (e) => {
    fill(e.target);
    if (e.target.name && e.target.tagName === "SELECT") err(e.target.name, "");
  });

  function values() {
    const out = { certificate, certificateSize: certificate ? fileMeta.querySelector("span")?.textContent || "" : "" };
    for (const k of FIELDS[type]) if (k !== "certificate") out[k] = val(k);
    return out;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let first = null;
    for (const k of FIELDS[type]) {
      const msg = problem(k);
      err(k, msg);
      if (msg && !first) first = k;
    }
    if (first) {
      const target = first === "certificate" ? fileInput : form.elements[first];
      (first === "certificate" ? fileBox : target).scrollIntoView({ block: "center", behavior: reduce() ? "auto" : "smooth" });
      target.focus({ preventScroll: true });
      return;
    }
    setVerification({ state: "review", type, fields: values(), reason: "", dismissed: false });
    /* E3-03: back to search, where the in-review banner shows */
    location.assign(`/employer/search.html${params.has("preview") ? "?preview" : ""}`);
  });

  form.querySelector("[data-later]").addEventListener("click", () => {
    const keep = v.state === "declined" ? "declined" : "draft";
    setVerification({ state: keep, type, fields: values() });
    toast("Saved. Finish it any time from Message or Shortlist on a profile.");
  });

  if (import.meta.env?.DEV || params.has("preview")) addPicker(VERIFY_FRAMES, verifyPickerKey());
}
