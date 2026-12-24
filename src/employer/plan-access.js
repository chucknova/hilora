/**
 * Who a plan can open (E1-01b to E1-01d). Starter: up to 2 years' experience,
 * Growth: up to 5, Enterprise: everyone. The mapping is Figma's proposal and is
 * waiting for the client. With no plan yet, search works as on Starter, the
 * plan the free month is on. People already on the employer's shortlists or in
 * their messages stay open whatever the plan.
 *
 * In production the server must leave out the name, employer and original photo
 * of anyone above the plan; here a pre-blurred copy (`blur`) stands in.
 */
import { loadAccount } from "./account.js";
import { planNow } from "./billing.js";
import { SHORTLISTS } from "./talent.js";

const UP_TO = { starter: 2, growth: 5, enterprise: Infinity };
const LEVELS = { starter: ["entry"], growth: ["entry", "mid"], enterprise: ["entry", "mid", "senior", "exec"] };

export const planCover = () => (planNow().state === "none" ? "starter" : planNow().id in UP_TO ? planNow().id : "growth");
export const levelsCovered = () => LEVELS[planCover()];

function known() {
  const acc = loadAccount();
  return new Set([...(acc.shortlists || SHORTLISTS).flatMap((l) => l.people.map((e) => e.id)), ...(acc.released || []), ...(acc.threads || []).map((t) => t.id)]);
}
/* the plan this person needs ("growth" or "enterprise"), or null if they're open */
export function planNeeded(p) {
  if (p.years == null || p.placed || p.years <= UP_TO[planCover()] || known().has(p.id)) return null;
  return p.years <= UP_TO.growth ? "growth" : "enterprise";
}
