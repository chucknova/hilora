/**
 * PROFESSIONAL SIDE — entry point (Figma page "professionals", node 4610:777,
 * file xLDISIMwjbu46c6tqWy1nW)
 *
 * Per page (body[data-page]):
 *   pro-start   P0-02, P0-04, P0-05, P1-01, P1-01a, P1-01b (start.js)
 *   pro-verify  P1-02, P1-02a, P1-02b (verify.js)
 *   pro-signin  P1-03 (verify.js)
 *   pro-back    P1-05 (verify.js)
 *   pro-build   F2 build your profile, P2-01 to P2-08 (build.js)
 *   pro-dash    F3 wait for verification, P3-01 to P3-07, P3-04a (dashboard.js)
 *   pro-ref-email  F4 P4-01 the email to the referee (reference.js)
 *   pro-ref     F4 the referee's form and end states, P4-02 to P4-08 (reference.js)
 *   pro-dash    also F5 P5-01 approved and P5-05 you're live (dashboard.js)
 *   pro-pay     F5 checkout, P5-02 to P5-04 (checkout.js)
 *   pro-dash    also F6 the live dashboard, P6-01 to P6-03 (home.js)
 *   pro-resume  F6 P6-04 your résumé (resume.js)
 *   pro-requests, pro-request, pro-interviews  F7 P7-01 to P7-04, P7-07 (talk.js)
 *   pro-messages  F7 P7-05, P7-06 (talk-messages.js)
 *   pro-settings  F10 P10-01 to P10-03 settings and your data (settings.js)
 *   pro-bye    F10 P10-04, P10-05 account deleted, feedback (settings.js)
 *   pro-emails  F11 P11-01 to P11-12 the emails (emails.js), ?m=1..12
 *   pro-boost  F9 P9-01 to P9-04 boost the profile (boost.js)
 *   pro-profile  F8 P8-01 to P8-04, P8-06, P8-07 edit the profile (edit.js);
 *                P8-05 paused is on the dashboard (home.js)
 * P0-01 (how will you use Hilora?) is business/join.html?as=professional.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/business.css";
import "../styles/auth.css";
import "../styles/pro.css";
import "../styles/build.css";
import "../styles/dash.css";
import "../styles/reference.css";
import "../styles/pay.css";
import "../styles/home.css";
import "../styles/talk.css";
import "../styles/edit.css";
import "../styles/boost.css";
import "../styles/settings.css";
import "../styles/emails.css";
import { initStart } from "./start.js";
import { initVerifyPages } from "./verify.js";
import { initBuild } from "./build.js";
import { initDashboard } from "./dashboard.js";
import { initReference, initReferenceEmail } from "./reference.js";
import { initCheckout } from "./checkout.js";
import { initResume } from "./resume.js";
import { initRequests, initRequest, initInterviews } from "./talk.js";
import { initMessages } from "./talk-messages.js";
import { initProfile } from "./edit.js";
import { initBoost } from "./boost.js";
import { initSettings, initGoodbye } from "./settings.js";
import { initEmails } from "./emails.js";

const page = document.body.dataset.page;

/* phones: the sidebar folds into a Menu button */
const sideMenu = document.querySelector("[data-side-menu]");
sideMenu?.addEventListener("click", () => {
  const open = sideMenu.getAttribute("aria-expanded") !== "true";
  sideMenu.setAttribute("aria-expanded", String(open));
  sideMenu.closest(".pd-side").classList.toggle("is-open", open);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && sideMenu?.getAttribute("aria-expanded") === "true") {
    sideMenu.click();
    sideMenu.focus();
  }
});
if (page === "pro-start") initStart();
else if (page === "pro-build") initBuild();
else if (page === "pro-dash") initDashboard();
else if (page === "pro-ref") initReference();
else if (page === "pro-ref-email") initReferenceEmail();
else if (page === "pro-pay") initCheckout();
else if (page === "pro-resume") initResume();
else if (page === "pro-requests") initRequests();
else if (page === "pro-request") initRequest();
else if (page === "pro-messages") initMessages();
else if (page === "pro-interviews") initInterviews();
else if (page === "pro-profile") initProfile();
else if (page === "pro-boost") initBoost();
else if (page === "pro-settings") initSettings();
else if (page === "pro-bye") initGoodbye();
else if (page === "pro-emails") initEmails();
else if (page?.startsWith("pro-")) initVerifyPages(page);
