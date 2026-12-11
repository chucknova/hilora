/**
 * PROFESSIONAL SIDE — entry point (Figma page "professionals", node 4610:777,
 * file xLDISIMwjbu46c6tqWy1nW)
 *
 * Per page (body[data-page]):
 *   pro-start   P0-02, P0-04, P0-05, P1-01, P1-01a, P1-01b (start.js)
 *   pro-verify  P1-02, P1-02a, P1-02b (verify.js)
 *   pro-signin  P1-03 (verify.js)
 *   pro-back    P1-05 (verify.js)
 *   pro-build   F2 build your profile, P2-01 to P2-06a (build.js)
 *   pro-dash    F3 wait for verification, P3-01 to P3-09a (dashboard.js)
 * P0-01 (how will you use Hilora?) is business/join.html?as=professional.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/business.css";
import "../styles/auth.css";
import "../styles/pro.css";
import "../styles/build.css";
import "../styles/dash.css";
import { initStart } from "./start.js";
import { initVerifyPages } from "./verify.js";
import { initBuild } from "./build.js";
import { initDashboard } from "./dashboard.js";

const page = document.body.dataset.page;
if (page === "pro-start") initStart();
else if (page === "pro-build") initBuild();
else if (page === "pro-dash") initDashboard();
else if (page?.startsWith("pro-")) initVerifyPages(page);
