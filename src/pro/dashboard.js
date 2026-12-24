/**
 * F3 WAIT FOR VERIFICATION (professional/dashboard.html), frames P3-01 to P3-07 and P3-04a.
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
 * Each state's one action sits in the status card ("Needs you" when it's
 * on the professional), and "View activity" opens P3-04a: what's happened
 * so far, newest first. Skills and preferences are now F2 steps 6 and 7.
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
import { SAMPLE_REFS, SENT, REF_STATUS, REPLIED_ON, STEPS, TRACK, TRACK_DATES, FRAMES, FEE, APPROVED_AT, PAY_REF, SENT_AT, PAID_AT, PAID_DAY, PAY_FOR, feeBasis } from "./dash-data.js";
import { initHome } from "./home.js";
import { confetti } from "../business/confetti.js";
import { HOME_FRAMES, TALK_FRAMES, BOOST_FRAMES, SETTINGS_FRAMES, NEW_HOME, wireSidebar, mainCred } from "./home-data.js";
import { EDIT_FRAMES } from "./edit-data.js";

const KNOWN = FRAMES.map(([s]) => s);
const LIVE_FRAMES = [...HOME_FRAMES, ...TALK_FRAMES, ...EDIT_FRAMES, ...BOOST_FRAMES, ...SETTINGS_FRAMES];
const HOME_KNOWN = LIVE_FRAMES.map(([s]) => s);
const OPENS = { "expired-add": ["expired", "referee"], "review-activity": ["review", "activity"] };
const SAMPLE_NEW_REF = { name: "Ifeanyi Okafor", title: "Finance Director", company: "Flour Mills of Nigeria", how: "Senior manager", email: "ifeanyi.okafor@fmnplc.com", phone: "0803 555 0190" };
const $ = (s, root = document) => root.querySelector(s);
const first = (name = "") => name.trim().split(/\s+/)[0];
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
  /* two frames are a state with something open on top */
  const frame = params.get("state");
  const asked = OPENS[frame]?.[0] || frame;
  /* a frame that borrowed another role gives the account back first */
  if (asked && pro.lent) pro = savePro({ ...pro.lent, lent: undefined });
  if (KNOWN.includes(asked)) {
    pro = savePro({ review: startReview(asked, pro), pay: PAY_FOR[asked] || null, home: null });
  } else if (HOME_KNOWN.includes(asked)) {
    const [, , home, goTo, lend] = LIVE_FRAMES.find(([s]) => s === asked);
    /* frames that share a page (the Boost states) tell that page's picker which one this is */
    sessionStorage.setItem("hilora:pick", asked);
    pro = savePro({ review: startReview("live", pro), pay: { ...PAY_FOR.live, celebrate: false }, home: { ...home } });
    if (lend) {
      const patch = lend(pro);
      pro = savePro({ ...patch, lent: Object.fromEntries(Object.keys(patch).map((k) => [k, pro[k] ?? null])) });
    }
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
  const credId = mainCred(pro); /* null: no licence, so it's the degree they ask about */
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
    const dates = TRACK_DATES[state] || [];
    labels.innerHTML = STEPS.map(([label], i) => {
      const [when, tone] = dates[i] || [];
      return `<span${i <= now ? ' class="is-on"' : ""}>${label}${when ? `<small${tone ? ' class="is-alert"' : ""}>${esc(when)}</small>` : ""}</span>`;
    }).join("");
  }

  function drawRefs(refs, compact) {
    const n = refs.filter((r) => r.status === "replied").length;
    $("[data-refs-title]").textContent = n === refs.length ? "Both referees replied" : `Your referees: ${n} of ${refs.length} replied`;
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

  /* the team's words, quoted in the status card (P3-05, P3-07) */
  const quote = (text, at) => `<div class="pd-quote"><p>${text}</p><p class="pd-quote__at">Our team · ${at}</p></div>`;

  function uploadBox() {
    const file = upload.files.more;
    return file || fileProblem("more")
      ? fileBox("more", file, { label: "Upload a new copy", what: "copy" })
      : `<label class="pd-drop" data-drop><span class="pd-drop__icon"><img src="/assets/pro/dash/upload.svg" width="24" height="24" alt="" /></span><span class="pd-drop__text"><strong>Drag your new copy here</strong><span>or choose a file from your device</span><span class="pd-drop__rule">PDF, JPG or PNG, up to 10 MB</span></span><span class="pb-btn pb-btn--ghost pd-drop__btn">Choose file</span><input type="file" class="sr-only" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" data-file-input="more" aria-describedby="n-upload" /></label>`;
  }

  const STATE = {
    /* headings say what's happening, or what to do (the user's wording rule, 24 Dec) */
    asked: (refs) => {
      const left = refs.filter((r) => r.status !== "replied");
      const who = left.map((r) => esc(first(r.name)));
      return {
        title: left.length === 1 ? `Waiting for ${who[0]} to reply` : "Waiting for your referees to reply",
        sub: `We emailed ${who.join(" and ")} on ${esc((left[0] || refs[0]).sent || SENT)}. Most referees reply within 3 days. You don’t need to do anything.`,
      };
    },
    one: (refs) => ({
      title: `${esc(first(replied(refs).name))} replied. Waiting for ${esc(first(waiting(refs).name))}`,
      sub: `${esc(first(waiting(refs).name))} has until Tue 17 Dec to reply. You don’t need to do anything yet.`,
      more: `<div class="pd-actions"><p class="pd-actions__q">${esc(first(waiting(refs).name))} can’t reply?</p><button type="button" class="pd-pill" data-open-ref>Change referee</button></div>`,
    }),
    expired: (refs) => ({
      flag: true,
      title: "Add another referee to continue",
      sub: `${esc(first(waiting(refs).name))} didn’t reply within 7 days, so the link expired. We need two replies to review your profile.`,
      top: "Your profile isn’t live yet. You have one thing to do.",
      fee: true,
      more: `<div class="pd-actions"><button type="button" class="pd-pill is-primary" data-open-ref>Add another referee</button></div>`,
    }),
    review: () => ({
      title: "We’re reviewing your profile",
      sub: "This takes about 2 working days. We’ll email you the result. You don’t need to do anything.",
    }),
    more: () => ({
      flag: true,
      title: `Upload a clearer copy of your ${credId ? esc(credId) : "degree"} certificate`,
      sub: "Your review is paused until you send it.",
      top: "Your profile isn’t live yet. You have one thing to do.",
      more: `${quote(`“Your ${credId ? `${esc(credId)} certificate is hard to read. Please upload a clearer copy or a current membership letter.` : "degree certificate is hard to read. Please upload a clearer copy or a statement of result."}”`, "Fri 13 Dec, 11:30am")}
        <div data-upload-box>${uploadBox()}</div><p class="au-note" id="n-upload" hidden></p>
        <div class="pd-actions"><button type="button" class="pd-pill is-primary" data-send-upload>Send to our team</button></div>`,
    }),
    closer: () => ({
      title: "We’re checking one reference again",
      sub: "This is routine and takes up to 5 working days. We’ll email you the result. You don’t need to do anything.",
    }),
    declined: () => ({
      flag: true,
      error: true,
      title: `Not approved. Correct your ${credId ? esc(credId) : "degree"} details and resubmit`,
      sub: `${credId ? `${esc(credId)} couldn’t confirm your membership.` : "We couldn’t confirm your degree."} You haven’t been charged.`,
      top: "Your profile isn’t live yet. You have one thing to do.",
      more: `${quote(credId ? `${esc(credId)} couldn’t confirm membership number ${esc(credNumber)}. It may have been entered wrongly, or the membership may have lapsed. Correct it or upload proof it’s current, then send your profile back.` : "Your school couldn’t find your degree under this name and year. Correct the details or upload a clearer certificate, then send your profile back.", "Mon 16 Dec, 10:00am")}
        <div class="pd-actions"><a class="pd-pill is-primary" href="/professional/build.html?step=${credId ? 3 : 2}">Fix and resubmit</a></div>
        <p class="pd-status__line">Think this is a mistake? <a href="#" data-parked>Contact our team</a></p>`,
    }),
    approved: () => ({
      hello: `Congratulations, ${name}`,
      flag: true,
      top: "Your profile isn’t live yet. You have one thing to do.",
      title: `You’re approved. Pay ${FEE} to go live`,
      sub: `Your references and ${credId ? `${esc(credId)} membership` : "degree"} checked out. You pay this fee once.`,
      help: "Payment questions or contact Hilora",
      plan: `${FEE}, once. Go live whenever you’re ready.`,
      extra: getsCard(),
      ask: "Questions about your payment?",
    }),
    pending: () => ({
      top: "Your profile goes live when your transfer clears.",
      title: `We’re confirming your ${FEE} transfer`,
      sub: "This usually takes a few minutes, sometimes up to an hour. You don’t need to do anything.",
      fee: { title: `${FEE} transfer sent`, text: `Marked as sent ${pay().sentAt || SENT_AT}`, href: "/professional/checkout.html" },
      help: "Payment questions or contact Hilora",
      plan: `Transfer of ${FEE} sent. We’re confirming it.`,
      ask: "Questions about your payment?",
    }),
    live: () => ({
      hello: `Welcome, ${name}`,
      top: "Your profile is live.",
      title: "Your profile is live",
      sub: "Employers can now find you in search.",
      fee: { title: `${FEE} paid`, text: `${PAID_DAY}. Receipt emailed` },
      help: "Contact Hilora",
      plan: `Paid on ${PAID_DAY}. Nothing else to pay.`,
      compactRefs: true,
      ask: "Questions about your payment?",
    }),
  };

  /* ---------- P3-04a activity: newest first, with what happens next on top ---------- */
  function activity(r) {
    const [a, b] = r.refs;
    const rep = replied(r.refs);
    const wait = waiting(r.refs);
    const base = [
      [`We emailed ${first(a.name)} and ${first(b.name)} a reference form`, "Hilora · Tue 10 Dec, 2:15pm"],
      ["You submitted your profile", "You · Tue 10 Dec, 2:05pm"],
    ];
    const oneIn = [[`${rep.name} replied`, "Hilora · Wed 11 Dec, 6:20pm"], ...base];
    const bothIn = [["Both referees replied. Our review started", "Hilora · Thu 12 Dec, 4:10pm"], [`${a.name} replied`, "Hilora · Wed 11 Dec, 6:20pm"], ...base];
    const ok = [["You’re verified and approved", `Hilora · ${APPROVED_AT}`], ...bothIn];
    const L = {
      asked: [[`Next: ${first(a.name)} and ${first(b.name)} reply`, "Most referees reply within 3 days"], base],
      one: [[`Next: ${first(wait.name)} replies`, "The link is open until Tue 17 Dec"], oneIn],
      expired: [["Next: add another referee", "We need two replies before our team can review your profile"], [[`${first(wait.name)}’s link expired`, "Hilora · Tue 17 Dec, 9:00am"], ...oneIn]],
      review: [["Next: our team finishes the review", "About 2 working days"], bothIn],
      more: [["Next: send our team a clearer copy", "Your review is paused until then"], [[`Our team asked for a clearer ${credId || "degree"} certificate`, "Our team · Fri 13 Dec, 11:30am"], ...bothIn]],
      closer: [["Next: our team finishes the second check", "Up to 5 working days"], [["One reference needs a second check", "Hilora · Fri 13 Dec, 3:00pm"], ...bothIn]],
      declined: [["Next: fix and resubmit", "You haven’t been charged"], [[`Not approved. ${credId ? `${credId} couldn’t confirm your membership` : "We couldn’t confirm your degree"}`, "Our team · Mon 16 Dec, 10:00am"], ...bothIn]],
      approved: [[`Next: pay ${FEE} to go live`, "Whenever you’re ready"], ok],
      pending: [["Next: we confirm your transfer", "Usually within a few minutes, sometimes up to an hour"], [["You marked your transfer as sent", `You · ${pay().sentAt || SENT_AT}`], ...ok]],
      live: [null, [["Payment received. You’re live", `Hilora · ${pay().paidAt || PAID_AT}`], ...ok]],
    }[r.state];
    const [next, done] = L;
    const past = r.latest ? [[r.latest.text, `Hilora · ${r.latest.at}`], ...done] : done;
    return [...(next ? [[...next, true]] : []), ...past];
  }
  const actPanel = $("[data-activity-panel]");
  function openActivity() {
    const r = review();
    $("[data-activity]").innerHTML = activity(r)
      .map(([what, when, next]) => `<li class="pd-act__item${next ? " is-next" : ""}"><span class="pd-act__rail" aria-hidden="true"><i></i></span><div class="pd-act__text"><p class="pd-act__what">${esc(what)}</p><p class="pd-act__when">${esc(when)}</p></div></li>`)
      .join("");
    $("[data-activity-q]").textContent = STATE[r.state](r.refs).ask || "Questions about your review?";
    actPanel.showModal();
    actPanel.querySelector("[data-close]").focus();
  }
  actPanel.addEventListener("close", () => $("[data-open-activity]").focus());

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
    const s = STATE[r.state](r.refs);
    document.body.dataset.state = r.state;
    $("[data-status-title]").innerHTML = s.title;
    $("[data-status-title]").classList.toggle("is-error", !!s.error);
    $("[data-status-sub]").innerHTML = s.sub;
    $("[data-status-flag]").hidden = !s.flag;
    $("[data-status-more]").innerHTML = s.more || "";
    $("[data-status-more]").hidden = !s.more;
    $("[data-extra]").innerHTML = s.extra || "";
    $("[data-extra]").hidden = !s.extra;
    $("[data-hello]").textContent = s.hello || `Welcome back, ${name}`;
    $("[data-top-sub]").textContent = s.top || "Your profile isn’t live yet.";
    drawFee(s.fee);
    $("[data-help-text]").textContent = s.help || "Change a referee or contact Hilora";
    $("[data-plan-text]").textContent = s.plan || `${FEE}, paid once after we approve you. Nothing to pay now.`;
    drawTrack(r.state);
    drawRefs(r.refs, s.compactRefs);
  }

  /* the fee link: parked in F3 (expired), to the checkout in F5, receipt parked once paid */
  function drawFee(fee) {
    const link = $("[data-fee]");
    link.hidden = !fee;
    if (!fee) return;
    if (fee === true) fee = { title: `${FEE} registration fee`, text: "Nothing to pay now. You pay once, after we approve you." };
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
  const side = $("[data-status-more]");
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
    $("[data-ref-title]").textContent = r.state === "expired" ? "Add another referee" : `Replace ${first(gone.name)} with another referee`;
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

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-ref]")) openRef();
    else if (e.target.closest("[data-open-activity]")) openActivity();
  });

  draw();
  celebrate();
  if (OPENS[frame]?.[1] === "activity") openActivity();
  if (OPENS[frame]?.[1] === "referee") {
    openRef();
    for (const [k, v] of Object.entries(SAMPLE_NEW_REF)) {
      rf(k).value = v;
      rf(k).closest(".bz-input").classList.add("is-filled");
    }
  }
  if (import.meta.env?.DEV || params.has("preview")) addPicker(OPENS[frame] ? frame : "");
}

/* the dashboard's own states: F3 and F5 (verification, paying), P6 home and
   the paused profile; the other pages' states sit in their own pickers */
function addPicker(opened) {
  const box = document.createElement("label");
  box.className = "bz-picker";
  const p = loadPro();
  const now = opened || (p.review?.state === "live" && p.home ? (p.home.paused && !p.home.proof && !p.home.pending && !p.home.answers ? "paused" : !p.home.answers && !p.home.msgs && p.home.slot === undefined && !p.home.pending && !p.home.paused && !p.home.renewal && !p.home.boost && HOME_FRAMES.find(([, , h]) => h.stage === p.home.stage && h.open === p.home.open)?.[0]) || "" : p.review?.state);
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
