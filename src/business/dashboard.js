/**
 * CONTRACTOR DASHBOARD — Figma J13-16a–e.
 *
 *   16a  review           Dashboard · review (empty)
 *   16b  live             Dashboard · approved (empty)
 *   16d  live + dialog    Dashboard · approved, first visit modal
 *   16c  declined         Dashboard · not approved
 *   16e  declined + dialog  Dashboard · not approved, first visit modal
 *   16   active        J13-16 Dashboard (Hra6K 6760:65446, 16f with &after): a working contractor with
 *                      "Needs your attention" tasks and the "How customers see you" card
 *
 * Which state: ?state=review|live|declined → else the status the application
 * saved (localStorage "hilora:biz") → else active (someone already using the
 * dashboard; the F1 flow saves "review" when the application is sent).
 * The active state's stats are filled-in sample data that agree with the
 * other pages and follow this session's changes (3 requests, Segun and Kemi
 * booked, ₦243,000 held for Funke, Segun and Kemi, 4.9
 * from 38 reviews); the frame itself still shows the empty zeros. The live / declined dialog
 * shows on the first visit in that state ("hilora:biz-seen"); ?state=…&first
 * forces it. Every element tagged data-show="<states>" is shown only in those
 * states. A "Preview state" picker (dev server or ?preview) switches frames.
 */
import { gsap } from "gsap";
import { store } from "./store.js";
import { softClose } from "./dialogs.js";
import { decision, whoApplied } from "./application.js";
import { previewPicker } from "../market/preview.js";
import { loadProfile, nameInitials, setStage, shortName, initials } from "./profile-data.js";
import { firstAccount } from "./payouts.js";
import { confetti } from "./confetti.js";
import { openRequests } from "./requests-state.js";
import { loadBookings, naira } from "./bookings-data.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const FRAMES = [
  ["active", false, "J13-16 Dashboard"],
  ["active", "after", "J13-16f Dashboard · customer view after booking"],
  ["review", false, "J13-16a Dashboard · review (empty)"],
  ["live", false, "J13-16b Dashboard · approved (empty)"],
  ["live", true, "J13-16d Dashboard · approved, first visit modal"],
  ["declined", false, "J13-16c Dashboard · not approved"],
  ["declined", true, "J13-16e Dashboard · not approved, first visit modal"],
];
const DIALOG = { live: "live-dialog", declined: "declined-dialog" };

export function initDashboard() {
  document.querySelector('[data-nav="dashboard"]')?.setAttribute("aria-current", "page");

  const params = new URLSearchParams(location.search);
  const asked = params.get("state");
  const saved = store.getJSON("hilora:biz")?.status;
  const known = (s) => s === "review" || s === "active" || s in DIALOG;
  const state = known(asked) ? asked : known(saved) ? saved : "active";
  /* the sidebar (set up after this) shows the same counts as the other pages */
  if (state === "active") Object.assign(document.body.dataset, { requests: "3", freeUsed: "2" });
  const first = asked ? params.has("first") : !!DIALOG[state] && store.get("hilora:biz-seen") !== state;

  setStage(state === "active" ? "active" : "new");
  render(state);
  if (state === "active") fillPreview();
  else fillApplicant(!asked && !!store.getJSON("hilora:biz")?.again);
  const liveBanner = document.querySelector(".bz-banner--live");
  if (state === "live" && !asked && store.get("hilora:biz-banner-closed")) liveBanner.hidden = true;
  entrance();
  if (first && DIALOG[state]) {
    store.set("hilora:biz-seen", state);
    openDialog(document.getElementById(DIALOG[state]));
  }

  /* closing the "You're live" banner folds it away and keeps it closed */
  document.querySelector("[data-banner-close]")?.addEventListener("click", () => {
    store.set("hilora:biz-banner-closed", "1");
    if (reduce()) return (liveBanner.hidden = true);
    gsap.to(liveBanner, {
      height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0, marginBottom: -20, borderWidth: 0,
      duration: 0.4, ease: "power2.inOut",
      onComplete: () => { liveBanner.hidden = true; gsap.set(liveBanner, { clearProps: "all" }); },
    });
  });

  addPicker(state, state === "active" && params.has("after") ? "after" : first && !!DIALOG[state]);
}

/* cards rise in one after another; the profile bar fills to its value */
function entrance() {
  if (reduce()) return;
  const blocks = [...document.querySelectorAll(".bz-main__body > .bz-banner:not([hidden]), .bz-stat, .bz-grid:not([hidden]) > .bz-card")];
  gsap.from(blocks, { autoAlpha: 0, y: 10, duration: 0.45, stagger: 0.05, ease: "power2.out", clearProps: "all" });
  gsap.from(".bz-setup__bar i", { scaleX: 0, duration: 0.9, delay: 0.4, ease: "power2.out" });
}

/* dialogs rise in; the picture settles with a small spring. On "You're live"
   one confetti burst comes out of the photo as it lands, then clears away. */
function openDialog(dialog) {
  softClose(dialog);
  dialog.showModal();
  if (reduce()) return;
  const art = dialog.querySelector(".bz-modal__art, .bz-modal__alert-icon");
  gsap.timeline({ delay: 0.15 })
    .fromTo(dialog, { opacity: 0, y: 16, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out", clearProps: "transform" })
    .fromTo(art, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, ease: "back.out(1.9)" }, "-=0.25")
    .call(() => {
      if (!dialog.classList.contains("bz-modal--live") || !dialog.open) return;
      const r = art.getBoundingClientRect();
      confetti({ x: r.left + r.width / 2, y: r.top + r.height * 0.45, count: 120, spread: 75 });
    }, null, "-=0.35");
}

/* J13-16 "How customers see you": the saved display title and the rating */
/* the active dashboard follows what was done on Requests and Bookings this session */
function fillCounts() {
  const stat = (k) => document.querySelector(`[data-stat="${k}"]`);
  const open = openRequests();
  stat("requests").textContent = open.length;
  const today = open.filter((r) => r.soon).length;
  stat("requests-sub").textContent = open.length ? (today ? `${today} to reply to today` : "None due today") : "All replied to";

  const all = loadBookings();
  const byId = Object.fromEntries(all.map((b) => [b.id, b]));
  const upcoming = all.filter((b) => b.state === "needs" || b.state === "confirmed").sort((a, b) => a.at - b.at);
  stat("upcoming").textContent = upcoming.length;
  const nextUp = upcoming[0];
  stat("upcoming-sub").textContent = nextUp ? `Next: ${nextUp.first}, ${nextUp.dates.split(",")[0]}` : "Nothing booked yet";
  const held = all.filter((b) => ["needs", "confirmed", "working", "check", "problem"].includes(b.state)).reduce((n, b) => n + b.amount, 0);
  stat("held").textContent = naira(held);

  const task = (k) => document.querySelector(`[data-task="${k}"]`);
  const urgent = [...open].sort((a, b) => a.due - b.due)[0];
  task("request").hidden = !urgent;
  if (urgent) task("request").querySelector("[data-task-link]").href = `/business/requests.html?job=${urgent.id}`;
  if (urgent && urgent.id !== "tobi") {
    task("request").querySelector("[data-task-sub]").textContent = `${urgent.title}, ${urgent.area} · ${urgent.dueText}`;
    task("request").querySelector("[data-task-link]").setAttribute("aria-label", `View the quote request: ${urgent.title}, ${urgent.area}`);
  }
  task("kemi").hidden = byId.kemi?.state !== "needs";
  task("funke").hidden = byId.funke?.state !== "working";
  document.querySelector("[data-tasks-none]").hidden = !!document.querySelector(".bz-task:not([hidden])");
}

/* "How customers see you": Before and After booking (J13-16, J13-16f). When it
   switches, the blur clears and the cover photo fades in; nothing else moves. */
function fillCard() {
  const p = loadProfile("active");
  const $ = (k) => document.querySelector(`[data-seen-${k}]`);
  document.querySelector("[data-greet]").textContent = p.name.split(/\s+/)[0];
  const face = $("face");
  if (p.photo) face.replaceChildren(Object.assign(new Image(), { src: p.photo, alt: "" }));
  else face.textContent = nameInitials(p.name);
  $("name").textContent = shortName(p.name);
  $("title").textContent = p.title;
  $("business").textContent = p.business;
  $("phone").textContent = p.phone;
  if (p.logo) $("logo").replaceChildren(Object.assign(new Image(), { src: p.logo, alt: "" }));
  else $("logo").textContent = initials(p.business);
  if (p.cover) $("cover").src = p.cover;
  else $("cover").remove();
  const show = (when) => {
    const after = when === "after";
    $("card").classList.toggle("is-after", after);
    document.querySelectorAll("[data-seen]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.seen === when));
    /* what's blurred is not read out either */
    document.querySelectorAll("[data-seen-biz] strong").forEach((el) => el.setAttribute("aria-hidden", !after));
    $("note").textContent = after ? "Shown once you accept their booking." : "Your business name and phone stay hidden.";
  };
  document.querySelectorAll("[data-seen]").forEach((b) => b.addEventListener("click", () => show(b.dataset.seen)));
  show(new URLSearchParams(location.search).has("after") ? "after" : "before");
}

function fillPreview() {
  fillCounts();
  fillCard();
  document.querySelector("[data-seen-stars]").innerHTML = Array.from({ length: 5 }, () =>
    '<img src="/assets/business/f7/i-star-gold.svg" width="18" height="18" alt="" />').join("");
  if (reduce()) return;
  gsap.from(".bz-task:not([hidden])", { autoAlpha: 0, x: -8, duration: 0.4, delay: 0.35, stagger: 0.07, ease: "power2.out", clearProps: "all" });
}

/* the new contractor's dashboards (16a–e) show whoever filled in the application */
function fillApplicant(again) {
  const who = whoApplied();
  const no = decision(who.trade);
  const mine = loadProfile("new");
  const words = { first: who.first, where: who.where, checking: who.checking, by: again ? "Fri 27 Nov" : "Wed 25 Nov", areas: `${who.areas.length || 1} area${who.areas.length === 1 ? "" : "s"}`, problem: no.problem, message: no.message };
  document.querySelectorAll("[data-app]").forEach((el) => (el.textContent = words[el.dataset.app]));
  const face = (el) => {
    el.textContent = mine.photo ? "" : nameInitials(mine.name);
    if (mine.photo) el.append(Object.assign(new Image(), { src: mine.photo, alt: "" }));
  };
  face(document.querySelector("[data-app-avatar]"));

  /* the checklist ticks itself off from Edit profile and Payouts; photos of work
     and a logo are for businesses, not nannies */
  if (who.care) document.querySelectorAll("[data-biz]").forEach((li) => li.remove());
  const ready = { photo: !!mine.photo, work: mine.work.length > 0, branding: !!(mine.logo && mine.cover), prices: mine.services.some((s) => s.price), payout: !!firstAccount() };
  document.querySelectorAll("[data-setup]").forEach((li) => {
    if (!ready[li.dataset.setup]) return;
    const item = li.querySelector("a");
    item.classList.remove("is-next");
    item.classList.add("is-done");
    item.querySelector(".bz-setup__text span").textContent = "Done";
    item.querySelector(".bz-setup__time").remove();
    if (li.dataset.setup === "payout") item.href = "/business/payouts.html";
  });
  if (!document.querySelector(".is-next")) document.querySelector("a.bz-setup__item:not(.is-done)")?.classList.add("is-next");
  const all = [...document.querySelectorAll(".bz-setup__item")];
  const done = `${Math.round((all.filter((i) => i.classList.contains("is-done")).length / all.length) * 100)}%`;
  document.querySelector("[data-setup-percent]").textContent = done;
  document.querySelector(".bz-setup__bar i").style.width = done;
  if (who.care) document.querySelectorAll("main, #live-dialog").forEach(families);
}
/* nannies work for families */
function families(el) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) walk.currentNode.data = walk.currentNode.data.replace(/\bCustomers\b/g, "Families").replace(/\bcustomers\b/g, "families");
}

function render(state) {
  document.body.dataset.state = state;
  document.querySelectorAll("[data-show]").forEach((el) => {
    el.hidden = !el.dataset.show.split(" ").includes(state);
  });
}

function addPicker(state, first) {
  previewPicker([["Dashboard", FRAMES.map(([, , name], i) => [String(i), name])]], String(FRAMES.findIndex(([s, f]) => s === state && f === first)), (i) => {
    const [s, f] = FRAMES[i];
    const url = new URL(location.href);
    url.searchParams.set("state", s);
    url.searchParams.delete("first");
    url.searchParams.delete("after");
    if (f) url.searchParams.set(f === "after" ? "after" : "first", "");
    location.href = url;
  }, "bz-picker");
}
