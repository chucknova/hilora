import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Tiny HTML include: `<!-- @include partials/name.html -->` is replaced with
 * that file's contents (paths are relative to the project root). Used for the
 * header and footer shared by the marketplace pages.
 */
const htmlIncludes = () => ({
  name: "html-includes",
  transformIndexHtml: {
    order: "pre",
    handler: (html) =>
      html.replace(/<!--\s*@include\s+(\S+)\s*-->/g, (_, file) => readFileSync(resolve(__dirname, file), "utf8")),
  },
});

export default defineConfig({
  plugins: [htmlIncludes()],
  server: { watch: { ignored: ["**/figma-exports/**"] } },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        "contractors/index": resolve(__dirname, "contractors/index.html"),
        "contractors/results": resolve(__dirname, "contractors/results.html"),
        "contractors/profile": resolve(__dirname, "contractors/profile.html"),
        "contractors/quotes": resolve(__dirname, "contractors/quotes.html"),
        "contractors/checkout": resolve(__dirname, "contractors/checkout.html"),
        "contractors/booking": resolve(__dirname, "contractors/booking.html"),
        "contractors/jobs": resolve(__dirname, "contractors/jobs.html"),
        "contractors/messages": resolve(__dirname, "contractors/messages.html"),
        "business/join": resolve(__dirname, "business/join.html"),
        "business/apply": resolve(__dirname, "business/apply.html"),
        "business/dashboard": resolve(__dirname, "business/dashboard.html"),
        "business/requests": resolve(__dirname, "business/requests.html"),
        "business/messages": resolve(__dirname, "business/messages.html"),
        "business/bookings": resolve(__dirname, "business/bookings.html"),
        "business/booking": resolve(__dirname, "business/booking.html"),
        "business/checkout": resolve(__dirname, "business/checkout.html"),
        "business/subscription": resolve(__dirname, "business/subscription.html"),
        "business/payouts": resolve(__dirname, "business/payouts.html"),
        "business/profile": resolve(__dirname, "business/profile.html"),
        "business/reviews": resolve(__dirname, "business/reviews.html"),
        "employer/join": resolve(__dirname, "employer/join.html"),
        "employer/verify": resolve(__dirname, "employer/verify.html"),
        "employer/sign-in": resolve(__dirname, "employer/sign-in.html"),
        "employer/search": resolve(__dirname, "employer/search.html"),
        "employer/saved-searches": resolve(__dirname, "employer/saved-searches.html"),
        "employer/profile": resolve(__dirname, "employer/profile.html"),
        "employer/verify-company": resolve(__dirname, "employer/verify-company.html"),
        "employer/shortlists": resolve(__dirname, "employer/shortlists.html"),
        "employer/shortlist": resolve(__dirname, "employer/shortlist.html"),
        "employer/emails": resolve(__dirname, "employer/emails.html"),
        "employer/plans": resolve(__dirname, "employer/plans.html"),
        "employer/confirm-plan": resolve(__dirname, "employer/confirm-plan.html"),
        "employer/billing": resolve(__dirname, "employer/billing.html"),
        "employer/team": resolve(__dirname, "employer/team.html"),
        "employer/accept-invite": resolve(__dirname, "employer/accept-invite.html"),
        "employer/settings": resolve(__dirname, "employer/settings.html"),
        "employer/messages": resolve(__dirname, "employer/messages.html"),
        "employer/interviews": resolve(__dirname, "employer/interviews.html"),
        "employer/mandates": resolve(__dirname, "employer/mandates.html"),
        "employer/pay-bounty": resolve(__dirname, "employer/pay-bounty.html"),
        "employer/dashboard": resolve(__dirname, "employer/dashboard.html"),
        "scout/apply": resolve(__dirname, "scout/apply.html"),
        "scout/dashboard": resolve(__dirname, "scout/dashboard.html"),
        "scout/mandates": resolve(__dirname, "scout/mandates.html"),
        "scout/referrals": resolve(__dirname, "scout/referrals.html"),
        "scout/referral": resolve(__dirname, "scout/referral.html"),
        "professional/start": resolve(__dirname, "professional/start.html"),
        "professional/verify": resolve(__dirname, "professional/verify.html"),
        "professional/sign-in": resolve(__dirname, "professional/sign-in.html"),
        "professional/welcome-back": resolve(__dirname, "professional/welcome-back.html"),
        "professional/build": resolve(__dirname, "professional/build.html"),
        "professional/dashboard": resolve(__dirname, "professional/dashboard.html"),
        "professional/reference": resolve(__dirname, "professional/reference.html"),
        "professional/reference-email": resolve(__dirname, "professional/reference-email.html"),
        "professional/checkout": resolve(__dirname, "professional/checkout.html"),
        "professional/resume": resolve(__dirname, "professional/resume.html"),
        "professional/requests": resolve(__dirname, "professional/requests.html"),
        "professional/request": resolve(__dirname, "professional/request.html"),
        "professional/messages": resolve(__dirname, "professional/messages.html"),
        "professional/interviews": resolve(__dirname, "professional/interviews.html"),
        "professional/profile": resolve(__dirname, "professional/profile.html"),
        "professional/boost": resolve(__dirname, "professional/boost.html"),
        "professional/settings": resolve(__dirname, "professional/settings.html"),
        "professional/goodbye": resolve(__dirname, "professional/goodbye.html"),
        "professional/emails": resolve(__dirname, "professional/emails.html"),
      },
    },
  },
});
