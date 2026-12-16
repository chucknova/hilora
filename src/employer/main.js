/**
 * EMPLOYER SIDE — entry point (Figma file GXTYqmOtOTaSpffO9wdeVC, page "Employer" 723:2925)
 *
 * Per page (body[data-page]):
 *   em-join    E0-01 create your employer account, E0-01a errors (auth.js)
 *   em-verify  E0-02 check your email (auth.js)
 *   em-signin  E0-03 sign in (auth.js)
 *   em-search  E1-01 to E1-05 search talent, graduates, signed out, save search (search.js)
 *   em-saved   E1-06 saved searches (saved.js)
 *   em-profile E2-01, E2-01a, E2-01b profile view, a panel over the search results (profile.js)
 *   em-verify-company  E3-02, E3-02a verify your company (company.js); E3-01's prompt
 *              and the E3-03/04/05 status banner show on em-search and em-profile
 * The signed-in shell (sidebar, top bar) reuses the professional side's
 * pd-app styles from dash.css; employer pages add em.css.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/business.css";
import "../styles/auth.css";
import "../styles/dash.css";
import "../styles/em.css";
import { initAuth } from "./auth.js";
import { initShell } from "./shell.js";
import { initSearch } from "./search.js";
import { initSaved } from "./saved.js";
import { initProfile } from "./profile.js";
import { applyPreviewState, initVerifyBanner, initVerifyPrompt, initVerifyForm } from "./company.js";

const page = document.body.dataset.page;
applyPreviewState();
if (page === "em-search") {
  initShell("search");
  initSearch();
  initVerifyBanner();
  initVerifyPrompt();
} else if (page === "em-profile") {
  initShell("search");
  initSearch({ picker: false });
  initVerifyBanner();
  initProfile();
  initVerifyPrompt();
} else if (page === "em-verify-company") {
  initShell("search");
  initVerifyForm();
} else if (page === "em-saved") {
  initShell("search");
  initSaved();
} else if (page?.startsWith("em-")) initAuth(page);
