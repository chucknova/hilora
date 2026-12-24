/**
 * The "Preview state" picker (bottom right) for reviewers: jump to any step
 * without waiting for it. It shows on the dev server, or once a page has been
 * opened with ?preview (remembered for the tab, so it follows you from page to
 * page).
 *
 *   previewPicker(groups, now, onPick, look)
 *     groups: [[heading, [[value, label], …]], …]
 *     look: the class name ("bz-picker" on the contractor side)
 *   returns { set(value) }
 */
function on() {
  try {
    if (new URLSearchParams(location.search).has("preview")) sessionStorage.setItem("hilora:preview", "1");
    if (sessionStorage.getItem("hilora:preview")) return true;
  } catch {}
  return !!import.meta.env?.DEV;
}

export function previewPicker(groups, now, onPick, look = "jb-picker") {
  if (!on()) return { set() {} };
  const wrap = document.createElement("label");
  wrap.className = look;
  wrap.innerHTML = `<span>Preview state</span><select>${groups
    .map(([heading, list]) => `<optgroup label="${heading}">${list.map(([v, label]) => `<option value="${v}">${label}</option>`).join("")}</optgroup>`)
    .join("")}</select>`;
  document.body.appendChild(wrap);
  const select = wrap.querySelector("select");
  select.value = now;
  select.addEventListener("change", () => onPick(select.value));
  return { set: (v) => (select.value = v) };
}

/** A pop-up blocks the page behind it, so the picker moves into it while it's open. */
export function pickerTo(dialog) {
  const box = document.querySelector(".bz-picker, .jb-picker");
  if (!box) return;
  dialog.append(box);
  dialog.addEventListener("close", () => document.body.append(box), { once: true });
}

/** Every step a booking can be at, in order (job.js and job-other.js). */
export const BOOKING_STEPS = [
  ["waiting", "Waiting for the contractor to accept"], ["booked", "Booked, starts soon"], ["working", "Work in progress"],
  ["check", "Check the work"], ["problem", "Problem reported"], ["done-review", "Done, leave a review"], ["done-reviewed", "Done, reviewed"],
  ["done-auto", "Done automatically"], ["resolved", "Resolved after a report"], ["cancelled", "Cancelled by you"], ["not-confirmed", "Contractor didn’t accept"],
];
