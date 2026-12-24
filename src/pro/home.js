/**
 * F6 LIVE DASHBOARD (professional/dashboard.html), frames P6-01 to P6-03 and
 * the P6-01a "Coming up" side panel. Data and the `home` record: home-data.js.
 *
 *   hero      greeting from the clock ("Welcome to Hilora," before anyone
 *             has asked), the "Open to offers" switch (saved to home.open),
 *             "View your résumé" (P6-04)
 *   requests  new contact requests (Accept and Decline open F7's P7-03 and
 *             P7-04 dialogs, answer.js; the company name opens P7-02),
 *             earlier ones with their answer; an empty state while there are
 *             none; a paused note while hidden
 *   side      Coming up (this month, 3 at most; "See all" opens P6-01a with
 *             everything) and the privacy card
 *   F8 P8-05  home.paused: the red banner with "Send proof" (an upload
 *             dialog, not designed), the switch locked on "Paused", requests
 *             and conversations on hold
 */
import { loadPro, savePro } from "./account.js";
import { esc } from "./profile.js";
import { avatarHtml } from "./build-preview.js";
import { initAnswer } from "./answer.js";
import { fileBox, takeFile, fileProblem, viewFile, setNote } from "./build-ui.js";
import { NEW_HOME, ANSWER_DAY, pendingFor, earlierFor, comingUp, monthShort, groupOf, person, liveSidebar, mainCred } from "./home-data.js";

const $ = (s, root = document) => root.querySelector(s);
const MAX_ITEMS = 3;

export function initHome({ announce }) {
  const root = $("[data-home]");
  const home = () => loadPro().home || NEW_HOME;

  function greeting() {
    if (home().stage === "new") return "Welcome to Hilora,";
    const h = new Date().getHours();
    return h < 12 ? "Good morning," : h < 17 ? "Good afternoon," : "Good evening,";
  }

  /* ---------- hero ---------- */
  function drawHero() {
    const pro = loadPro();
    const me = person(pro);
    $("[data-home-photo]").innerHTML = `${avatarHtml(me.P, pro, 96)}<img class="ph-hero__badge" src="/assets/pro/home/verified-badge.svg" width="34" height="34" alt="" />`;
    $("[data-home-hello]").textContent = greeting();
    $("[data-home-name]").textContent = me.name;
    $("[data-home-line]").textContent = me.line;
    drawAvail();
  }
  function drawAvail() {
    const { open, paused } = home();
    const sw = $("[data-avail]");
    sw.setAttribute("aria-checked", String(open && !paused));
    sw.classList.toggle("is-paused", !!paused);
    if (paused) sw.setAttribute("aria-disabled", "true");
    else sw.removeAttribute("aria-disabled");
    sw.setAttribute("aria-label", paused ? "Open to offers: paused" : open ? "Open to offers" : "Open to offers: not available");
    $("[data-avail-label]").textContent = paused ? "Paused" : open ? "Open to offers" : "Not available";
    $("[data-avail-note]").textContent = paused ? "Hidden from search while paused" : open ? "You show up in employer search" : "You’re hidden from employer search";
  }

  /* ---------- P8-05 paused ---------- */
  function drawBanner() {
    const h = home();
    const bannerBox = $("[data-home-banner]");
    bannerBox.hidden = !h.paused;
    if (!h.paused) return (bannerBox.innerHTML = "");
    bannerBox.innerHTML = h.proof
      ? `<div class="pe-banner pe-banner--danger"><span class="pe-banner__mark" aria-hidden="true">!</span><div class="pe-banner__copy"><p class="pe-banner__title" id="ph-paused-title" tabindex="-1">Thanks, we’ve got your proof.</p><p class="pe-banner__text">We’re checking it ${mainCred(loadPro()) === "ICAN" ? "with the institute " : ""}and will let you know within 3 working days. Your profile stays paused until then.</p></div></div>`
      : `<div class="pe-banner pe-banner--danger"><span class="pe-banner__mark" aria-hidden="true">!</span><div class="pe-banner__copy"><p class="pe-banner__title" id="ph-paused-title" tabindex="-1">Your profile is paused while we look into something.</p><p class="pe-banner__text">An employer told us ${mainCred(loadPro()) ? `your ${esc(mainCred(loadPro()))} ${mainCred(loadPro()) === "ICAN" ? "membership" : "certificate"} may not be current. We’re checking with the ${mainCred(loadPro()) === "ICAN" ? "institute" : "body that issued it"}` : "your degree may not be right. We’re checking with your school"}, usually within 3 working days.</p></div><button type="button" class="pe-pillbtn" aria-haspopup="dialog" data-send-proof>Send proof</button></div>`;
  }
  const proofDialog = $("[data-proof-dialog]");
  const proof = { files: {} };
  const proofBox = () => ($("[data-proof-box]").innerHTML = fileBox("proof", proof.files.proof, { label: "Upload your proof", what: "file" }));
  root.addEventListener("click", (e) => {
    if (!e.target.closest("[data-send-proof]")) return;
    proof.files = {};
    const cred = mainCred(loadPro());
    if (cred !== "ICAN") $("#proof-text").textContent = cred ? `Upload something that shows your ${cred} certificate is current, like a renewed copy.` : "Upload something that shows your degree is right, like a clearer certificate or a statement of result.";
    proofBox();
    setNote("n-proof", "");
    proofDialog.showModal();
    proofDialog.querySelector("[data-file-input]").focus();
  });
  proofDialog.addEventListener("change", (e) => {
    const input = e.target.closest("[data-file-input]");
    if (!input?.files[0]) return;
    const ok = takeFile("proof", input.files[0], proof);
    if (!ok) delete proof.files.proof;
    proofBox();
    setNote("n-proof", "");
    announce(ok ? `${input.files[0].name} is ready to send.` : "That file can’t be used. Choose another.");
    proofDialog.querySelector(ok ? '[type="submit"]' : "[data-file-input]").focus();
  });
  proofDialog.addEventListener("click", (e) => {
    const view = e.target.closest("[data-file-view]");
    if (view) viewFile(view.dataset.fileView);
  });
  $("[data-proof-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!proof.files.proof) {
      setNote("n-proof", fileProblem("proof") ? "Choose a PDF, JPG or PNG under 10 MB to send." : "Choose a file to send to our team.");
      proofDialog.querySelector("[data-file-input]").focus();
      return;
    }
    savePro({ home: { ...home(), proof: ANSWER_DAY } });
    proofDialog.close();
    drawBanner();
    drawRequests();
    $("#ph-paused-title").focus();
    announce("Sent. Thanks, we’ve got your proof. We’ll let you know within 3 working days.");
  });

  $("[data-avail]").addEventListener("click", () => {
    if (home().paused) {
      announce("You can’t change this while your profile is paused.");
      return;
    }
    const open = !home().open;
    savePro({ home: { ...home(), open } });
    drawAvail();
    drawRequests();
    announce(open ? "Open to offers. You show up in employer search." : "Not available. You’re hidden from employer search and new requests are paused.");
  });

  /* ---------- requests ---------- */
  const requestCard = (r) => `<article class="ph-card ph-req" aria-labelledby="req-${r.id}">
      <div class="ph-req__top">
        <span class="ph-logo" aria-hidden="true">${esc(r.logo)}</span>
        <div class="ph-req__who"><h3 class="ph-req__company" id="req-${r.id}"><a href="/professional/request.html?id=${r.id}">${esc(r.company)}</a></h3><p class="ph-req__role">${esc(r.role)} · ${esc(r.where)}</p></div>
        <p class="ph-req__when">${esc(r.when)}</p>
      </div>
      <p class="ph-req__note">“${esc(r.note)}”</p>
      <div class="ph-req__foot">
        <p class="ph-req__from">From ${esc(r.from)}</p>
        <div class="ph-req__actions">
          <button type="button" class="pb-btn pb-btn--ghost ph-btn" data-answer="decline" data-id="${r.id}" aria-describedby="req-${r.id}">Decline</button>
          <button type="button" class="pb-btn pb-btn--primary ph-btn" data-answer="accept" data-id="${r.id}" aria-describedby="req-${r.id}">Accept</button>
        </div>
      </div>
    </article>`;

  const earlierList = (list) => `<ul class="ph-card ph-earlier" role="list">${list
    .map((r) => `<li class="ph-earlier__row"><span class="ph-logo ph-logo--sm" aria-hidden="true">${esc(r.logo)}</span><div class="ph-earlier__who"><p class="ph-earlier__company">${esc(r.company)}</p><p class="ph-earlier__role">${esc(r.role)} · ${esc(r.when)}</p></div><span class="ph-status ph-status--${r.status.toLowerCase()}">${esc(r.status)}</span></li>`)
    .join("")}</ul>`;

  const empty = (title, body) => `<section class="ph-empty" aria-labelledby="ph-req-title">
      <h2 class="ph-empty__head" id="ph-req-title" tabindex="-1">Contact requests</h2>
      <div class="ph-empty__body"><span class="ph-empty__icon"><img src="/assets/pro/home/inbox-empty.svg" width="28" height="28" alt="" /></span><p class="ph-empty__title">${title}</p><p class="ph-empty__text">${body}</p></div>
    </section>`;

  function drawRequests() {
    const h = home();
    const pending = pendingFor(h);
    const earlier = earlierFor(h);
    const box = $("[data-home-requests]");
    let html;
    if (h.paused) {
      html = `<div class="ph-head"><h2 class="ph-head__title" id="ph-req-title" tabindex="-1">Contact requests</h2><p class="ph-head__aside">On hold while paused</p></div>
        <div class="ph-card ph-paused"><p class="ph-paused__title">Requests and conversations are on hold.</p><p class="ph-paused__text">Everything picks up where it left off once we’ve finished checking.${h.proof ? "" : " If you have proof your membership is current, sending it now speeds things up."}</p></div>`;
    } else if (!h.open) {
      html = `<div class="ph-head"><h2 class="ph-head__title" id="ph-req-title" tabindex="-1">Contact requests</h2><p class="ph-head__aside">Paused while you’re hidden</p></div>
        <div class="ph-card ph-paused"><p class="ph-paused__title">You won’t get new requests while you’re hidden.</p><p class="ph-paused__text">Employers who already contacted you can still message you. Turn on “Open to offers” when you’re looking again.</p></div>
        ${pending.map(requestCard).join("")}
        ${earlier.length ? `<h3 class="ph-sub">${pending.length ? "Earlier" : "Employers who contacted you"}</h3>${earlierList(earlier)}` : ""}`;
    } else if (pending.length) {
      html = `<div class="ph-head"><h2 class="ph-head__title" id="ph-req-title" tabindex="-1">New contact requests</h2><p class="ph-head__aside">Reply within 5 days</p></div>
        ${pending.map(requestCard).join("")}
        ${earlier.length ? `<h3 class="ph-sub">Earlier</h3>${earlierList(earlier)}` : ""}`;
    } else if (earlier.length) {
      html = `${empty("No new requests", "When an employer asks to contact you, it shows up here and we’ll email you.")}<h3 class="ph-sub">Earlier</h3>${earlierList(earlier)}`;
    } else {
      html = empty("No requests yet", "You’re live. When an employer asks to contact you, it shows up here and we’ll email you.");
    }
    box.innerHTML = html;
    liveSidebar(loadPro(), "dashboard");
    drawComingUp();
  }

  /* ---------- coming up ---------- */
  const item = (x) => `<li class="ph-cu__item"><span class="ph-date${x.urgent ? " is-urgent" : ""}" aria-hidden="true"><span>${monthShort(x.date)}</span><strong>${x.date.d}</strong></span><div class="ph-cu__copy"><p class="ph-cu__title"><span class="sr-only">${x.date.d} ${monthShort(x.date).toLowerCase()}: </span>${esc(x.title)}</p><p class="ph-cu__text">${esc(x.text)}</p></div></li>`;

  function drawComingUp() {
    const all = comingUp(home());
    /* the card keeps to this month, 3 at most; the panel has the rest */
    const shown = all.filter((x) => groupOf(x.date) !== "Later").slice(0, MAX_ITEMS);
    $("[data-coming-up]").innerHTML = `<div class="ph-cu__head"><h2 class="ph-cu__heading" id="ph-cu-title">Coming up</h2>${all.length > shown.length ? `<button type="button" class="ph-cu__all" data-open-cu aria-haspopup="dialog">See all<span class="sr-only"> ${all.length} dates</span></button>` : ""}</div>
      ${shown.length ? `<ul class="ph-cu__list" role="list">${shown.map(item).join("")}</ul>` : `<p class="ph-cu__none">Nothing with a date yet.</p>`}`;
  }

  /* ---------- answering a request (F7) ---------- */
  const answer = initAnswer({
    onDone(r, status) {
      drawRequests();
      /* focus moves on to the next request, else the section heading */
      const next = $("[data-answer]", root);
      (next || $("#ph-req-title")).focus();
      announce(status === "Accepted"
        ? `You accepted ${r.company}. ${r.contact} can now see your phone, email and salary expectation. Talk to them in Messages.`
        : `You declined ${r.company}. They can’t see your contact details and aren’t told why.`);
    },
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-answer]");
    if (b) answer.open(b.dataset.answer, b.dataset.id, b);
  });

  const panel = $("[data-cu-panel]");
  function openPanel() {
    const groups = [];
    for (const x of comingUp(home())) {
      const g = groupOf(x.date);
      if (groups.at(-1)?.[0] !== g) groups.push([g, []]);
      groups.at(-1)[1].push(x);
    }
    $("[data-cu-body]").innerHTML = groups
      .map(([g, list], i) => `<section class="ph-group" aria-labelledby="cu-g${i}"><h3 class="ph-group__title" id="cu-g${i}">${g}</h3><ul class="ph-cu__list" role="list">${list.map(item).join("")}</ul></section>`)
      .join("");
    panel.showModal();
    panel.querySelector("[data-close]").focus();
  }
  root.addEventListener("click", (e) => e.target.closest("[data-open-cu]") && openPanel());
  panel.addEventListener("close", () => $("[data-open-cu]")?.focus());

  return {
    draw() {
      drawBanner();
      drawHero();
      drawRequests();
    },
  };
}
