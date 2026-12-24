/**
 * CONTRACTOR PROFILE (J12-02, Figma 4654:4916)
 *
 * Shows anyone from contractors.js by `?id=` (Chinedu when there's none, as
 * designed). The markup follows the frame; this fills it in: name, role and
 * area, rating, badges, the services to quote for, reply time, availability,
 * cover, about, quick facts, skills, rating bars, reviews and credentials.
 *
 *   - The business name and phone stay hidden until the contractor accepts.
 *   - Photos of past work open in a viewer (J12-02b): arrows, arrow keys or a
 *     swipe move between them. The section and tab are hidden without photos.
 *   - Nannies (J12-02a) show types of care, Checks instead of Credentials, and
 *     no photos.
 *   - The section bar (About, Photos, Reviews, Credentials) sticks under the header
 *     and follows the scroll.
 *   - "Request a quote" needs a service picked (nothing is picked for you),
 *     then opens results for the trade with this contractor in the tray.
 *   - Save (top) and "Save for later" (card) are the same saved state.
 *   - Share copies the profile link (or uses the phone's share sheet).
 *   - "Read all reviews" adds ten at a time until every review shows.
 *   - "Sign in to ask … to share them" is parked (no sign-in yet).
 *   - "Report this contractor" opens the profile version of the report form.
 *
 * Filled in, not in the frame: skills, Share, Save at the top, the report
 * link, the no-service error. Data stays the prototype's one set (rating,
 * review and job counts, the ₦8,000 call-out) rather than the frame's.
 *
 * Motion: rating bars grow in once on screen; extra reviews rise in.
 */
import { gsap } from "gsap";
import { byId, profile, TRADES, BADGES, CONTRACTORS, km, areaPoint } from "./contractors.js";
import { initReport } from "./report.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const naira = (n) => `₦${n.toLocaleString("en-NG")}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const AVAIL = { today: "Today", week: "This week", later: "From next week" };
/* "Licensed Electrical Installer" → "Licensed electrical installer" (keeps AC, PV…) */
const sentence = (s) => s.split(" ").map((w, i) => (i === 0 || /^[A-Z]{2,}/.test(w) ? w : w.toLowerCase())).join(" ");
const initialsOf = (name) => name.replace(/\./g, "").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export function initProfile() {
  const params = new URLSearchParams(location.search);
  const c = byId(params.get("id")) || byId("chinedu");
  const p = profile(c);
  const t = TRADES[c.trade];
  const many = cap(t.plural);
  /* back to the area the visitor searched (results passes it on), else the contractor's own */
  const place = params.get("area") || c.area;
  const area = encodeURIComponent(place);
  const here = areaPoint(place);
  const covering = CONTRACTORS.filter((x) => x.trade === c.trade && km(here, x.at) <= x.radius).length;
  const results = `/contractors/results.html?trade=${c.trade}&area=${area}`;

  document.title = `${c.name}, ${c.role} · Hilora`;
  $('meta[name="description"]')?.setAttribute("content", `${c.role} in ${c.area}, Lagos. ${c.rating} stars from ${c.reviews} verified bookings.`);

  /* ---------- band and back link ---------- */
  const crumb = $$(".m-band__crumb a, .m-band__crumb [aria-current]");
  crumb[1].textContent = many;
  crumb[1].href = results;
  crumb[2].textContent = c.name;
  $(".m-band__title").textContent = `${many} ${t.near ? "near" : "in"} ${place}, Lagos`;
  $(".m-band__sub").textContent = t.bandShort(covering);
  $("[data-back]").href = results;
  $("[data-back] span").textContent = `All ${t.plural}`;
  $("[data-first]").textContent = c.call;

  /* ---------- identity ---------- */
  const photo = $("[data-photo]");
  /* contractors without a photo get their initials (contractors.js draws them) */
  photo.src = c.photo;
  if (c.id !== "chinedu") photo.style.objectPosition = "50% 20%";
  $("[data-name]").textContent = c.name;
  $("[data-role]").textContent = `${sentence(c.role)} · ${c.area}, Lagos`;
  $("[data-stars]").style.setProperty("--rating", c.rating);
  $("[data-score]").textContent = `${c.rating.toFixed(1)} out of 5`;
  $("[data-count]").textContent = `· ${c.reviews} reviews`;
  $("[data-badges]").innerHTML = `<li class="badge badge--verified"><img src="/assets/market/i-verified.svg" alt="" />Verified</li>` +
    c.badges.map((k) => `<li class="badge badge--${BADGES[k].cls}"><img src="/assets/market/${BADGES[k].icon}" alt="" />${BADGES[k].text}</li>`).join("");

  /* ---------- quote card ---------- */
  $("[data-quote-sub]").textContent = t.pickLine(c.call);
  $("[data-privacy]").textContent = t.privacy(c.call);
  $("[data-services]").innerHTML = p.fees
    .map((f, i) => `<label class="cp-opt"><input type="radio" name="service" value="${i}" /><span class="cp-opt__dot" aria-hidden="true"></span><span class="cp-opt__text"><span class="cp-opt__name">${esc(f.title.replace(/ & /g, " and "))}</span><span class="cp-opt__from">From ${naira(f.price)}${f.per || ""}</span></span></label>`)
    .join("");
  $("[data-replies]").textContent = `Within ${c.replyHours === 1 ? "1 hour" : `${c.replyHours} hours`}`;
  $("[data-available]").textContent = c.from || AVAIL[c.available];
  $("[data-covers]").textContent = c.areas || cap(c.covers.replace(/^covers /, "").replace(/ & /g, " and "));

  const form = $("[data-quote]");
  const err = $("#cp-svc-err");
  form.addEventListener("change", () => (err.hidden = true));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const picked = form.querySelector('input[name="service"]:checked');
    if (!picked) {
      err.hidden = false;
      form.querySelector('input[name="service"]').focus();
      if (!reduce) gsap.fromTo(".cp-svc__list", { x: -6 }, { x: 0, duration: 0.4, ease: "elastic.out(1, 0.4)" });
      return;
    }
    location.href = `${results}&add=${c.id}`;
  });

  /* ---------- save (top and card are one state) ---------- */
  const saves = $$(".cp-save");
  const isSaved = () => {
    try { return JSON.parse(sessionStorage.getItem("hilora:saved") || "[]").includes(c.id); } catch { return false; }
  };
  const paint = (on) => saves.forEach((b) => {
    b.setAttribute("aria-pressed", String(on));
    b.querySelector("span").textContent = on ? "Saved" : b.hasAttribute("data-save-top") ? "Save" : "Save for later";
  });
  paint(isSaved());
  saves.forEach((b) => b.addEventListener("click", () => {
    const on = !isSaved();
    try {
      const set = new Set(JSON.parse(sessionStorage.getItem("hilora:saved") || "[]"));
      on ? set.add(c.id) : set.delete(c.id);
      sessionStorage.setItem("hilora:saved", JSON.stringify([...set]));
    } catch {}
    paint(on);
    toast(on ? `${c.call} is saved for later.` : `${c.call} is no longer saved.`);
    if (!reduce) gsap.fromTo(b.querySelector("svg"), { scale: 0.8 }, { scale: 1, duration: 0.4, ease: "back.out(3)" });
  }));

  /* ---------- share ---------- */
  $("[data-share]").addEventListener("click", async () => {
    const url = `${location.origin}/contractors/profile.html?id=${c.id}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: `${c.name} on Hilora`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast("Link copied.");
    } catch {
      toast("Couldn’t copy the link. Copy it from the address bar.");
    }
  });

  /* ---------- about ---------- */
  $("[data-about]").textContent = p.about;
  $("[data-years]").textContent = `${c.years} years`;
  $("[data-langs]").textContent = c.languages;
  $("[data-jobs]").textContent = c.jobs;
  $("[data-in-trade]").textContent = t.inTrade;
  $("[data-unit]").textContent = t.unitOnHilora;
  $("[data-skills]").innerHTML = p.skills.map((s) => `<li>${esc(s)}</li>`).join("");

  initPhotos(c.work_photos);

  /* ---------- ratings and reviews ---------- */
  $("[data-sum-num]").textContent = c.rating.toFixed(1);
  $("[data-sum-stars]").style.setProperty("--rating", c.rating);
  $("[data-sum-count]").textContent = `${c.reviews} reviews`;
  $("[data-sum-num]").setAttribute("aria-label", `${c.rating.toFixed(1)} out of 5`);
  $("[data-bars]").innerHTML = p.bars
    .map((n, i) => `<li><span class="cp-bars__star">${5 - i}<span class="sr-only"> stars</span></span><span class="cp-bars__track" aria-hidden="true"><i style="--w: ${(n / c.reviews).toFixed(3)}"></i></span><span class="cp-bars__n">${n}<span class="sr-only"> ${n === 1 ? "review" : "reviews"}</span></span></li>`)
    .join("");

  const rv = (r) => `<li class="cp-rv">
      <span class="cp-rv__avatar" aria-hidden="true">${initialsOf(r.who)}</span>
      <div class="cp-rv__body">
        <div class="cp-rv__top"><p class="cp-rv__who">${esc(r.who)}</p><span class="badge badge--verified">Verified booking</span></div>
        <span class="stars stars--sm" style="--rating: ${r.stars}" role="img" aria-label="${r.stars} out of 5"></span>
        <p class="cp-rv__text">${esc(r.text)}</p>
        ${r.reply ? `<div class="cp-rv__reply"><p class="cp-rv__reply-who">${esc(r.reply.who)}</p><p>${esc(r.reply.text)}</p></div>` : ""}
        <p class="cp-rv__date"><span class="sr-only">Reviewed </span>${r.date}</p>
      </div>
    </li>`;
  const list = $("[data-reviews]");
  list.innerHTML = p.reviews.slice(0, 2).map(rv).join("");
  const more = $("[data-more]");
  more.textContent = `Read all ${c.reviews} reviews`;
  if (p.reviews.length <= 2) more.hidden = true;
  more.addEventListener("click", () => {
    const from = list.children.length;
    list.insertAdjacentHTML("beforeend", p.reviews.slice(from, from + 10).map(rv).join(""));
    const added = [...list.children].slice(from);
    if (!reduce) gsap.from(added, { y: 12, opacity: 0, duration: 0.4, stagger: 0.04, ease: "power2.out", clearProps: "all" });
    const rest = p.reviews.length - list.children.length;
    if (rest) more.textContent = `Show ${Math.min(10, rest)} more (${list.children.length} of ${p.reviews.length} shown)`;
    else more.remove();
    const who = added[0]?.querySelector(".cp-rv__who");
    who?.setAttribute("tabindex", "-1");
    who?.focus({ preventScroll: true });
  });

  /* ---------- credentials ---------- */
  $("[data-creds]").innerHTML = p.certs
    .map((x) => `<li class="cp-cred"><img src="/assets/market/i-shield-check.svg" width="24" height="24" alt="" /><div><p class="cp-cred__name">${esc(x)}</p><p class="cp-cred__check">Checked by Hilora</p></div></li>`)
    .join("");
  $("[data-creds-sub]").textContent = t.credsSub;
  $("#creds-title").textContent = $("[data-creds-tab]").textContent = t.credsTitle;
  $(".cp-ask").hidden = c.trade === "nanny"; // not in J12-02a
  $("[data-ask]").textContent = `Sign in to ask ${c.call} to share them`;
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());

  /* ---------- report (J1 → J3 toast) ---------- */
  const report = initReport({ context: "profile", data: { short: c.call } });
  $(".prof-report")?.addEventListener("click", () => report.openContractor());

  initTabs();

  /* rating bars grow in once they're on screen */
  const bars = $$(".cp-bars__track i");
  if (reduce || !bars.length) return;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    gsap.from(bars, { scaleX: 0, duration: 0.9, stagger: 0.06, ease: "power3.out" });
  }, { threshold: 0.4 });
  io.observe($("[data-bars]"));
}

/* photos of past work: one large, two small, the last one opens the rest */
function initPhotos(photos) {
  if (!photos.length) {
    $("#photos").remove();
    $("[data-photos-tab]").remove();
    return;
  }
  const n = photos.length;
  $("[data-photos]").innerHTML = photos.slice(0, 3)
    .map((p, i) => {
      const last = i === 2 && n > 3;
      return `<button type="button" class="cp-photo" data-i="${i}" aria-label="${last ? `See all ${n} photos` : `Open photo ${i + 1} of ${n}: ${esc(p.alt)}`}"><img src="${p.src}" alt="" loading="lazy" />${last ? `<span class="cp-photo__more" aria-hidden="true">See all ${n} photos</span>` : ""}</button>`;
    })
    .join("");

  const dialog = $(".pv");
  const img = $(".pv__img");
  const stage = $(".pv__stage");
  let at = 0;
  function show(i, dir = 0) {
    at = (i + n) % n;
    img.src = photos[at].src;
    img.alt = photos[at].alt;
    $(".pv__count").textContent = `${at + 1} of ${n}`;
    [at + 1, at - 1].forEach((k) => (new Image().src = photos[(k + n) % n].src)); // the next one is ready before it's asked for
    if (dir && !reduce) gsap.fromTo(img, { x: dir * 24, opacity: 0.2 }, { x: 0, opacity: 1, duration: 0.3, ease: "power2.out", clearProps: "all" });
  }
  $("[data-photos]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    show(+b.dataset.i);
    dialog.showModal();
  });
  $$(".pv__nav").forEach((b) => (b.hidden = n < 2));
  $(".pv__nav--prev").addEventListener("click", () => show(at - 1, -1));
  $(".pv__nav--next").addEventListener("click", () => show(at + 1, 1));
  $(".pv__close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => e.target === dialog && dialog.close());
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(at + 1, 1);
    if (e.key === "ArrowLeft") show(at - 1, -1);
  });
  let startX = null;
  stage.addEventListener("pointerdown", (e) => (startX = e.clientX));
  stage.addEventListener("pointerup", (e) => {
    const moved = startX === null ? 0 : e.clientX - startX;
    startX = null;
    if (Math.abs(moved) > 40) show(at + (moved < 0 ? 1 : -1), moved < 0 ? 1 : -1);
  });
}

/* the section bar: sticks under the site header and marks the section in view */
function initTabs() {
  const header = $(".site-header");
  const setTop = () => document.documentElement.style.setProperty("--cp-top", `${header ? header.getBoundingClientRect().height : 0}px`);
  setTop();
  addEventListener("resize", setTop);

  const links = $$(".cp-tabs a");
  const sections = links.map((a) => document.getElementById(a.hash.slice(1)));
  const mark = (id) => links.forEach((a) => (a.hash === `#${id}` ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  links.forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const sec = document.getElementById(a.hash.slice(1));
    sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    mark(sec.id);
    history.replaceState(null, "", a.hash);
    sec.querySelector("h2").setAttribute("tabindex", "-1");
    sec.querySelector("h2").focus({ preventScroll: true });
  }));
  const onScroll = () => {
    const line = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cp-top")) || 0) + 120;
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    mark(current.id);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

let toastTimer;
function toast(text) {
  const el = $("[data-cp-toast]");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3200);
}
