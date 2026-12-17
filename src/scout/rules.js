/**
 * S10-03 SCOUT RULES (Figma Scout page, frame 874:743). "I've read the rules" ticks "Read the scout
 * rules" on the dashboard checklist (account.checklist.rules) and says so in a toast.
 * Parked: "Read the full scout terms" (no terms page designed).
 * Reached from the dashboard checklist, the S7-04 banner's "Read the scout rules" and the application's
 * "scout rules" link.
 */
import { checklist, saveAccount } from "./account.js";
import { addPicker, showPicker } from "./shell.js";
import { scToast } from "./toast.js";
import { ACCOUNT_FRAMES } from "./settings.js";

export function initRules() {
  document.querySelector("[data-read]").addEventListener("click", () => {
    saveAccount({ checklist: { ...checklist(), rules: true } });
    scToast({ title: "Thanks for reading", text: "We’ve ticked “Read the scout rules” on your dashboard." });
  });
  if (showPicker()) addPicker(ACCOUNT_FRAMES, "s10-03");
}
