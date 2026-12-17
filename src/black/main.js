/**
 * HILORA BLACK (client side, J15) — entry point (Figma file GXTYqmOtOTaSpffO9wdeVC, page BLACK)
 *
 * Per page (body[data-page]):
 *   bk-briefs   J15-05, J15-05a/b, J15-01, J15-01a, success modal (briefs.js)
 *   bk-quote    J15-03, 03a, 03b, 03c quote (quote.js)
 *   bk-pay      J15-04, 04a to 04d, 04f pay (pay.js)
 *   bk-brief    J15-06, 06a to 06e brief states, 06g all updates (brief.js)
 *   bk-messages J15-06f messages (messages.js)
 *   bk-shortlist J15-07, 07a to 07e shortlist and its dialogs (shortlist.js)
 *   bk-shortlists J15-07f, 07g the list of shortlists (shortlists.js)
 *   bk-invoices J15-12a to 12e invoices, credit and refund (invoices.js)
 *   bk-emails J15-10a, 10b the day 5 and deadline-missed emails (static)
 * State: sessionStorage "hilora:black" (account.js). "Today" is Wed 2 Dec 2026.
 */
import "../styles/tokens.css";
import "../styles/base.css";
import "../styles/black.css";
import { applyPreview } from "./account.js";
import { initShell } from "./shell.js";

applyPreview();

const page = document.body.dataset.page;
const pages = {
  "bk-briefs": () => import("./briefs.js").then((m) => m.initBriefs()),
  "bk-quote": () => import("./quote.js").then((m) => m.initQuote()),
  "bk-pay": () => import("./pay.js").then((m) => m.initPay()),
  "bk-brief": () => import("./brief.js").then((m) => m.initBrief()),
  "bk-messages": () => import("./messages.js").then((m) => m.initMessages()),
  "bk-shortlist": () => import("./shortlist.js").then((m) => m.initShortlist()),
  "bk-shortlists": () => import("./shortlists.js").then((m) => m.initShortlists()),
  "bk-invoices": () => import("./invoices.js").then((m) => m.initInvoices()),
  "bk-emails": () => Promise.resolve(),
};
if (pages[page]) {
  pages[page]().catch((e) => console.error(e));
  initShell({ "bk-briefs": "briefs", "bk-quote": "briefs", "bk-pay": "briefs", "bk-brief": "briefs", "bk-messages": "messages", "bk-shortlist": "shortlists", "bk-shortlists": "shortlists", "bk-invoices": "invoices" }[page]);
}
