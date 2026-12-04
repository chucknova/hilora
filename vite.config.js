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
      },
    },
  },
});
