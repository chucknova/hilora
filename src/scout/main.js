/**
 * SCOUT SIDE (HR Scouts) — entry point (Figma file Hra6KtMeScsHpwKLPYlD3m)
 *
 * Per page (body[data-page]):
 *   sc-apply      S1-02 to S1-05 the scout application (apply.js); S1-01 is the
 *                 shared /business/join.html?as=scout
 *   sc-dashboard  S0-01 to S0-04 dashboard (dashboard.js)
 *   sc-mandates   S2-01 to S2-03 mandates, S3-01 to S3-03 refer a candidate (mandates.js)
 *   sc-referrals  S4-01 to S4-01b, S4-07 your referrals (referrals.js)
 *   sc-settings   S10-01 settings (settings.js)
 *   sc-profile    S10-02 your profile (profile.js)
 *   sc-rules      S10-03 scout rules (rules.js)
 *   sc-payouts    S5-01 to S5-05 payouts and the payout account (payouts.js)
 *   sc-referral   S4-02 to S4-10 one referral: status, details, activity, withdraw (referral.js)
 * The signed-in shell reuses dash.css (pd-app) and the employer sidebar
 * styles (em.css); the application reuses the contractor's (business.css).
 * State: sessionStorage "hilora:scout" (account.js). "Today" is Wed 16 Dec 2026.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/business.css";
import "../styles/auth.css";
import "../styles/dash.css";
import "../styles/em.css";
import "../styles/em-home.css";
import "../styles/em-mandates.css";
import "../styles/settings.css";
import "../styles/scout.css";
import { applyPreview } from "./account.js";
import { initShell } from "./shell.js";
import { initApply } from "./apply.js";
import { initDashboard } from "./dashboard.js";
import { initMandates } from "./mandates.js";
import { initReferrals } from "./referrals.js";
import { initReferral } from "./referral.js";
import { initPayouts } from "./payouts.js";
import { initSettings } from "./settings.js";
import { initProfile } from "./profile.js";
import { initRules } from "./rules.js";

const page = document.body.dataset.page;
applyPreview();
if (page === "sc-apply") {
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());
  initApply();
} else if (page === "sc-dashboard") {
  initShell("dashboard");
  initDashboard();
} else if (page === "sc-mandates") {
  initShell("mandates");
  initMandates();
} else if (page === "sc-referrals") {
  initShell("referrals");
  initReferrals();
} else if (page === "sc-referral") {
  initShell("referrals");
  initReferral();
} else if (page === "sc-payouts") {
  initShell("payouts");
  initPayouts();
} else if (page === "sc-settings") {
  initShell("settings");
  initSettings();
} else if (page === "sc-profile") {
  initShell("profile");
  initProfile();
} else if (page === "sc-rules") {
  initShell("profile");
  initRules();
}
