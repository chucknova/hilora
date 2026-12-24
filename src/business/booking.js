/**
 * BOOKING DETAIL — Figma J13-09 (in progress), J13-10 (mark the job as done),
 * J13-10b (waiting for the customer to confirm), J14-04a–d (the customer
 * reported a problem: choose a response) and J14-05a–e (outcome).
 *
 * /business/booking.html?b=<id>. Funke's booking (the default) is the design's
 * own; the accepted, needs-you, paid and cancelled states have no frames and
 * are filled in from the same cards, as is "response sent" (between J14-04 and
 * J14-05). Every booking has a "Preview state" picker (dev server or ?preview);
 * ?state=<key> does the same. Problems and outcomes are Funke's.
 *
 * "Your last update" is the newest thing the customer heard from you, sent here or
 * in the chat. "See past updates" lists them all in a side drawer.
 * Accepting, declining, marking as done, offering a refund and disagreeing ask first.
 */
import { gsap } from "gsap";
import { openPhotos } from "../market/viewer.js";
import { loadBookings, saveBooking, naira, stamp, clock, today, OUTCOMES, FUNKE, refundOf } from "./bookings-data.js";
import { fadeClose, riseOpen, slideClose, slideOpen } from "./dialogs.js";
import { initToast } from "./toast.js";
import { countFree, needsPlan } from "./plan.js";
import { askAccept, askDecline } from "./decisions.js";
import { confirmFirst } from "../confirm.js";
import { loadHandled } from "./requests-state.js";
import { REWIRE } from "../market/photos.js";
import { BOOKED } from "./requests-data.js";
import { renderPlan } from "./sidebar.js";
import { previewPicker } from "../market/preview.js";
import { payoutAccount } from "./payouts.js";

const reduce = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const MAX_PHOTOS = 20;
const SHOWN = 8; // tiles in "Your last update" before "See all"
const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const ORDER = ["booked", "working", "check", "done"];
/* per state: steps done, the current step, and the cards on the right */
const VIEW = {
  needs: { done: 0, now: "booked", cards: ["accept"] },
  confirmed: { done: 1, now: null, cards: ["start"] },
  working: { done: 1, now: "working", cards: ["update", "finish", "last"] },
  check: { done: 2, now: "check", cards: ["waiting", "last"] },
  paid: { done: 4, now: null, cards: ["paid", "last"] },
  cancelled: { done: 0, now: null, cards: ["cancelled"] },
  problem: { done: 2, now: "check", cards: ["report", "respond"] },
  resolved: { done: 4, now: null, cards: ["outcome"] },
};
const CARDS = ["accept", "start", "update", "waiting", "paid", "cancelled", "last", "finish", "report", "respond", "sent", "outcome"];
const LABELS = ["Booked", "Working", "Check", "Done"];
const DECIDE_BY = "Fri 27 Nov";
const RETURN_DAYS = ["Tue 24 Nov", "Wed 25 Nov", "Thu 26 Nov", "Fri 27 Nov", "Sat 28 Nov"];
const MINUS = "\u2212";
const CHECK_ICON = "/assets/business/f3/i-check.svg";

export function initBooking() {
  applyStateParam();
  const id = new URLSearchParams(location.search).get("b") || "funke";
  const all = loadBookings();
  const b = all.find((x) => x.id === id);
  if (!b) return notFound();
  const toast = initToast();
  const $ = (s, root = document) => root.querySelector(s);
  const set = (key, text) => document.querySelectorAll(`[data-b="${key}"]`).forEach((el) => (el.textContent = text));
  const card = (k) => $(`[data-b-card="${k}"]`);
  let photos = []; // object URLs chosen for the next update (this page only)
  let lastShots = []; // the photos on show in "Your last update"
  const canCancel = () => ["confirmed", "working", "check"].includes(b.state);

  function patch(p) {
    Object.assign(b, p);
    saveBooking(b.id, p);
  }

  /* ---------- render the current state ---------- */
  function render() {
    const v = VIEW[b.state];
    document.title = `${b.title} · Hilora`;
    set("title", b.title);
    document.querySelectorAll("[data-chat]").forEach((a) => (a.href = `/business/requests.html?job=${b.id}`));
    set("sub", `Booking ${b.ref} · ${b.short}, ${b.area}`);
    set("initial", b.first[0]);
    set("name", b.name);
    set("first", b.first);
    set("she", b.she);
    set("her", b.her);
    set("him", { she: "her", he: "him" }[b.she] || "them");
    set("helpText", canCancel() ? "Cancel the booking or contact Hilora" : "Contact Hilora");
    $("[data-help-cancel]").hidden = !canCancel();
    $("[data-help-chat]").hidden = !["confirmed", "working", "check", "problem"].includes(b.state);
    set("cancelBack", `${b.first} gets ${b.her} ${naira(b.amount)} back in full.`);
    set("address", b.address || "");
    set("dates", b.dates);
    const phone = $('[data-b="phone"]');
    phone.textContent = b.phone || "";
    if (b.phone) phone.href = `tel:${b.phone.replace(/\s/g, "")}`;
    else phone.removeAttribute("href");
    /* the address and phone are shared once you accept */
    const shared = b.state !== "needs";
    $('[data-b-row="address"]').hidden = !b.address || !shared;
    $('[data-b-row="phone"]').hidden = !b.phone || !shared;
    set("private", shared ? `Shared because ${b.first} booked and paid. Keep these details private.` : `You’ll see ${b.first}’s address and phone after you accept.`);

    const [title, sub] = status();
    set("status", title);
    set("statusSub", sub);
    const labels = [...LABELS];
    if (b.state === "problem") labels[2] = "Problem";
    if (b.state === "resolved" && b.outcome === "refunded") labels[3] = "Closed";
    $(".bz-status__sub").classList.toggle("is-strong", b.state === "problem" && !b.response);
    $("[data-track]").querySelectorAll("li").forEach((li, i) => {
      li.querySelector(".bz-track__label").textContent = labels[i];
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
    const paidOut = b.state === "paid" || (b.state === "resolved" && OUTCOMES[b.outcome].pay);
    document.querySelectorAll("[data-pay-link], [data-out-payout]").forEach((a) => (a.href = `/business/payouts.html${paidOut ? `?p=${b.id}` : ""}`));

    const cards = b.state === "problem" && b.response ? ["report", "sent"] : v.cards;
    CARDS.forEach((k) => (card(k).hidden = !cards.includes(k)));
    if (b.state === "needs") set("acceptText", `${b.first} booked and paid. Accept by ${b.confirmBy} or the booking is cancelled and ${b.first} gets a full refund.`);
    if (b.state === "check") set("held", `${naira(b.amount)} is paid to you when ${b.first} confirms, or automatically on ${b.autoPay.replace(", ", " at ")}`);
    if (b.state === "paid") {
      set("paidText", b.rating ? `${b.first} confirmed the job and rated you ${b.rating} stars.` : `${b.first} confirmed the job.`);
      set("paidPill", b.payout === "failed" ? `${naira(b.amount)} payout failed, retrying` : b.payout === "way" ? `${naira(b.amount)} on its way to your bank` : `${naira(b.amount)} paid to your bank on ${b.paidOn}`);
    }
    if (b.state === "cancelled") set("reason", b.reason);
    if (b.state === "problem") renderReport();
    if (b.state === "problem" && b.response) renderSent();
    if (b.state === "resolved") renderOutcome();
    renderLast();
  }

  function status() {
    switch (b.state) {
      case "needs": return ["Waiting for you to accept", `Accept by ${b.confirmBy}.`];
      case "confirmed": return ["Booked", `Starts ${b.dates}.`];
      case "working": return ["Work in progress", `Day ${b.day} of ${b.days}. Finishes ${b.ends}.`];
      case "check": return [`Waiting for ${b.first} to confirm`, `You marked the job as done on ${b.markedAt}. ${hoursLeft()} hours left.`];
      case "paid": return b.payout === "failed" ? ["Payout failed", `The ${naira(b.amount)} payout was returned by the bank. We’ll retry it.`]
        : b.payout === "way" ? ["Payout on its way", `${naira(b.amount)} sent to your bank on ${b.paidOn}.`]
        : ["Paid", `${naira(b.amount)} paid to your bank on ${b.paidOn}.`];
      case "problem": {
        const r = b.response;
        if (!r) return [`${b.first} reported a problem`, `Reply by ${b.report.replyBy}`];
        if (r.kind === "fix") return ["Return visit booked", `${r.date}, ${r.time.toLowerCase()}. ${b.first} confirms once it’s fixed.`];
        if (r.kind === "refund") return [`Waiting for ${b.first}`, `You offered a ${naira(r.amount)} refund.`];
        return ["With Hilora", `Hilora decides by ${DECIDE_BY}.`];
      }
      case "resolved": switch (b.outcome) {
        case "fixed": return ["Fixed and confirmed", `${b.first} confirmed the fix on Tue 24 Nov`];
        case "agreed": return ["Refund agreed", `${b.first} accepted your offer on Tue 24 Nov`];
        case "refunded": return [`Refunded to ${b.first}`, `Decided ${DECIDE_BY}`];
        default: return ["Problem resolved", `Decided ${DECIDE_BY}`];
      }
      default: return ["Cancelled", b.reason];
    }
  }
  function payment() {
    if (b.state === "problem") return [`${naira(b.amount)} on hold`, "Until this is resolved"];
    if (b.state === "resolved") {
      const o = OUTCOMES[b.outcome];
      if (!o.pay) return ["No payout for this booking", `${naira(b.amount)} went back to ${b.first}`];
      const acct = payoutAccount();
      return [`${naira(b.amount - refundOf(b))} on its way to you`, acct ? `Arrives by ${o.pay} · ${acct.short} •••• ${acct.last4}` : `Add a payout account to receive it by ${o.pay}`];
    }
    if (b.state === "paid" && b.payout === "failed") return [`${naira(b.amount)} payout failed`, "The bank returned it. Check your account on Payouts and we’ll try again"];
    if (b.state === "paid" && b.payout === "way") return [`${naira(b.amount)} on its way to you`, `Sent to your bank on ${b.paidOn}, arrives within 2 working days`];
    if (b.state === "paid") return [`${naira(b.amount)} paid to you`, `Sent to your bank on ${b.paidOn}`];
    if (b.state === "cancelled") return [`${naira(b.amount)} refunded to ${b.first}`, "Cancelled bookings aren’t paid"];
    if (b.state === "check") return [`${naira(b.amount)} held for you`, `Paid when ${b.first} confirms, or automatically after 48 hours`];
    return [`${naira(b.amount)} held for you`, "Paid to your bank when the job is done"];
  }
  function hoursLeft() {
    if (!b.markedTs) return 47;
    return Math.max(1, 48 - Math.floor((Date.now() - b.markedTs) / 3.6e6));
  }

  /* ---------- J14-04 what the customer reported ---------- */
  function renderReport() {
    set("reportedAt", `Reported ${b.report.at}`);
    set("reportReason", b.report.reason);
    set("reportText", `“${b.report.text}”`);
    $("[data-report-photos]").innerHTML = shotTiles(b.report, 6);
  }

  /* ---------- response sent (filled in) ---------- */
  function renderSent() {
    const r = b.response;
    const PILL = { fix: "Return visit booked", refund: "Offer sent", disagree: "Sent to Hilora" };
    set("sentPill", PILL[r.kind]);
    set("sentText", r.kind === "fix"
      ? `You’re coming back on ${r.date}, ${r.time.toLowerCase()}. ${b.first} confirms once it’s fixed, then you’re paid.`
      : r.kind === "refund"
        ? `You offered ${b.first} a ${naira(r.amount)} refund. If ${b.she} accepts, you get ${naira(b.amount - r.amount)}.`
        : `Hilora will look at both sides, including your photos, and decide by ${DECIDE_BY}.`);
    set("sentMsg", r.msg);
    set("sentHeld", `${naira(b.amount)} stays on hold until this is resolved`);
    const ul = $("[data-sent-photos]");
    ul.innerHTML = shotTiles(r, 6);
    ul.hidden = !ul.children.length;
  }

  /* ---------- J14-05 outcome ---------- */
  function renderOutcome() {
    const o = OUTCOMES[b.outcome];
    const refund = refundOf(b);
    const tone = refund === 0 ? "green" : refund >= b.amount ? "red" : "grey";
    set("outTitle", o.hilora ? "Our decision" : "Outcome");
    set("outPill", tone === "green" ? "Paid in full" : tone === "red" ? "Fully refunded" : "Partly refunded");
    $("[data-out-pill]").className = `bz-out__pill bz-out__pill--${tone}`;
    const TEXT = {
      fixed: `You came back and fixed it. ${b.first} confirmed it’s working.`,
      agreed: `${b.first} accepted your ${naira(refund)} refund.`,
      kept: "Your photos show the work was done as agreed.",
      partial: `Two sockets still needed rework, so ${naira(refund)} went back to ${b.first}.`,
      refunded: `The work wasn’t done as agreed, so ${b.first} got ${b.her} money back.`,
    };
    set("outText", TEXT[b.outcome]);
    set("outJob", naira(b.amount));
    $("[data-out-refund]").hidden = refund === 0;
    set("outRefund", MINUS + naira(refund));
    set("outPaid", naira(b.amount - refund));
    const counts = tone !== "red";
    $("[data-out-note]").classList.toggle("is-bad", !counts);
    $("[data-out-shield]").src = `/assets/business/f9/i-shield-${counts ? "green" : "red"}.svg`;
    set("outNote", counts ? "Counts as a completed booking." : "Doesn’t count as a completed booking.");
    $("[data-out-payout]").hidden = !o.pay;
    $("[data-out-dispute]").hidden = !o.hilora;
  }

  /* ---------- what you've told the customer: updates, and messages from the chat ---------- */
  function told() {
    const first = BOOKED[b.id]?.accepted;
    const hello = first && b.updates.length ? (BOOKED[b.id].talk || []).filter((m) => m.mine).map((m) => ({ text: m.text, when: `${first}, ${m.time.split(", ")[1]}`, chat: true })) : [];
    const said = (loadHandled().messages[b.id] || []).map((m) => ({ text: m.text, when: `Today, ${m.time}`, shots: m.photos || [], ts: m.ts, chat: true }));
    const all = [...hello, ...b.updates, ...said].map((u, i) => [u, i]);
    return all.sort(([a, i], [c, j]) => (a.ts || 0) - (c.ts || 0) || i - j)
      /* a later stage: this "today" has passed */
      .map(([u]) => (b.today && !u.ts ? { ...u, when: u.when.replace("Today", "Fri 20 Nov") } : u));
  }
  const shotTiles = (u, max) => {
    const shots = u.shots || [];
    const n = shots.length || u.photos || 0;
    return Array.from({ length: Math.min(n, max) }, (_, i) => shots[i]?.src
      ? `<li><button type="button" data-shot="${i}" aria-label="Open photo ${i + 1} of ${n}: ${esc(shots[i].alt)}"><img src="${shots[i].src}" alt="" class="is-real" />${i === max - 1 && n > max ? `<span aria-hidden="true">See all ${n}</span>` : ""}</button></li>`
      : `<li><img src="/assets/business/f3/i-photo.svg" width="22" height="22" alt="Photo ${i + 1} from your update" /></li>`).join("");
  };
  function renderLast() {
    const all = told();
    const final = b.state === "check" || b.state === "paid";
    const last = final ? b.updates[b.updates.length - 1] : all[all.length - 1];
    if (!last) return (card("last").hidden = true);
    set("lastTitle", final ? "Your final update" : "Your last update");
    set("lastWhen", last.when);
    set("lastText", last.text);
    $('[data-b="lastText"]').hidden = !last.text;
    const ul = $("[data-last-photos]");
    lastShots = last.shots || [];
    ul.innerHTML = shotTiles(last, SHOWN);
    ul.hidden = !ul.children.length;
    $("[data-past-row]").hidden = all.length < 2;
  }

  $("[data-last-photos]").addEventListener("click", (e) => {
    const x = e.target.closest("[data-shot]");
    if (x) openPhotos(lastShots, Number(x.dataset.shot), $('[data-b="lastTitle"]').textContent);
  });

  /* photos in the report, your response and the dispute details */
  const shotsIn = (sel, list, title) => $(sel).addEventListener("click", (e) => {
    const x = e.target.closest("[data-shot]");
    if (x) openPhotos(list(), Number(x.dataset.shot), title());
  });
  shotsIn("[data-report-photos]", () => b.report.shots, () => `Photos from ${b.first}`);
  shotsIn("[data-sent-photos]", () => b.response.shots, () => "Photos from your response");

  /* ---------- J14-05c to 05e: how Hilora decided (no frame; filled in) ---------- */
  const dispute = $("#dispute-dialog");
  $("[data-out-dispute]").addEventListener("click", () => {
    const o = OUTCOMES[b.outcome];
    const back = refundOf(b);
    const said = b.response || SAMPLE_DISAGREE;
    const row = (label, value, cls = "") => `<div${cls}><dt>${label}</dt><dd>${value}</dd></div>`;
    const part = (head, when, body, who, shots) => `<li class="bz-disp__item"><h3>${head}</h3><p class="bz-past__meta">${when}</p>${body}${shots?.length ? `<ul class="bz-photos-lg" role="list" data-who="${who}">${shotTiles({ shots }, 3)}</ul>` : ""}</li>`;
    $("[data-dispute]").innerHTML = [
      part(`${esc(b.first)}’s report`, b.report.at, `<p class="bz-rep__pill"><img src="/assets/business/f9/i-err.svg" width="15" height="15" alt="" />${esc(b.report.reason)}</p><p class="bz-past__text">“${esc(b.report.text)}”</p>`, "them", b.report.shots),
      part("Your response", said.at, `<p class="bz-past__text">“${esc(said.msg)}”</p>`, "you", said.shots),
      part("What we found", o.on, `<p class="bz-past__text">${esc(o.found)}</p>
        <dl class="bz-out__sum">${row("Job amount", naira(b.amount))}${back ? row(`Refunded to ${esc(b.first)}`, MINUS + naira(back)) : ""}${row("Paid to you", naira(b.amount - back), ' class="bz-out__total"')}</dl>`),
    ].join("");
    dispute.shots = { them: b.report.shots, you: said.shots };
    slideOpen(dispute);
    $("#dispute-title").focus();
    $("[data-dispute]").scrollTop = 0;
  });
  dispute.addEventListener("click", (e) => {
    const x = e.target.closest("[data-shot]");
    const who = x?.closest("[data-who]").dataset.who;
    if (x) openPhotos(dispute.shots[who], Number(x.dataset.shot), who === "you" ? "Photos from your response" : `Photos from ${b.first}`);
    else if (e.target === dispute || e.target.closest("[data-dispute-close]")) slideClose(dispute);
  });
  dispute.addEventListener("cancel", (e) => { if (e.target !== dispute) return; e.preventDefault(); slideClose(dispute); });

  const past = $("#past-dialog");
  $("[data-open-past]").addEventListener("click", () => {
    const all = told().reverse();
    let day = "";
    $("[data-past]").innerHTML = all.map((u, i) => {
      const [d, time] = u.when.split(", ");
      const head = d === day ? "" : `<h3 class="bz-past__day">${d}</h3>`;
      day = d;
      const tiles = shotTiles(u, 6);
      return `<li>${head}<div class="bz-past__item" data-i="${i}"><p class="bz-past__meta">${u.chat ? "Message" : "Update"}${time ? ` · ${time}` : ""}</p>${u.text ? `<p class="bz-past__text">${esc(u.text)}</p>` : ""}${tiles ? `<ul class="bz-photos-lg" role="list">${tiles}</ul>` : ""}</div></li>`;
    }).join("");
    past.shots = all;
    slideOpen(past);
    $("#past-title").focus();
    $("[data-past]").scrollTop = 0;
  });
  past.addEventListener("click", (e) => {
    const x = e.target.closest("[data-shot]");
    const u = x && past.shots[x.closest("[data-i]").dataset.i];
    if (u) openPhotos(u.shots, Number(x.dataset.shot), `${u.chat ? "Message" : "Update"}, ${u.when}`);
    else if (e.target === past || e.target.closest("[data-past-close]")) slideClose(past);
  });
  past.addEventListener("cancel", (e) => { if (e.target !== past) return; e.preventDefault(); slideClose(past); });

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
    if (btn.classList.contains("is-busy")) return;
    btn.classList.add("is-busy");
    const kept = keepPhotos(photos);
    setTimeout(async () => {
      const shots = await kept;
      btn.classList.remove("is-busy");
      patch({ updates: [...b.updates, { text, when: `Today, ${clock()}`, photos: shots.length, shots, ts: Date.now() }] });
      textarea.value = "";
      photos = [];
      drawThumbs(photos, thumbs);
      renderLast();
      card("last").hidden = false;
      if (!reduce()) gsap.fromTo(card("last"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power3.out", clearProps: "all" });
      toast({ title: `Update sent to ${b.first}`, text: `It’s in ${b.her} booking and your chat.` });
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

  doneForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = doneForm.querySelector('[type="submit"]');
    if (btn.classList.contains("is-busy")) return;
    const sure = await confirmFirst({
      title: "Is all the work finished?",
      points: [
        `${b.first} has 48 hours to check it`,
        `You’re paid ${naira(b.amount)} when ${b.she} ${b.she === "they" ? "confirm" : "confirms"}, or automatically after that`,
        "You can’t change it back",
      ],
      yes: "Yes, mark as done", no: "Not yet",
    });
    if (!sure) return;
    btn.classList.add("is-busy");
    const kept = keepPhotos(donePhotos);
    setTimeout(async () => {
      const shots = await kept;
      btn.classList.remove("is-busy");
      const now = today();
      const auto = new Date(now.getTime() + 48 * 3.6e6);
      /* photos from the dialog become your final update; without any, the last one stays */
      const updates = shots.length ? [...b.updates, { text: "", when: `Today, ${clock()}`, photos: shots.length, shots, ts: Date.now() }] : b.updates;
      patch({ state: "check", markedAt: stamp(now), markedTs: Date.now(), autoPay: stamp(auto), updates });
      fadeClose(dialog, () => {
        render();
        swapIn();
        toast({ title: "Job marked as done", text: `${b.first} has 48 hours to check the work.` });
      });
    }, reduce() ? 0 : 700);
  });

  /* ---------- confirmed: start the job (filled in, no frame) ---------- */
  $("[data-start-job]").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    btn.classList.add("is-busy");
    setTimeout(() => {
      btn.classList.remove("is-busy");
      const day1 = b.dates.split(",")[0];
      patch({ state: "working", day: 1, days: b.days || 1, ends: b.ends || day1 });
      render();
      swapIn();
      focusStatus();
      toast({ title: "Job started", text: `${b.first} can see you’ve started. Send an update as you go.` });
    }, reduce() ? 0 : 600);
  });

  /* ---------- need help / cancel (filled in, no frame) ---------- */
  const help = $("#help-dialog");
  const helpStep = (k) => {
    help.querySelectorAll("[data-help-step]").forEach((el) => (el.hidden = el.dataset.helpStep !== k));
    $("[data-help-title]").textContent = k === "cancel" ? "Cancel this booking?" : "Need help with this booking?";
    $("[data-help-title]").focus();
  };
  $("[data-open-help]").addEventListener("click", () => {
    riseOpen(help);
    helpStep("menu");
  });
  $("[data-cancel-ask]").addEventListener("click", () => helpStep("cancel"));
  help.querySelectorAll("[data-help-close]").forEach((x) => x.addEventListener("click", () => fadeClose(help)));
  help.addEventListener("cancel", (e) => { e.preventDefault(); fadeClose(help); });
  help.addEventListener("click", (e) => { if (e.target === help) fadeClose(help); });
  $("[data-cancel-go]").addEventListener("click", () => {
    patch({ state: "cancelled", reason: `You cancelled this booking, so ${b.first} was refunded in full.` });
    countFree(-1);
    renderPlan();
    fadeClose(help, () => {
      render();
      swapIn();
      focusStatus();
      toast({ title: "Booking cancelled", text: `${b.first} has been told and refunded.` });
    });
  });

  /* ---------- needs-you: accept / decline ---------- */
  $("[data-accept]").addEventListener("click", async (e) => {
    /* free bookings used up: the J13-11 paywall lives on Your bookings */
    if (needsPlan()) {
      location.href = `/business/bookings.html?paywall=${b.id}`;
      return;
    }
    const btn = e.currentTarget;
    if (!(await askAccept(b))) return;
    btn.classList.add("is-busy");
    setTimeout(() => {
      btn.classList.remove("is-busy");
      patch({ state: "confirmed", acceptedAt: clock(), acceptedTs: Date.now() });
      countFree(1);
      renderPlan();
      render();
      swapIn();
      focusStatus();
      toast({ title: "Booking accepted", text: `${b.first} can see you’re coming on ${b.startDay} at ${b.startTime}.` });
    }, reduce() ? 0 : 600);
  });
  $("[data-decline]").addEventListener("click", async () => {
    if (!(await askDecline(b))) return;
    patch({ state: "cancelled", reason: `You declined, so ${b.first} was refunded in full.` });
    render();
    swapIn();
    focusStatus();
    toast({ title: "Booking declined", text: `${b.first} has been refunded in full.` });
  });

  /* ---------- J14-04a to 04d your response ---------- */
  const resp = $("[data-resp-form]");
  const send = $("[data-resp-send]");
  const dateSel = $("[data-resp-date]");
  const timeSel = $("[data-resp-time]");
  const amountIn = $("[data-resp-amount]");
  const msgIn = $("[data-resp-msg]");
  const respList = $("[data-resp-photos]");
  let respPhotos = [];
  let kind = null;
  dateSel.insertAdjacentHTML("beforeend", RETURN_DAYS.map((d) => `<option>${d}</option>`).join(""));

  const fieldErr = (input, errEl, text) => {
    const err = typeof errEl === "string" ? $(errEl) : errEl;
    if (text) err.textContent = text;
    err.hidden = false;
    input.setAttribute("aria-invalid", "true");
    input.closest(".bz-resp__box, .bz-resp__field")?.classList.add("is-invalid");
  };
  const clearField = (input, errSel) => {
    $(errSel).hidden = true;
    input.removeAttribute("aria-invalid");
    input.closest(".bz-resp__box, .bz-resp__field")?.classList.remove("is-invalid");
  };
  const toNumber = (v) => Number(String(v).replace(/\D/g, "")) || 0;
  function drawGet() {
    $("[data-resp-get]").textContent = naira(Math.max(0, b.amount - toNumber(amountIn.value)));
  }

  resp.querySelectorAll('input[name="resp"]').forEach((r) => r.addEventListener("change", () => {
    kind = r.value;
    send.disabled = false;
    $("[data-send-label]").textContent = kind === "disagree" ? "Send to Hilora" : "Send response";
    $("[data-photos-label]").textContent = kind === "disagree" ? "Photos" : "Photos (optional)";
    const shown = [];
    resp.querySelectorAll("[data-for]").forEach((el) => {
      const on = el.dataset.for.split(" ").includes(kind);
      if (on && el.hidden) shown.push(el);
      el.hidden = !on;
    });
    resp.querySelectorAll(".bz-resp__err").forEach((e) => (e.hidden = true));
    resp.querySelectorAll("[aria-invalid]").forEach((e) => e.removeAttribute("aria-invalid"));
    resp.querySelectorAll(".is-invalid").forEach((e) => e.classList.remove("is-invalid"));
    drawGet();
    if (!reduce() && shown.length) gsap.from(shown, { opacity: 0, y: 8, duration: 0.35, stagger: 0.05, ease: "power2.out", clearProps: "all" });
  }));
  dateSel.addEventListener("change", () => clearField(dateSel, "#resp-date-err"));
  timeSel.addEventListener("change", () => clearField(timeSel, "#resp-time-err"));
  msgIn.addEventListener("input", () => clearField(msgIn, "#resp-msg-err"));
  amountIn.addEventListener("input", () => {
    const n = toNumber(amountIn.value);
    amountIn.value = n ? n.toLocaleString("en-NG") : "";
    clearField(amountIn, "#resp-amount-err");
    drawGet();
  });
  $("[data-resp-files]").addEventListener("change", (e) => {
    addPhotos(respPhotos, e.target.files, respList);
    if (respPhotos.length) clearField(respList.querySelector("input"), "#resp-photos-err");
    e.target.value = "";
  });
  respList.addEventListener("click", (e) => removePhoto(e, respPhotos, respList));

  resp.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!kind || send.classList.contains("is-busy")) return;
    const bad = [];
    const msg = msgIn.value.trim();
    if (kind === "fix") {
      if (!dateSel.value) { fieldErr(dateSel, "#resp-date-err"); bad.push(dateSel); }
      if (!timeSel.value) { fieldErr(timeSel, "#resp-time-err"); bad.push(timeSel); }
    }
    if (kind === "refund") {
      const n = toNumber(amountIn.value);
      if (!n) { fieldErr(amountIn, "#resp-amount-err", "Enter an amount to refund."); bad.push(amountIn); }
      else if (n >= b.amount) { fieldErr(amountIn, "#resp-amount-err", `Enter less than ${naira(b.amount)}. For a full refund, contact Hilora.`); bad.push(amountIn); }
    }
    if (!msg) { fieldErr(msgIn, "#resp-msg-err"); bad.push(msgIn); }
    if (kind === "disagree" && !respPhotos.length) { fieldErr(respList.querySelector("input"), "#resp-photos-err"); bad.push(respList.querySelector("input")); }
    if (bad.length) {
      bad[0].focus();
      const box = bad[0].closest(".bz-resp__box, .bz-resp__field");
      if (!reduce() && box) gsap.fromTo(box, { x: 0 }, { keyframes: { x: [-5, 5, -3, 3, 0] }, duration: 0.35, ease: "none", clearProps: "transform" });
      return;
    }
    const n = toNumber(amountIn.value);
    if (kind === "refund" && !(await confirmFirst({
      title: `Offer ${b.first} a ${naira(n)} refund?`,
      text: `If ${b.she} ${b.she === "they" ? "accept" : "accepts"}, you’re paid ${naira(b.amount - n)} for this job. You can’t change the offer after you send it.`,
      yes: "Send offer",
    }))) return;
    if (kind === "disagree" && !(await confirmFirst({
      title: "Send this to Hilora?",
      text: `We’ll look at both sides and decide by ${DECIDE_BY}. Check your message and photos first, because you can’t change them after you send.`,
      yes: "Send to Hilora",
    }))) return;
    send.classList.add("is-busy");
    const shots = kind === "refund" ? [] : (await keepPhotos(respPhotos)).map((p, i) => ({ ...p, alt: `Photo ${i + 1} from your response` }));
    setTimeout(() => {
      send.classList.remove("is-busy");
      const response = { kind, msg, at: stamp(), photos: shots.length, shots };
      if (kind === "fix") Object.assign(response, { date: dateSel.value, time: timeSel.value });
      if (kind === "refund") response.amount = toNumber(amountIn.value);
      patch({ response });
      render();
      swapIn();
      focusStatus("#sent-title");
      const TOAST = {
        fix: ["Response sent", `${b.first} knows you’re coming back on ${response.date}.`],
        refund: ["Offer sent", `${b.first} can accept it or ask Hilora to decide.`],
        disagree: ["Sent to Hilora", `We’ll decide by ${DECIDE_BY} and let you both know.`],
      }[kind];
      toast({ title: TOAST[0], text: TOAST[1] });
    }, reduce() ? 0 : 700);
  });

  /* the card holding the focused button goes away, so focus moves to the new heading */
  function focusStatus(sel = "#status-title") {
    const el = $(sel);
    el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  }

  function swapIn() {
    if (reduce()) return;
    gsap.fromTo([".bz-status", ".bz-bd__side > :not([hidden])"], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.06, ease: "power3.out", clearProps: "all" });
    gsap.fromTo(".bz-track li.is-now .bz-track__dot", { scale: 0.6 }, { scale: 1, duration: 0.5, ease: "back.out(2)", clearProps: "transform" });
  }

  render();
  if (drafting && b.state === "problem" && !b.response) {
    const d = DRAFTS[drafting];
    const pick = resp.querySelector(`input[value="${d.kind}"]`);
    pick.checked = true;
    pick.dispatchEvent(new Event("change", { bubbles: true }));
    if (d.date) [dateSel.value, timeSel.value] = [d.date, d.time];
    if (d.amount) amountIn.value = d.amount.toLocaleString("en-NG");
    msgIn.value = d.msg;
    drawGet();
    respPhotos.push(...(d.shots || []).map((p) => p.src));
    drawThumbs(respPhotos, respList);
  }
  addPicker(b);
}

/* ?b= names a booking that doesn't exist: say so, with a way back */
function notFound() {
  document.title = "Booking not found · Hilora";
  document.querySelector("[data-detail]").hidden = true;
  document.querySelector("[data-notfound]").hidden = false;
  document.querySelectorAll('[data-b="title"]').forEach((el) => (el.textContent = "Booking not found"));
  document.querySelectorAll('[data-b="sub"]').forEach((el) => (el.textContent = ""));
}

/* ---------- preview picker: every step, for whichever booking is open ---------- */
const SAMPLE_FIX = { kind: "fix", date: "Tue 24 Nov", time: "From 9am", msg: "Sorry about this. I’ll come back on Tuesday to fix the sockets and the board cover.", shots: [REWIRE.final[4]], at: "Mon 23 Nov, 2:10pm" };
const SAMPLE_REFUND = { kind: "refund", amount: 20000, msg: "Sorry the sockets weren’t right. I’d like to refund ₦20,000.", at: "Mon 23 Nov, 2:10pm" };
const SAMPLE_DISAGREE = { kind: "disagree", msg: "Both sockets worked when I left on Sat 21 Nov. Photos attached.", shots: [REWIRE.final[3], REWIRE.final[0]], at: "Mon 23 Nov, 2:10pm" };
const REPORTED = { ...FUNKE.late, state: "problem", response: null };
/* the three responses being written (J14-04b to 04d): a reviewer's sample, never
   filled in for a real contractor */
const DRAFTS = { "fix-form": SAMPLE_FIX, "refund-form": SAMPLE_REFUND, "disagree-form": SAMPLE_DISAGREE };
let drafting = null;
const FRAMES = [
  ["needs", "Needs you to accept", { ...FUNKE.working, state: "needs", updates: [], confirmBy: "Wed 18 Nov, 11am" }],
  ["confirmed", "Booked, not started", { ...FUNKE.working, state: "confirmed", updates: [] }],
  ["working", "J13-09 · Work in progress", FUNKE.working],
  ["check", "J13-10b · Funke checking", FUNKE.check],
  ["paid", "Paid", FUNKE.paid],
  ["cancelled", "Cancelled", { ...FUNKE.working, state: "cancelled", reason: "You cancelled this booking, so Funke was refunded in full." }],
  ["problem", "J14-04a · Problem reported", REPORTED],
  ["fix-form", "J14-04b · Come back and fix it", REPORTED],
  ["refund-form", "J14-04c · Offer a partial refund", REPORTED],
  ["disagree-form", "J14-04d · Disagree", REPORTED],
  ["fix-sent", "Return visit booked", { ...FUNKE.late, state: "problem", response: SAMPLE_FIX }],
  ["refund-sent", "Refund offered", { ...FUNKE.late, state: "problem", response: SAMPLE_REFUND }],
  ["disagree-sent", "With Hilora", { ...FUNKE.late, state: "problem", response: SAMPLE_DISAGREE }],
  ["fixed", "J14-05a · Fixed and confirmed", { ...FUNKE.late, state: "resolved", outcome: "fixed", response: SAMPLE_FIX }],
  ["agreed", "J14-05b · Refund agreed", { ...FUNKE.late, state: "resolved", outcome: "agreed", response: SAMPLE_REFUND }],
  ["kept", "J14-05c · Hilora: paid in full", { ...FUNKE.late, state: "resolved", outcome: "kept", response: SAMPLE_DISAGREE }],
  ["partial", "J14-05d · Hilora: partly refunded", { ...FUNKE.late, state: "resolved", outcome: "partial", response: SAMPLE_DISAGREE }],
  ["refunded", "J14-05e · Hilora: refunded", { ...FUNKE.late, state: "resolved", outcome: "refunded", response: SAMPLE_DISAGREE }],
];
const STEPS = 6; // the first ones are any booking's; the rest are Funke's problem and outcomes
function stage(b, key) {
  if (b.id === "funke") return FRAMES.find(([k]) => k === key)?.[2];
  const day = b.dates.split(",")[0];
  const fresh = { updates: undefined, today: null, markedAt: null, markedTs: null, response: null };
  return {
    needs: { ...fresh, state: "needs", confirmBy: b.confirmBy || "Sun 22 Nov, 4:10pm", startDay: b.startDay || day, startTime: b.startTime || "9am" },
    confirmed: { ...fresh, state: "confirmed", startDay: b.startDay || day, startTime: b.startTime || "9am" },
    working: { ...fresh, state: "working", day: 1, days: b.days || 1, ends: b.ends || day },
    check: { ...fresh, state: "check", markedAt: "Fri 20 Nov, 1:10pm", autoPay: "Sun 22 Nov, 1:10pm" },
    paid: { ...fresh, state: "paid", payout: "paid", paidOn: b.paidOn || "Fri 20 Nov" },
    cancelled: { ...fresh, state: "cancelled", reason: b.reason || `You cancelled this booking, so ${b.first} was refunded in full.` },
  }[key];
}
/* ?state=<key> applies a step once, then the URL is tidied */
export function applyStateParam() {
  const params = new URLSearchParams(location.search);
  const id = params.get("b") || "funke";
  const b = loadBookings().find((x) => x.id === id);
  const patch = b && stage(b, params.get("state"));
  if (!patch) return;
  drafting = DRAFTS[params.get("state")] ? params.get("state") : null;
  saveBooking(id, patch);
  params.delete("state");
  history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
}
function addPicker(b) {
  const mine = b.id === "funke";
  const at = drafting ? [drafting] : FRAMES.find(([, , p]) => p.state === b.state
    && (p.state !== "problem" || (p.response?.kind ?? null) === (b.response?.kind ?? null))
    && (p.state !== "resolved" || p.outcome === b.outcome));
  const list = (from, to) => FRAMES.slice(from, to).map(([k, name]) => [k, mine ? name : name.replace("Funke checking", "Customer checking").replace(/^J\d+-\w+ · /, "")]);
  previewPicker([["This booking", list(0, STEPS)], [mine ? "Problem reported" : "Problem reported (Funke’s booking)", list(STEPS)]], at?.[0], (k) => {
    const own = mine || FRAMES.findIndex(([x]) => x === k) < STEPS;
    location.href = `/business/booking.html?b=${own ? b.id : "funke"}&state=${k}`;
  }, "bz-picker");
}

/* ---------- photo thumbnails (update form and the dialog) ---------- */
/* small copies that last the visit, so the photos also show in the chat */
function keepPhotos(urls) {
  return Promise.all(urls.map((url, i) => new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      done({ src: c.toDataURL("image/jpeg", 0.65), alt: `Photo ${i + 1} from your update` });
    };
    img.onerror = () => done({ src: url, alt: `Photo ${i + 1} from your update` });
    img.src = url;
  })));
}
function addPhotos(list, files, ul) {
  [...files].filter((f) => f.type.startsWith("image/")).slice(0, MAX_PHOTOS - list.length).forEach((f) => list.push(URL.createObjectURL(f)));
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
