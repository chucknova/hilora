/**
 * EMPLOYER SIDE — entry point (Figma file GXTYqmOtOTaSpffO9wdeVC, page "Employer" 723:2925)
 *
 * Per page (body[data-page]):
 *   em-join    E0-01 create your employer account, E0-01a errors (auth.js)
 *   em-verify  E0-02 check your email (auth.js)
 *   em-signin  E0-03 sign in (auth.js)
 *   em-search  E1-01 to E1-05 search talent, graduates, signed out, save search (search.js)
 *   em-saved   E1-06 saved searches (saved.js)
 *   em-emails  E9-01 to E9-12, E11-08 to E11-10 the emails, ?m=1..15 (emails.js)
 *   em-profile E2-01, E2-01a, E2-01b profile view, a panel over the search results (profile.js)
 *   em-verify-company  E3-02, E3-02a verify your company (company.js); E3-01's prompt
 *              and the E3-03/04/05 status banner show on em-search and em-profile
 *   em-shortlists  E4-01 shortlists (shortlists.js)
 *   em-shortlist   E4-01a one shortlist: E4-01b menus, E4-05 panel, E4-06, E4-07;
 *              E4-02 save to a shortlist opens on em-search and em-profile
 *   em-team    E7-01 to E7-04 team, invite, remove, no seats left (team.js)
 *   em-accept-invite  E7-05 accept an invite, signed out (team.js)
 *   em-settings  E8-01 to E8-04 company profile, notifications, security, close (settings.js)
 *   em-plans / em-confirm-plan / em-billing  E6 plan and billing (billing.js); E6-06's
 *              plan-ended banner shows on em-search; openOutOfUnlocks() is E6-05
 *   em-messages   E5-02 to E5-07 messages, E5-05 propose interview (messages.js);
 *              E5-01's request form opens on em-profile (Message)
 *   em-interviews E5-08 interviews (interviews.js)
 *   em-mandates   E11-01 to E11-05a scout mandates: list, post, detail, panel (mandates.js);
 *              E11-06/07 (scout tag, bounty on Mark as hired) live in em-shortlist
 *   em-pay-bounty E11-08 pay the scout bounty (mandates.js; E6 checkout layout, no shell)
 *   em-dashboard  E10-01 to E10-03 home: needs you, coming up, shortlists (home.js)
 * The signed-in shell (sidebar, top bar) reuses the professional side's
 * pd-app styles from dash.css; employer pages add em.css.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/business.css";
import "../styles/auth.css";
import "../styles/dash.css";
import "../styles/em.css";
import "../styles/em-shortlists.css";
import "../styles/em-emails.css";
import "../styles/em-billing.css";
import "../styles/em-team.css";
import "../styles/em-settings.css";
import "../styles/em-messages.css";
import "../styles/em-mandates.css";
import "../styles/em-home.css";
import { initAuth } from "./auth.js";
import { initShell } from "./shell.js";
import { initSearch } from "./search.js";
import { initSaved } from "./saved.js";
import { initEmails } from "./emails.js";
import { initProfile } from "./profile.js";
import { applyPreviewState, initVerifyBanner, initVerifyPrompt, initVerifyForm } from "./company.js";
import { applySample, initSaveToShortlist, initShortlists, initShortlist } from "./shortlists.js";
import { applyPlanPreview, initPlans, initConfirmPlan, initBilling, initPlanBanner, initOutOfUnlocksPreview } from "./billing.js";
import { applyTeamSample, initTeam, initAcceptInvite } from "./team.js";
import { initSettings } from "./settings.js";
import { applyE5Preview, initMessageButtons, initMessages } from "./messages.js";
import { initInterviews } from "./interviews.js";
import { applyMandatePreview, initMandates, initPayBounty } from "./mandates.js";
import { applyHomePreview, initHome } from "./home.js";

const page = document.body.dataset.page;
applyHomePreview(); /* E10 ?home=: first, so the other preview flags below apply on top */
applyPreviewState();
applySample();
applyPlanPreview();
applyTeamSample();
applyE5Preview();
applyMandatePreview();
if (page === "em-search") {
  initShell("search");
  initSearch();
  initVerifyBanner();
  initPlanBanner();
  initVerifyPrompt();
  initSaveToShortlist();
} else if (page === "em-profile") {
  initShell("search");
  initSearch({ picker: false });
  initVerifyBanner();
  initProfile();
  initVerifyPrompt();
  initSaveToShortlist();
  initMessageButtons(); /* E5-01 */
} else if (page === "em-messages") {
  initShell("messages");
  initMessages();
} else if (page === "em-interviews") {
  initShell("interviews");
  initInterviews();
} else if (page === "em-mandates") {
  initShell("mandates");
  initMandates();
} else if (page === "em-pay-bounty") {
  initPayBounty(); /* checkout layout: no shell */
} else if (page === "em-shortlists") {
  initShell("shortlists");
  initShortlists();
} else if (page === "em-shortlist") {
  initShell("shortlists");
  initShortlist();
} else if (page === "em-verify-company") {
  initShell("search");
  initVerifyForm();
} else if (page === "em-saved") {
  initShell("search");
  initSaved();
} else if (page === "em-plans") {
  initShell("billing");
  initPlans();
} else if (page === "em-confirm-plan") {
  initConfirmPlan(); /* checkout layout: no shell */
} else if (page === "em-billing") {
  initShell("billing");
  initBilling();
} else if (page === "em-team") {
  initShell("team");
  initTeam();
} else if (page === "em-accept-invite") {
  initAcceptInvite(); /* E7-05: signed out, like E0 */
} else if (page === "em-settings") {
  initShell("settings");
  initSettings();
} else if (page === "em-dashboard") {
  initShell("dashboard");
  initHome();
} else if (page === "em-emails") {
  initEmails(); /* E9 emails: no shell, a mock of the inbox view */
} else if (page?.startsWith("em-")) initAuth(page);
initOutOfUnlocksPreview(); /* E6-05 preview: ?outofunlocks */
