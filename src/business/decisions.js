/**
 * The contractor's questions before something that's hard to undo, worded the
 * same wherever it happens (Bookings, the booking page, Requests).
 */
import { confirmFirst } from "../confirm.js";
import { naira } from "./bookings-data.js";
import { loadPlan, planStatus } from "./plan.js";

export function askAccept(b) {
  const plan = loadPlan();
  const left = plan.of - plan.freeUsed;
  return confirmFirst({
    title: `Accept ${b.first}’s booking?`,
    points: [
      `You’ll be expected on ${b.startDay} at ${b.startTime}`,
      ...(planStatus(plan) === "free" ? [left === 1 ? "This uses your last free booking" : `This uses 1 of your ${left} free bookings`] : []),
      "Cancelling later counts against you. 3 cancellations in 90 days pauses your profile",
    ],
    yes: "Accept booking",
  });
}
export const askDecline = (b) => confirmFirst({
  title: `Decline ${b.first}’s booking?`,
  text: `${b.first} gets the full ${naira(b.amount)} back. You can’t undo this.`,
  yes: "Decline booking", no: "Keep booking", danger: true,
});
