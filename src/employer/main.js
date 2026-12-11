/**
 * EMPLOYER SIDE — entry point (Figma page "employer", file xLDISIMwjbu46c6tqWy1nW)
 *
 * Per page (body[data-page]):
 *   em-join    E0-01 create your employer account, E0-01a errors (auth.js)
 *   em-verify  E0-02 check your email (auth.js)
 *   em-signin  E0-03 sign in (auth.js)
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/business.css";
import "../styles/employer.css";
import { initAuth } from "./auth.js";

const page = document.body.dataset.page;
if (page?.startsWith("em-")) initAuth(page);
