/**
 * F3 WAIT FOR VERIFICATION (professional/dashboard.html), frames P3-01 to P3-09a.
 *
 * The review lives in sessionStorage "hilora:pro" under `review`:
 *   { state, refs: [{ name, title, company, how, email, phone, status, sent }],
 *     latest: { at, text } }   (latest is set when something happened here)
 * F2's "Submit for review" starts it at "asked"; "Fix and resubmit" (P3-07)
 * goes back to F2 and the next submit puts it back in review.
 *
 * What moves it on here: P3-02 "Change referee" and P3-03 "Add another referee"
 * open P3-03a, and sending a link starts the reference checks again; P3-05
 * "Send to our team" picks the review back up. Everything else (a referee
 * replying, our team deciding) happens on Hilora's side, so a "Preview state"
 * picker (dev server or ?preview) and ?state=… switch between the frames.
 *
 * "Finish your profile" opens the skills (P3-08) and preferences (P3-09)
 * panels; they save to `skills` and `prefs`.
 *
 * F5: once approved (P5-01) "Make payment to go live" opens the checkout
 * (professional/checkout.html). Paying by card makes the profile live and
 * comes back here with P5-05 "You're live" (once: `pay.celebrate`). A bank
 * transfer marked as sent waits in "pending" until it clears on Hilora's side
 * (the picker's "P5-05 You're live" stands in for that).
 *
 * F6: closing the "You're live" modal swaps the tracker for the live
 * dashboard (home.js, P6-01 to P6-03), and a live account opens on it from
 * then on (`home` in sessionStorage).
 */
import { loadPro, savePro, normalPhone, firstName } from "./account.js";
import { esc, KNOW_HOW, fileSize } from "./profile.js";
import { EMAIL_RE, busy } from "../shared/auth-kit.js";
import { field, select, optionsHtml, watchFields, report, setNote, takeFile, fileProblem, fileBox, viewFile } from "./build-ui.js";
import { SAMPLE_REFS, SENT, REF_STATUS, REPLIED_ON, STEPS, TRACK, FRAMES, FEE, APPROVED_AT, PAY_REF, SENT_AT, PAID_AT, PAID_DAY, PAY_FOR, feeBasis } from "./dash-data.js";
import { initSkills, initPrefs } from "./dash-panels.js";
import { initHome } from "./home.js";
import { confetti } from "../business/confetti.js";
import { HOME_FRAMES, TALK_FRAMES, BOOST_FRAMES, SETTINGS_FRAMES, NEW_HOME, wireSidebar } from "./home-data.js";
import { EDIT_FRAMES } from "./edit-data.js";

const KNOWN = FRAMES.map(([s]) => s);
const LIVE_FRAMES = [...HOME_FRAMES, ...TALK_FRAMES, ...EDIT_FRAMES, ...BOOST_FRAMES, ...SETTINGS_FRAMES];
const HOME_KNOWN = LIVE_FRAMES.map(([s]) => s);
const $ = (s, root = document) => root.querySelector(s);
const first = (name = "") => name.trim().split(/\s+/)[0];
/* Figma says "her" for Chioma; anyone added later gets "their" */
const her = (r) => (/^chioma\b/i.test(r?.name || "") ? "her" : "their");
/* in "one referee replied" states: who has, and who we're still waiting on */
const waiting = (refs) => refs.find((r) => r.status !== "replied") || refs[1];
const replied = (refs) => refs.find((r) => r.status === "replied") || refs[0];

/* a fresh review in `state`, with the referees from F2 */
export function startReview(state, pro = loadPro()) {
  const from = pro.profile?.refs?.filter((r) => r?.name).length === 2 ? pro.profile.refs : SAMPLE_REFS;
  const status = REF_STATUS[state] || REF_STATUS.asked;
  return { state, refs: from.map((r, i) => ({ ...r, status: status[i], sent: SENT })) };
}

export function initDashboard() {
  const params = new URLSearchParams(location.search);
  let pro = loadPro();
  const asked = params.get("state");
  if (KNOWN.includes(asked)) {
    pro = savePro({ review: startReview(asked, pro), pay: PAY_FOR[asked] || null, home: null });
  } else if (HOME_KNOWN.includes(asked)) {
    const [, , home, goTo] = LIVE_FRAMES.find(([s]) => s === asked);
    /* frames that share a page (the Boost states) tell that page's picker which one this is */
    sessionStorage.setItem("hilora:pick", asked);
    pro = savePro({ review: startReview("live", pro), pay: { ...PAY_FOR.live, celebrate: false }, home: { ...home } });
    /* the F7 and F8 frames are on their own pages */
    if (goTo) {
      location.replace(`${goTo}${location.search.includes("preview") ? `${goTo.includes("?") ? "&" : "?"}preview` : ""}`);
      return;
    }
  } else if (!KNOWN.includes(pro.review?.state)) {
    pro = savePro({ review: startReview("asked", pro), submitted: true });
  }
  if (asked) {
    params.delete("state");
    history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
  }
  /* live and past the "You're live" modal: the live dashboard from now on */
  if (pro.review.state === "live" && !pro.home && !pro.pay?.celebrate) pro = savePro({ home: { ...NEW_HOME } });

  const announce = (text) => {
    const box = $("[data-announce]");
    box.textContent = "";
    setTimeout(() => (box.textContent = text), 60);
  };
  const review = () => loadPro().review;
  const setReview = (patch) => savePro({ review: { ...review(), ...patch } });

  /* ---------- who's signed in ---------- */
  const P = pro.profile || {};
  const name = P.first || firstName(pro.email) || "Amaka";
  const last = P.last || (P.first ? "" : "Obi");
  $("[data-me-initials]").textContent = `${name[0]}${last[0] || ""}`.toUpperCase();
  $("[data-me-name]").textContent = last ? `${name} ${last[0]}.` : name;
  $("[data-me-title]").textContent = pro.title || "Accountant";
  wireSidebar("dashboard");

  /* links and buttons that have nowhere to go yet (parked) */
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());

  /* ---------- the credential the team asks about (P3-05, P3-07) ---------- */
  const credId = Object.keys(P.creds || {})[0] || "ICAN";
  const credNumber = P.creds?.[credId]?.number || "ICAN/2019/045812";

  /* ---------- drawing ---------- */
  const track = $("[data-track]");
  const labels = $("[data-track-labels]");
  function drawTrack(state) {
    const [now, problem] = TRACK[state];
    track.innerHTML = STEPS.map(([label, icon], i) => {
      const kind = i < now ? "done" : i === now ? (problem ? "error" : "now") : "todo";
      const ico = kind === "done" ? "t-check" : kind === "error" ? "t-report" : icon;
      const said = kind === "done" ? "done" : kind === "now" ? "in progress" : kind === "error" ? "needs fixing" : "to come";
      return `<li class="pd-track__step is-${kind}"${kind === "now" || kind === "error" ? ' aria-current="step"' : ""}><span class="pd-track__dot"><i style="--ico: url('/assets/pro/dash/${ico}.svg')"></i></span><span class="sr-only">${label}, ${said}</span></li>`;
    }).join("");
    labels.innerHTML = STEPS.map(([label], i) => `<span${i <= now ? ' class="is-on"' : ""}>${label}</span>`).join("");
  }

  function drawRefs(refs, compact) {
    $("[data-refs]").classList.toggle("is-compact", !!compact);
    $("[data-refs-sub]").hidden = !!compact;
    $("[data-refs-private]").hidden = !compact;
    if (compact) {
      $("[data-refs]").innerHTML = refs.map((r, i) => `<li class="pd-ref-line"><img src="/assets/pro/pay/person.svg" width="17" height="17" alt="" /><span>${esc(r.name)}, ${esc(r.title)} · Replied ${esc(r.repliedOn || REPLIED_ON[i])}</span></li>`).join("");
      return;
    }
    $("[data-refs]").innerHTML = refs
      .map((r) => {
        const done = r.status === "replied";
        return `<li class="pd-ref"><span class="pd-ref__pic" aria-hidden="true"><span class="pd-ref__face"><img src="/assets/pro/dash/r-person.svg" width="16" height="16" alt="" /></span>${done ? `<span class="pd-ref__badge is-ok"><img src="/assets/pro/dash/r-check.svg" width="8" height="8" alt="" /></span>` : `<img class="pd-ref__badge" src="/assets/pro/dash/r-clock.svg" width="16" height="16" alt="" />`}</span><span class="pd-ref__copy"><strong>${esc(r.name)}</strong><span>${esc(r.title)} · ${done ? "Replied" : `Emailed ${esc(r.sent)}`}</span></span></li>`;
      })
      .join("");
  }

  const both = (refs) => `${esc(first(refs[0].name))} and ${esc(first(refs[1].name))}`;
  const pay = () => loadPro().pay || {};

  /* P5-01: what being verified gets you, and the way to pay */
  const GETS = [
    ["Employers come to you.", "Only verified profiles show up in search, so you’re not lost among unchecked CVs."],
    ["Your details stay private.", "Employers see your phone and email only after you accept their request."],
    ["No agent taking a cut.", "Employers contact you directly. No agent fees, ever."],
    ["Your badge is earned.", "Checked credentials &amp; references sit on your profile for every employer to see."],
  ];
  const getsCard = () => `<section class="pd-card pd-gets" aria-labelledby="pd-gets-title">
      <h2 class="pd-gets__title" id="pd-gets-title">What being verified gets you</h2>
      <ul class="pd-gets__list" role="list">${GETS.map(([h, t]) => `<li><span class="pd-gets__tick"><img src="/assets/pro/pay/benefit-check.svg" width="12" height="12" alt="" /></span><p><strong>${h}</strong> ${t}</p></li>`).join("")}</ul>
      <div class="pd-gets__fee"><p>One fee of <strong>${FEE}</strong>. No monthly charge.</p><a class="pd-pill is-primary" href="/professional/checkout.html">Make payment to go live</a></div>
    </section>`;

  const card = (inner, cls = "") => `<section class="pd-card pd-note ${cls}">${inner}</section>`;
  const latest = (at, text, { head = "Latest from Hilora", muted = false } = {}) =>
    card(`<div class="pd-note__head"><h2 class="pd-note__title">${head}</h2><p class="pd-note__at">${esc(at)}</p></div><div class="pd-note__text${muted ? " is-muted" : ""}">${text}</div>`);

  function finishCard() {
    const p = loadPro();
    const skills = p.skills?.length || 0;
    const prefs = !!p.prefs;
    const both = skills && prefs;
    const done = [skills ? `${skills} ${skills === 1 ? "skill" : "skills"} added` : "", prefs ? "Preferences saved" : ""].filter(Boolean);
    return card(`<h2 class="pd-note__flag is-warn"><img src="/assets/pro/dash/user-ok.svg" width="24" height="24" alt="" />${both ? "Profile finished" : "Finish your profile"}</h2>
      <p class="pd-note__text">${both ? "Employers will find you by these once you go live. You can change them any time." : "Add your skills and preferences before you go live. Employers search by them, and they don’t hold up your review."}</p>
      ${done.length ? `<ul class="pd-done" role="list">${done.map((d) => `<li><img src="/assets/pro/i-ok.svg" width="16" height="16" alt="" />${d}</li>`).join("")}</ul>` : ""}
      <div class="pd-actions"><button type="button" class="pd-pill" data-open-skills>${skills ? "Edit skills" : "Add skills"}</button><button type="button" class="pd-textlink" data-open-prefs>${prefs ? "Edit preferences" : "Set preferences"}</button></div>`, "pd-finish");
  }

  function uploadBox() {
    const file = upload.files.more;
    return file || fileProblem("more")
      ? fileBox("more", file, { label: "Upload a new copy", what: "copy" })
      : `<label class="pd-drop" data-drop><span class="pd-drop__icon"><img src="/assets/pro/dash/upload.svg" width="24" height="24" alt="" /></span><span class="pd-drop__text"><strong>Drag your licence here</strong><span>or choose a file from your device</span><span class="pd-drop__rule">PDF, JPG or PNG, up to 10 MB</span></span><span class="pb-btn pb-btn--ghost pd-drop__btn">Choose file</span><input type="file" class="sr-only" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-file-input="more" aria-describedby="n-upload" /></label>`;
  }
  function uploadCard() {
    return card(`<h2 class="pd-note__title">Upload a new copy</h2><p class="pd-note__lead">We’ll pick your review back up as soon as it arrives.</p><div data-upload-box>${uploadBox()}</div><p class="au-note" id="n-upload" hidden></p><div class="pd-actions"><button type="button" class="pd-pill is-primary" data-send-upload>Send to our team</button></div>`, "pd-upload");
  }

  const STATE = {
    asked: (refs, L) => ({
      title: "Checking your references",
      sub: "Day 1 of 3. Most referees reply within 3 days.",
      side: [L || latest("Tue 10 Dec, 2:15pm", `We emailed ${esc(first(refs[0].name))} &amp; ${esc(first(refs[1].name))} a short reference form. We’ll email you as each one replies.`), finishCard()],
    }),
    one: (refs, L) => ({
      title: "Checking your references",
      sub: `Day 3 of 3. ${esc(first(waiting(refs).name))} hasn’t replied yet.`,
      side: [
        L || latest("Fri 13 Dec, 9:00am", `${esc(first(replied(refs).name))} has replied. It remains ${esc(first(waiting(refs).name))}.`),
        card(`<h2 class="pd-note__flag is-warn"><img src="/assets/pro/dash/phone-off.svg" width="24" height="24" alt="" />${esc(first(waiting(refs).name))} can’t reply?</h2><p class="pd-note__text">Add someone else in ${her(waiting(refs))} place and we’ll email them straight away.</p><div class="pd-actions"><button type="button" class="pd-pill" data-open-ref>Change referee</button></div>`),
      ],
    }),
    expired: (refs) => ({
      title: "Waiting on a referee",
      sub: `${esc(first(waiting(refs).name))}’s link expired on Tue 17 Dec.`,
      top: "Your profile isn’t live yet. One thing needs you.",
      fee: true,
      side: [
        card(`<h2 class="pd-note__title">Add another referee</h2><p class="pd-note__text">${esc(first(waiting(refs).name))} hasn’t replied in 7 days, so ${her(waiting(refs))} link has expired. Add someone else and we’ll carry on.</p><div class="pd-actions"><button type="button" class="pd-pill is-primary" data-open-ref>Add another referee</button></div>`),
        latest("Tue 17 Dec, 9:00am", "We need two replies before our team can review your profile.", { muted: true }),
      ],
    }),
    review: (refs, L) => ({
      title: "In our review",
      sub: "About 2 working days. We’ll email you when it’s done.",
      side: [L || latest("Thu 12 Dec, 4:10pm", "Both referees have replied! We’re now checking your identity, credentials and references."), finishCard()],
    }),
    more: () => ({
      title: "We need one more thing",
      sub: "Your review is paused until you upload it.",
      top: "Your profile isn’t live yet. One thing needs you.",
      side: [latest("Fri 13 Dec, 11:30am", `“Your ${esc(credId)} certificate is hard to read. Please upload a clearer copy or a current membership letter.”`, { head: "From our team" }), uploadCard()],
    }),
    closer: () => ({
      title: "Taking a closer look",
      sub: "Up to 5 working days. You don’t need to do anything.",
      side: [latest("Fri 13 Dec, 3:00pm", "One of your references needs a second check. This is routine."), finishCard()],
    }),
    approved: (refs) => ({
      hello: `Congratulations, ${name}`,
      top: "You’re verified. Here’s what that means for you.",
      title: "You’re verified and approved!",
      sub: `Approved on Sun 15 Dec. Your references and ${esc(credId)} membership checked out.`,
      fee: { title: `Registration fee: ${FEE}, once`, text: feeBasis(P), href: "/professional/checkout.html" },
      help: "Payment questions or contact Hilora",
      plan: `${FEE}, once. Go live whenever you’re ready.`,
      side: [getsCard(), latest(APPROVED_AT, `${both(refs)} vouched for you, and ${esc(credId)} confirmed your membership. Your profile is ready for employers whenever you are.`, { muted: true })],
    }),
    pending: () => ({
      top: "Your profile goes live when your transfer clears.",
      title: "Confirming your payment",
      sub: "Transfers usually clear within a few minutes, sometimes up to an hour.",
      fee: { title: `${FEE} transfer sent`, text: `Marked as sent ${pay().sentAt || SENT_AT}`, href: "/professional/checkout.html" },
      help: "Payment questions or contact Hilora",
      plan: `Transfer of ${FEE} sent. We’re confirming it.`,
      side: [latest(pay().sentAt || SENT_AT, `You marked your ${FEE} transfer as sent (reference ${esc(pay().ref || PAY_REF)}). We’ll email you the moment it clears and your profile goes live.`, { muted: true }), finishCard()],
    }),
    live: () => ({
      hello: `Welcome, ${name}`,
      top: "Your profile is live.",
      title: "You’re live",
      sub: "Employers can now find you in search.",
      fee: { title: `${FEE} paid`, text: `${PAID_DAY}. Receipt emailed` },
      help: "Contact Hilora",
      plan: `Paid on ${PAID_DAY}. Nothing else to pay.`,
      compactRefs: true,
      side: [latest(pay().paidAt || PAID_AT, "Payment received. Your profile is live and employers can now find you.", { muted: true })],
    }),
    declined: () => ({
      title: "Not approved",
      sub: `${esc(credId)} couldn’t confirm your membership.`,
      top: "Your profile isn’t live yet. One thing needs fixing.",
      error: true,
      side: [
        card(`<div class="pd-note__head"><h2 class="pd-note__title">From our team</h2><p class="pd-note__at">Mon 16 Dec, 10:00am</p></div><div class="pd-note__text"><p>${esc(credId)} couldn’t confirm membership number ${esc(credNumber)}. It may have been entered wrongly, or the membership may have lapsed.</p><p>You haven’t been charged. Correct the number or upload proof your membership is current, then send your profile back to us.</p></div><div class="pd-actions pd-actions--top"><a class="pd-pill is-primary" href="/professional/build.html?step=3">Fix and resubmit</a></div><p class="pd-note__line">Think this is a mistake? <a href="#" data-parked>Contact our team</a></p>`),
      ],
    }),
  };

  const home = initHome({ announce });
  const isHome = () => review().state === "live" && !!loadPro().home;

  function draw() {
    const showHome = isHome();
    $(".pd-top").hidden = showHome;
    $(".pd-body").hidden = showHome;
    $("[data-home]").hidden = !showHome;
    if (showHome) {
      document.body.dataset.state = "home";
      home.draw();
      return;
    }
    const r = review();
    const L = r.latest ? latest(r.latest.at, esc(r.latest.text)) : null;
    const s = STATE[r.state](r.refs, L);
    document.body.dataset.state = r.state;
    $("[data-status-title]").innerHTML = s.title;
    $("[data-status-title]").classList.toggle("is-error", !!s.error);
    $("[data-status-sub]").innerHTML = s.sub;
    $("[data-hello]").textContent = s.hello || `Welcome back, ${name}`;
    $("[data-top-sub]").textContent = s.top || "Your profile isn’t live yet.";
    drawFee(s.fee);
    $("[data-help-text]").textContent = s.help || "Change a referee or contact Hilora";
    $("[data-plan-text]").textContent = s.plan || `${FEE}, paid once after we approve you. Nothing to pay now.`;
    drawTrack(r.state);
    drawRefs(r.refs, s.compactRefs);
    $("[data-side]").innerHTML = s.side.join("");
  }

  /* the fee link: parked in F3 (expired), to the checkout in F5, receipt parked once paid */
  function drawFee(fee) {
    const link = $("[data-fee]");
    link.hidden = !fee;
    if (!fee) return;
    if (fee === true) fee = { title: `${FEE} registration fee`, text: "Paid once, after we approve you" };
    $("[data-fee-title]").textContent = fee.title;
    $("[data-fee-text]").textContent = fee.text;
    link.href = fee.href || "#";
    link.toggleAttribute("data-parked", !fee.href);
  }

  /* ---------- P5-05: you're live (once, after paying) ---------- */
  const liveDialog = $("[data-live-dialog]");
  function celebrate() {
    const p = pay();
    if (review().state !== "live" || !p.celebrate) return;
    savePro({ pay: { ...p, celebrate: false } });
    $("[data-live-initials]").textContent = $("[data-me-initials]").textContent;
    liveDialog.showModal();
    liveDialog.querySelector("[data-close]:not(.pd-live__x)").focus();
    /* one burst from the photo as the modal settles, the same as the contractor's "You're live"; it falls, fades and clears */
    setTimeout(() => {
      if (!liveDialog.open) return;
      const r = liveDialog.querySelector(".pd-live__photo").getBoundingClientRect();
      confetti({ x: r.left + r.width / 2, y: r.top + r.height * 0.45, count: 120, spread: 75 });
    }, 300);
  }
  liveDialog.addEventListener("close", () => {
    if (!loadPro().home) savePro({ home: { ...NEW_HOME } });
    draw();
    $("#ph-name").focus();
  });

  /* ---------- P3-05: upload a clearer copy ---------- */
  const upload = { files: {} };
  const side = $("[data-side]");
  const redrawUpload = () => (side.querySelector("[data-upload-box]").innerHTML = uploadBox());
  function pick(f) {
    const ok = takeFile("more", f, upload);
    if (!ok) delete upload.files.more;
    redrawUpload();
    setNote("n-upload", "");
    announce(ok ? `${f.name} is ready to send.` : "That file can’t be used. Choose another.");
    side.querySelector(ok ? "[data-send-upload]" : "[data-upload-box] input")?.focus();
  }
  side.addEventListener("change", (e) => {
    const input = e.target.closest("[data-file-input]");
    if (input?.files[0]) pick(input.files[0]);
  });
  side.addEventListener("click", (e) => {
    const view = e.target.closest("[data-file-view]");
    if (view) viewFile(view.dataset.fileView);
  });
  side.addEventListener("dragover", (e) => {
    const drop = e.target.closest("[data-drop]");
    if (!drop) return;
    e.preventDefault();
    drop.classList.add("is-over");
  });
  side.addEventListener("dragleave", (e) => e.target.closest("[data-drop]")?.classList.remove("is-over"));
  side.addEventListener("drop", (e) => {
    const drop = e.target.closest("[data-drop]");
    if (!drop) return;
    e.preventDefault();
    drop.classList.remove("is-over");
    if (e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]);
  });
  side.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-send-upload]");
    if (!btn) return;
    if (!upload.files.more) {
      setNote("n-upload", fileProblem("more") ? "Choose a PDF, JPG or PNG under 10 MB to send." : "Choose a file to send to our team.");
      side.querySelector("[data-upload-box] input")?.focus();
      return;
    }
    busy(btn, true);
    setTimeout(() => {
      setReview({ state: "review", refs: review().refs.map((r) => ({ ...r, status: "replied" })), latest: { at: "Fri 13 Dec, 2:05pm", text: `Thanks, we’ve got your new copy (${upload.files.more.name}, ${fileSize(upload.files.more.size)}). Your review has started again.` } });
      draw();
      announce("Sent. Your review has started again.");
      $("#pd-status-title").setAttribute("tabindex", "-1");
      $("#pd-status-title").focus();
    }, 700);
  });

  /* ---------- P3-03a: add another referee ---------- */
  const refDialog = $("[data-ref-dialog]");
  const refForm = $("[data-ref-form]");
  const rf = (k) => refForm.elements[`nr-${k}`];
  let tried = false;
  function openRef() {
    const r = review();
    const out = r.refs.findIndex((x) => x.status !== "replied");
    const gone = r.refs[out];
    refDialog.dataset.out = out;
    $("[data-ref-text]").textContent = `They’ll replace ${first(gone.name)}. We’ll email them a new link straight away.`;
    $("[data-ref-fields]").innerHTML = `
      <div class="pb-row">${field({ name: "nr-name", label: "Full name", attrs: 'autocomplete="off"' })}${field({ name: "nr-title", label: "Their job title", attrs: 'autocomplete="off"' })}</div>
      <div class="pb-row">${field({ name: "nr-company", label: "Company", attrs: 'autocomplete="off"' })}${select({ name: "nr-how", label: "How you know them", options: optionsHtml(KNOW_HOW, "") })}</div>
      <div class="pb-row">${field({ name: "nr-email", label: "Work email", type: "email", attrs: 'autocomplete="off" spellcheck="false"' })}${field({ name: "nr-phone", label: "Phone", type: "tel", attrs: 'autocomplete="off" inputmode="tel"' })}</div>`;
    tried = false;
    refDialog.showModal();
    rf("name").focus();
  }
  watchFields(refForm);
  function checkRef(quiet) {
    const r = review();
    const out = +refDialog.dataset.out;
    const stay = r.refs[1 - out];
    const gone = r.refs[out];
    const v = (k) => rf(k).value.trim();
    const email = v("email").toLowerCase();
    const nm = v("name").toLowerCase();
    let emailProblem = "";
    if (!email) emailProblem = "Enter their work email";
    else if (!EMAIL_RE.test(email)) emailProblem = "Enter a full email address, like name@company.com";
    else if (email === (loadPro().email || "").toLowerCase()) emailProblem = "Use your referee’s email, not your own.";
    else if (email === (stay.email || "").toLowerCase()) emailProblem = "Each referee needs their own email address.";
    else if (email === (gone.email || "").toLowerCase()) emailProblem = `That’s ${first(gone.name)}’s email. Add someone else.`;
    let nameProblem = nm ? "" : "Enter their full name";
    if (!nameProblem && nm === stay.name.toLowerCase()) nameProblem = "Your two referees must be different people.";
    else if (!nameProblem && nm === gone.name.toLowerCase()) nameProblem = `Add someone other than ${first(gone.name)}.`;
    return report([
      [rf("name"), nameProblem],
      [rf("title"), v("title") ? "" : "Enter their job title"],
      [rf("company"), v("company") ? "" : "Enter where they work, or worked, with you"],
      [rf("how"), v("how") ? "" : "Choose how you know them"],
      [rf("email"), emailProblem],
      [rf("phone"), !v("phone") ? "Enter their phone number" : normalPhone(v("phone")) ? "" : "Enter all 11 digits, like 0803 555 0190."],
    ], quiet);
  }
  refForm.addEventListener("input", () => tried && checkRef(true));
  refForm.addEventListener("change", () => tried && checkRef(true));
  refForm.addEventListener("submit", (e) => {
    e.preventDefault();
    tried = true;
    if (!checkRef(false)) return;
    const btn = refForm.querySelector('[type="submit"]');
    busy(btn, true);
    setTimeout(() => {
      busy(btn, false);
      const r = review();
      const out = +refDialog.dataset.out;
      const v = (k) => rf(k).value.trim();
      const day = r.state === "expired" ? "17 Dec" : "13 Dec";
      const added = { name: v("name"), title: v("title"), company: v("company"), how: v("how"), email: v("email"), phone: normalPhone(v("phone")), status: "emailed", sent: day };
      const refs = r.refs.map((x, i) => (i === out ? added : x));
      /* the new referee gets a fresh form (F4), not the old one's answers */
      const forms = { ...(loadPro().refForms || {}) };
      delete forms[out];
      savePro({ refForms: forms });
      setReview({ state: "asked", refs, latest: { at: `${r.state === "expired" ? "Tue" : "Fri"} ${day}, 9:20am`, text: `We emailed ${first(added.name)} a short reference form. We’ll email you when they reply.` } });
      refDialog.close();
      draw();
      announce(`Link sent to ${first(added.name)}.`);
      $("#pd-status-title").setAttribute("tabindex", "-1");
      $("#pd-status-title").focus();
    }, 600);
  });

  /* ---------- dialogs and panels: close on X, Cancel, Esc or the backdrop ---------- */
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => {
      if (e.target === d || e.target.closest("[data-close]")) d.close();
    });
    d.addEventListener("close", () => d.querySelectorAll(".bz-input").forEach((b) => b.classList.remove("is-invalid")));
  });

  const skills = initSkills({ announce, onSave: draw });
  const prefs = initPrefs({ announce, onSave: draw });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-ref]")) openRef();
    else if (e.target.closest("[data-open-skills]")) skills.open();
    else if (e.target.closest("[data-open-prefs]")) prefs.open();
  });

  draw();
  celebrate();
  if (import.meta.env?.DEV || params.has("preview")) addPicker();
}

/* the dashboard's own states: F3 and F5 (verification, paying), P6 home and
   the paused profile; the other pages' states sit in their own pickers */
function addPicker() {
  const box = document.createElement("label");
  box.className = "bz-picker";
  const p = loadPro();
  const now = p.review?.state === "live" && p.home ? (p.home.paused && !p.home.proof && !p.home.pending && !p.home.answers ? "paused" : !p.home.answers && !p.home.msgs && p.home.slot === undefined && !p.home.pending && !p.home.paused && !p.home.renewal && !p.home.boost && HOME_FRAMES.find(([, , h]) => h.stage === p.home.stage && h.open === p.home.open)?.[0]) || "" : p.review?.state;
  const refs = loadPro().review?.refs || [];
  const next = Math.max(0, refs.findIndex((r) => r.status !== "replied"));
  const mine = [...FRAMES, ...LIVE_FRAMES.filter(([, , , to]) => !to)];
  box.innerHTML = `Preview state<select>${mine.some(([s]) => s === now) ? "" : `<option value="" selected>Live (changed here)</option>`}${mine.map(([s, name]) => `<option value="${s}"${s === now ? " selected" : ""}>${name}</option>`).join("")}</select><a class="bz-picker__link" href="/professional/reference-email.html?ref=${next}">F4 Referee’s email</a><a class="bz-picker__link" href="/professional/emails.html">F11 Emails</a>`;
  box.querySelector("select").addEventListener("change", (e) => {
    const url = new URL(location.href);
    url.searchParams.set("state", e.target.value);
    location.href = url;
  });
  document.body.append(box);
}
