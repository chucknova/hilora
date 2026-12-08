/**
 * BOOKING DETAIL — Figma J13-09 (in progress), J13-10 (mark the job as done),
 * J13-10b (waiting for the customer to confirm).
 *
 * /business/booking.html?b=<id>. Funke's booking (the default) is the design's
 * own; the confirmed, needs-you, paid and cancelled states have no frames and
 * are filled in from the same cards.
 */
import { gsap } from "gsap";
import { loadBookings, saveBooking, naira, stamp, clock } from "./bookings-data.js";
import { fadeClose, riseOpen } from "./dialogs.js";
import { initToast } from "./toast.js";
import { needsPlan } from "./plan.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ORDER = ["booked", "working", "check", "done"];
/* per state: steps done, the current step, and the cards on the right */
const VIEW = {
  needs: { done: 0, now: "booked", cards: ["confirm"] },
  confirmed: { done: 1, now: null, cards: ["update", "last"] },
  working: { done: 1, now: "working", cards: ["update", "last", "finish"] },
  check: { done: 2, now: "check", cards: ["waiting", "last"] },
  paid: { done: 4, now: null, cards: ["paid", "last"] },
  cancelled: { done: 0, now: null, cards: ["cancelled"] },
};
const CHECK_ICON = "/assets/business/f3/i-check.svg";

export function initBooking() {
  const id = new URLSearchParams(location.search).get("b") || "funke";
  const all = loadBookings();
  const b = all.find((x) => x.id === id) || all.find((x) => x.id === "funke");
  const toast = initToast();
  const $ = (s, root = document) => root.querySelector(s);
  const set = (key, text) => document.querySelectorAll(`[data-b="${key}"]`).forEach((el) => (el.textContent = text));
  const card = (k) => $(`[data-b-card="${k}"]`);
  let photos = []; // object URLs chosen for the next update (this page only)
  let lastPhotoUrls = null;

  function patch(p) {
    Object.assign(b, p);
    saveBooking(b.id, p);
  }

  /* ---------- render the current state ---------- */
  function render() {
    const v = VIEW[b.state];
    document.title = `${b.title} · Hilora`;
    set("title", b.title);
    set("sub", `Booking ${b.ref} · ${b.short}, ${b.area}`);
    set("initial", b.first[0]);
    set("name", b.name);
    set("first", b.first);
    set("she", b.she);
    set("her", b.her);
    set("address", b.address || "");
    set("dates", b.dates);
    const phone = $('[data-b="phone"]');
    phone.textContent = b.phone || "";
    phone.href = b.phone ? `tel:${b.phone.replace(/\s/g, "")}` : "";

    const [title, sub] = status();
    set("status", title);
    set("statusSub", sub);
    $("[data-track]").querySelectorAll("li").forEach((li, i) => {
      const step = ORDER[i];
      const isDone = i < v.done;
      const isNow = step === v.now;
      li.className = isDone ? "is-done" : isNow ? "is-now" : "";
      /* finished steps show a tick, as Working does in J13-10b */
      li.querySelector("i").style.setProperty("--shape", isDone ? `url(${CHECK_ICON})` : "var(--icon)");
      if (isNow) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });

    card("customer").hidden = b.state === "cancelled";
    const [payTitle, payText] = payment();
    set("payTitle", payTitle);
    set("payText", payText);

    ["confirm", "update", "waiting", "paid", "cancelled", "last", "finish"].forEach((k) => (card(k).hidden = !v.cards.includes(k)));
    if (b.state === "needs") set("confirmText", `${b.first} booked and paid. Confirm by ${b.confirmBy} or the booking is cancelled and ${b.she} gets a full refund.`);
    if (b.state === "check") set("held", `${naira(b.amount)} is paid to you when ${b.first} confirms, or automatically on ${b.autoPay}`);
    if (b.state === "paid") {
      set("paidText", `${b.first} confirmed the job and rated you ${b.rating} stars.`);
      set("paidPill", `${naira(b.amount)} paid to your bank on ${b.paidOn}`);
    }
    if (b.state === "cancelled") set("reason", b.reason);
    renderLast();
  }

  function status() {
    switch (b.state) {
      case "needs": return ["Waiting for you to confirm", `Confirm by ${b.confirmBy}.`];
      case "confirmed": return ["Booked", `Starts ${b.dates}.`];
      case "working": return ["Work in progress", `Day ${b.day} of ${b.days}. Finishes ${b.ends}.`];
      case "check": return [`Waiting for ${b.first} to confirm`, `You marked the job as done on ${b.markedAt}. ${hoursLeft()} hours left.`];
      case "paid": return ["Paid", `${naira(b.amount)} paid to your bank on ${b.paidOn}.`];
      default: return ["Cancelled", b.reason];
    }
  }
  function payment() {
    if (b.state === "paid") return [`${naira(b.amount)} paid to you`, `Sent to your bank on ${b.paidOn}`];
    if (b.state === "cancelled") return [`${naira(b.amount)} refunded to ${b.first}`, "Cancelled bookings aren’t paid"];
    if (b.state === "check") return [`${naira(b.amount)} held for you`, `Paid when ${b.first} confirms, or automatically after 48 hours`];
    return [`${naira(b.amount)} held for you`, "Paid to your bank when the job is done"];
  }
  function hoursLeft() {
    if (!b.markedTs) return 47;
    return Math.max(1, 48 - Math.floor((Date.now() - b.markedTs) / 3.6e6));
  }

  function renderLast() {
    const last = b.updates[b.updates.length - 1];
    if (!last) return (card("last").hidden = true);
    const final = b.state === "check" || b.state === "paid";
    set("lastTitle", final ? "Your final update" : "Your last update");
    set("lastWhen", last.when);
    set("lastText", last.text);
    $('[data-b="lastText"]').hidden = !last.text;
    const ul = $("[data-last-photos]");
    const urls = last === b.updates[b.updates.length - 1] && lastPhotoUrls ? lastPhotoUrls : null;
    const n = urls ? urls.length : last.photos || 0;
    ul.hidden = n === 0;
    ul.innerHTML = Array.from({ length: n }, (_, i) => urls
      ? `<li><img src="${urls[i]}" alt="Photo ${i + 1} from your update" class="is-real" /></li>`
      : `<li><img src="/assets/business/f3/i-photo.svg" width="22" height="22" alt="Photo ${i + 1} from your update" /></li>`).join("");
  }

  /* ---------- J13-09 send an update ---------- */
  const form = $("[data-update]");
  const textarea = $("#update-text");
  const thumbs = $("[data-update-photos]");
  const err = $("#update-err");
  const clearErr = () => { textarea.classList.remove("is-invalid"); textarea.removeAttribute("aria-invalid"); err.hidden = true; };
  $("[data-update-files]").addEventListener("change", (e) => {
    addPhotos(photos, e.target.files, thumbs);
    if (photos.length) clearErr();
    e.target.value = "";
  });
  thumbs.addEventListener("click", (e) => removePhoto(e, photos, thumbs));
  textarea.addEventListener("input", clearErr);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = textarea.value.trim();
    if (!text && !photos.length) {
      textarea.classList.add("is-invalid");
      textarea.setAttribute("aria-invalid", "true");
      err.hidden = false;
      textarea.focus();
      if (!reduce()) gsap.fromTo(textarea, { x: 0 }, { keyframes: { x: [-5, 5, -3, 3, 0] }, duration: 0.35, ease: "none", clearProps: "transform" });
      return;
    }
    const btn = form.querySelector('[type="submit"]');
    btn.classList.add("is-busy");
    setTimeout(() => {
      btn.classList.remove("is-busy");
      lastPhotoUrls = photos.length ? [...photos] : null;
      patch({ updates: [...b.updates, { text, when: `Today, ${clock()}`, photos: photos.length }] });
      textarea.value = "";
      photos = [];
      drawThumbs(photos, thumbs);
      renderLast();
      card("last").hidden = false;
      if (!reduce()) gsap.fromTo(card("last"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out", clearProps: "all" });
      toast({ title: `Update sent to ${b.first}`, text: `It’s in ${b.her} booking and messages.` });
    }, reduce() ? 0 : 600);
  });

  /* ---------- J13-10 mark the job as done ---------- */
  const dialog = $("#done-dialog");
  const doneForm = $("[data-done-form]");
  const doneList = $("[data-done-photos]");
  let donePhotos = [];
  $("[data-open-done]").addEventListener("click", () => {
    donePhotos = [];
    drawThumbs(donePhotos, doneList);
    riseOpen(dialog);
    $("[data-autofocus]", dialog).focus();
  });
  dialog.querySelectorAll("[data-close]").forEach((x) => x.addEventListener("click", () => fadeClose(dialog)));
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); fadeClose(dialog); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) fadeClose(dialog); });
  $("[data-done-files]").addEventListener("change", (e) => {
    addPhotos(donePhotos, e.target.files, doneList);
    e.target.value = "";
  });
  doneList.addEventListener("click", (e) => removePhoto(e, donePhotos, doneList));

  doneForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const btn = doneForm.querySelector('[type="submit"]');
    if (btn.classList.contains("is-busy")) return;
    btn.classList.add("is-busy");
    setTimeout(() => {
      btn.classList.remove("is-busy");
      const now = new Date();
      const auto = new Date(now.getTime() + 48 * 3.6e6);
      const last = b.updates[b.updates.length - 1];
      /* the photos from the dialog join your latest update, which becomes the final one */
      const updates = [...b.updates];
      if (donePhotos.length) {
        lastPhotoUrls = [...donePhotos];
        updates[updates.length - 1] = { ...(last || { text: "" }), when: stamp(now), photos: donePhotos.length };
      } else if (last) updates[updates.length - 1] = { ...last, when: stamp(now) };
      patch({ state: "check", markedAt: stamp(now), markedTs: now.getTime(), autoPay: stamp(auto), updates });
      fadeClose(dialog, () => {
        render();
        swapIn();
        toast({ title: "Job marked as done", text: `${b.first} has 48 hours to check the work.` });
      });
    }, reduce() ? 0 : 700);
  });

  /* ---------- needs-you: confirm / decline ---------- */
  $("[data-confirm]").addEventListener("click", (e) => {
    /* free bookings used up: the J13-11 paywall lives on Your bookings */
    if (needsPlan()) {
      location.href = `/business/bookings.html?paywall=${b.id}`;
      return;
    }
    const btn = e.currentTarget;
    btn.classList.add("is-busy");
    setTimeout(() => {
      btn.classList.remove("is-busy");
      patch({ state: "confirmed" });
      render();
      swapIn();
      toast({ title: "Booking confirmed", text: `${b.first} can see you’re coming on ${b.startDay} at ${b.startTime}.` });
    }, reduce() ? 0 : 600);
  });
  $("[data-decline]").addEventListener("click", () => {
    const before = { state: b.state };
    patch({ state: "cancelled", reason: `You declined, so ${b.first} was refunded in full.` });
    render();
    swapIn();
    toast({ title: "Booking declined", text: `${b.first} has been refunded.`, undo: () => { patch(before); render(); swapIn(); } });
  });

  function swapIn() {
    if (reduce()) return;
    gsap.fromTo([".bz-status", ".bz-bd__side > :not([hidden])"], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.06, ease: "power3.out", clearProps: "all" });
    gsap.fromTo(".bz-track li.is-now .bz-track__dot", { scale: 0.6 }, { scale: 1, duration: 0.5, ease: "back.out(2)", clearProps: "transform" });
  }

  render();
}

/* ---------- photo thumbnails (update form and the dialog) ---------- */
function addPhotos(list, files, ul) {
  [...files].filter((f) => f.type.startsWith("image/")).slice(0, 6 - list.length).forEach((f) => list.push(URL.createObjectURL(f)));
  drawThumbs(list, ul);
}
function removePhoto(e, list, ul) {
  const x = e.target.closest("[data-remove]");
  if (!x) return;
  list.splice(Number(x.dataset.remove), 1);
  drawThumbs(list, ul);
  ul.querySelector("[data-remove], input")?.focus();
}
function drawThumbs(list, ul) {
  const add = ul.querySelector(".bz-thumbs__add");
  ul.querySelectorAll(".bz-thumbs__item").forEach((li) => li.remove());
  list.forEach((src, i) => {
    const li = document.createElement("li");
    li.className = "bz-thumbs__item";
    li.innerHTML = `<img src="${src}" alt="Photo ${i + 1}" /><button type="button" class="bz-thumbs__x" data-remove="${i}" aria-label="Remove photo ${i + 1}">×</button>`;
    ul.insertBefore(li, add);
  });
  if (!add) ul.hidden = list.length === 0;
}
