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

const page = document.body.dataset.page;
if (page === "em-search") {
  initShell("search");
  initSearch();
} else if (page === "em-profile") {
  initShell("search");
  initSearch({ picker: false });
  initProfile();
} else if (page === "em-saved") {
  initShell("search");
  initSaved();
} else if (page?.startsWith("em-")) initAuth(page);
