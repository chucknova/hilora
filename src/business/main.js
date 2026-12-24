/**
 * CONTRACTOR SIDE — entry point (Figma page "Contractor", file xLDISIMwjbu46c6tqWy1nW)
 *
 * Per page (body[data-page]):
 *   join       J13-01 choose account type; P0-01 with ?as=professional
 *   apply      J13-02 to J13-05 the three-step application (apply.js)
 *   dashboard  J13-16a–e dashboard states (dashboard.js)
 *   requests   J13-06/07/19 requests and their chats, one page (requests.js, conversations.js)
 *   bookings   J13-08 your bookings (bookings.js)
 *   booking    J13-09 booking detail, J13-10 mark as done, J13-10b waiting,
 *              J14-04a–d problem reported and your response, J14-05a–e outcome (booking.js)
 *   checkout   J13-12 subscription checkout (checkout.js); J13-11/12b live in bookings.js
 *   subscription  J13-13a/13/13b plan active, payment failed, lapsed (subscription.js)
 *   payouts    J13-14 first time, J13-14b add payout account, J13-15 payouts (payouts.js)
 *   profile    J13-17 edit your profile (profile.js); J13-16 working dashboard is in dashboard.js
 *   reviews    J13-18 to J13-18d ratings and reviews, reply, report (reviews.js)
 * The newer frames (J13-06 onwards) are in file GXTYqmOtOTaSpffO9wdeVC.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/business.css";
import "../styles/photo-viewer.css";
import "../styles/chat.css";
import "../styles/confirm.css";
import { initApply } from "./apply.js";
import { initDashboard } from "./dashboard.js";
import { initSidebar } from "./sidebar.js";
import { initRequests } from "./requests.js";
import { initBookings } from "./bookings.js";
import { initBooking } from "./booking.js";
import { initCheckout } from "./checkout.js";
import { initSubscription } from "./subscription.js";
import { initPayouts } from "./payouts.js";
import { initProfile, pickProfile } from "./profile.js";
import { initReviews } from "./reviews.js";

const page = document.body.dataset.page;
/* P0-01 is the same page with "I'm a professional" picked: ?as=professional (or hiring, scout) */
if (page === "join") {
  const as = new URLSearchParams(location.search).get("as");
  const card = as && document.querySelector(`.bz-type[data-type="${as}"]`);
  if (card) document.querySelectorAll(".bz-type").forEach((c) => c.classList.toggle("is-picked", c === card));
}
/* the dashboard picks its state first, which sets the sidebar's counts */
if (page === "dashboard") initDashboard();
if (page === "profile") pickProfile();
if (document.querySelector(".bz-side")) initSidebar();
if (page === "apply") initApply();
if (page === "requests") initRequests();
if (page === "bookings") initBookings();
if (page === "booking") initBooking();
if (page === "checkout") initCheckout();
if (page === "subscription") initSubscription();
if (page === "payouts") initPayouts();
if (page === "profile") initProfile();
if (page === "reviews") initReviews();
