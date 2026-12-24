/**
 * E1-01a choose professions: disciplines on the left, job titles on the right.
 * Nothing changes on the page until "Show … professionals"; Clear unticks all.
 */
import { esc } from "./shell.js";
import { searchTitles } from "../pro/disciplines.js";
import { GROUPS, profession, valueOf } from "./professions.js";

/* titles that match what's typed, no graduate track, no repeats */
export function findProfessions(text) {
  const q = text.trim();
  if (q.length < 2) return null;
  return [...new Set(searchTitles(q).filter((t) => !t.graduate).map((t) => valueOf(t.title)))].map(profession);
}
export const profCheck = (o, checked, attr = "") =>
  `<li><label class="em-check"><input type="checkbox" ${attr} value="${esc(o.v)}"${checked ? " checked" : ""} /><span class="em-check__box" aria-hidden="true"></span><span class="em-check__label">${esc(o.label)}</span><span class="em-check__n"><span class="sr-only">, </span>${o.n}<span class="sr-only"> people</span></span></label></li>`;

export function openProfessions({ selected, totalFor, onApply, from }) {
  const dlg = document.querySelector("[data-profs]");
  const find = dlg.querySelector("[data-profs-q]");
  const rail = dlg.querySelector("[data-profs-rail]");
  const jump = dlg.querySelector("[data-profs-select]");
  const pane = dlg.querySelector("[data-profs-pane]");
  const go = dlg.querySelector("[data-profs-go]");
  const pick = new Set(selected);
  const firstPick = profession([...pick][0]);
  let at = Math.max(0, GROUPS.findIndex((g) => g.name === (firstPick?.discipline || "Finance, banking and insurance")));
  let all = false;
  find.value = "";

  const chosenIn = (g) => g.all.filter((o) => pick.has(o.v)).length;
  function drawRail() {
    const searching = !!findProfessions(find.value);
    rail.innerHTML = GROUPS.map((g, i) => {
      const n = chosenIn(g);
      return `<li><button type="button" data-at="${i}"${i === at && !searching ? ' aria-current="true"' : ""}>${esc(g.name)}${n ? `<span>${n}<span class="sr-only"> chosen</span></span>` : ""}</button></li>`;
    }).join("");
    jump.innerHTML = GROUPS.map((g, i) => `<option value="${i}"${i === at ? " selected" : ""}>${esc(g.name)}${chosenIn(g) ? ` (${chosenIn(g)})` : ""}</option>`).join("");
  }
  function drawPane() {
    const hits = findProfessions(find.value);
    const g = GROUPS[at];
    /* ticked titles are never hidden behind "Show all" */
    const list = hits ? hits.slice(0, 40) : all ? g.all : g.all.filter((o) => g.first.includes(o) || pick.has(o.v));
    pane.innerHTML = `<h3 id="em-profs-h" tabindex="-1">${hits ? `Job titles matching “${esc(find.value.trim())}”` : esc(g.name)}</h3>
      ${list.length ? `<ul role="list" aria-labelledby="em-profs-h">${list.map((o) => profCheck(o, pick.has(o.v))).join("")}</ul>` : `<p class="em-profs__none">No job titles match. Try a shorter word, or pick a discipline.</p>`}
      ${!hits && list.length < g.all.length ? `<button type="button" class="em-link" data-profs-all>Show all ${g.all.length} titles</button>` : ""}`;
  }
  function drawGo() {
    const n = pick.size ? totalFor(pick) : 0;
    go.textContent = pick.size ? `Show ${n} professional${n === 1 ? "" : "s"}` : "Show all professionals";
  }
  function goTo(i) {
    at = i;
    all = false;
    find.value = "";
    drawRail();
    drawPane();
    pane.scrollTop = 0;
  }
  rail.onclick = (e) => {
    const b = e.target.closest("[data-at]");
    if (!b) return;
    goTo(Number(b.dataset.at));
    rail.querySelector(`[data-at="${at}"]`).focus({ preventScroll: true });
  };
  jump.onchange = () => goTo(Number(jump.value));
  find.oninput = () => {
    drawRail();
    drawPane();
    pane.scrollTop = 0;
  };
  pane.onchange = (e) => {
    const { value, checked } = e.target;
    checked ? pick.add(value) : pick.delete(value);
    const top = rail.scrollTop;
    drawRail();
    rail.scrollTop = top;
    drawGo();
  };
  pane.onclick = (e) => {
    if (!e.target.closest("[data-profs-all]")) return;
    all = true;
    drawPane();
    pane.querySelector("h3").focus({ preventScroll: true });
  };
  dlg.querySelector("[data-profs-clear]").onclick = () => {
    pick.clear();
    drawRail();
    drawPane();
    drawGo();
  };
  dlg.querySelectorAll("[data-profs-close]").forEach((b) => (b.onclick = () => dlg.close()));
  /* braces matter: an onclick that returns false cancels the click, ticks included */
  dlg.onclick = (e) => {
    if (e.target === dlg) dlg.close();
  };
  dlg.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    dlg.close();
    onApply(pick);
  };
  dlg.onclose = () => from()?.focus();
  drawRail();
  drawPane();
  drawGo();
  dlg.showModal();
  find.focus();
  /* keep the chosen discipline in view */
  const cur = rail.querySelector("[aria-current]");
  if (cur) rail.scrollTop = cur.offsetTop - rail.clientHeight / 2 + cur.clientHeight / 2;
}
