/**
 * E5-08 INTERVIEWS (Figma 851:10241): /employer/interviews.html
 *
 * Upcoming (booked, from today on), Waiting for a reply (times sent), Past.
 * Built from the account's "interviews" (messages.js keeps it); each row's
 * "Open thread" goes to the conversation in Messages.
 * Figma's dates are moved to the right weekdays for 2026: Bola is Fri 18 Dec,
 * 10:00am (Figma "Thu 18 Dec"); Segun is Thu 17 Dec, 11:00am (he wrote
 * "Thursday works for me"; Figma "Fri 19 Dec", a Saturday); Kemi was
 * Wed 2 Dec (Figma "Tue 2 Dec").
 */
import { personOf, roleOf } from "./talent.js";
import { addPicker, esc } from "./shell.js";
import { E5_FRAMES, FORMATS, TODAY, day, drawUnlocksPill, entryOf, interviews, threadOf, threadUrl, when } from "./messages.js";
import { shortlists } from "./shortlists.js";

export function initInterviews() {
  drawUnlocksPill();
  const root = document.querySelector("[data-interviews]");
  const all = Object.entries(interviews()).map(([id, iv]) => ({ id, ...iv }));
  const key = (x) => `${x.date || x.sent}T${x.start || "00:00"}`;
  const upcoming = all.filter((x) => x.state === "booked" && x.date >= TODAY).sort((a, b) => key(a).localeCompare(key(b)));
  const waiting = all.filter((x) => x.state === "proposed").sort((a, b) => key(a).localeCompare(key(b)));
  const past = all.filter((x) => x.state === "booked" && x.date < TODAY).sort((a, b) => key(b).localeCompare(key(a)));

  function row(x) {
    const p = personOf(x.id);
    const name = p?.name || x.name;
    const at = entryOf(x.id);
    const listName = (threadOf(x.id) && shortlists().find((l) => l.id === threadOf(x.id).list)?.name) || at?.list.name || x.project;
    const sub = [p ? roleOf(p) : x.role, listName].filter(Boolean);
    const right = x.state === "proposed"
      ? [x.sent === TODAY ? "Times sent today" : `Times sent ${day(x.sent, false)}`, `${x.slots.length} ${x.slots.length === 1 ? "time" : "times"} proposed`]
      : [when(x.date, x.start), FORMATS[x.format]];
    const open = p && threadOf(x.id) && !(x.state === "booked" && x.date < TODAY)
      ? `<a class="em5-iv__open" href="${threadUrl(x.id)}">Open thread<span class="sr-only"> with ${esc(name)}</span></a>`
      : "";
    return `<li class="em5-iv__row">
        ${p?.photo ? `<img class="em5-av" src="${p.photo}" width="44" height="44" alt="" />` : `<span class="em5-av" aria-hidden="true"><img src="/assets/employer/msg/person.svg" width="22" height="22" alt="" /></span>`}
        <div class="em5-iv__who"><p class="em5-iv__name">${esc(name)}</p><p class="em5-iv__sub">${sub.map(esc).join('<span aria-hidden="true"> · </span><span class="sr-only">, </span>')}</p></div>
        <p class="em5-iv__when"><strong>${esc(right[0])}</strong><span>${esc(right[1])}</span></p>
        ${open}
      </li>`;
  }
  const group = (k, title, rows) => rows.length
    ? `<section class="em5-iv__group" aria-labelledby="em5-iv-${k}"><h2 class="em5-iv__title" id="em5-iv-${k}">${title}</h2><ul class="em5-iv__list" role="list">${rows.map(row).join("")}</ul></section>`
    : "";
  root.innerHTML = upcoming.length + waiting.length + past.length
    ? group("up", "Upcoming", upcoming) + group("wait", "Waiting for a reply", waiting) + group("past", "Past", past)
    : `<div class="em5-iv__none"><h2 class="em5-iv__title">No interviews yet</h2><p>When someone accepts your request, propose interview times from your conversation in Messages.</p><a class="em-btn em-btn--ghost" href="/employer/messages.html">Go to Messages</a></div>`;

  if (import.meta.env?.DEV || new URLSearchParams(location.search).has("preview")) addPicker(E5_FRAMES, "e5-08");
}
