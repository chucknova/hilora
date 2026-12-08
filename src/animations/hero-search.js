/**
 * HERO SEARCH DEMO
 *
 * Each run:
 *   1. The frosted pill (soft aurora glow underneath) types the query with a
 *      glowing caret.
 *   2. The pill stretches and a "Search" button slides in; it gets pressed
 *      (squeeze, ripple, click sound).
 *   3. "Searching": a glowing progress line runs along the pill while a status
 *      chip steps through the query's STATUS lines, ending on "N matches".
 *   4. The pill dissolves and the results deal out of it into a vertical reel.
 *   5. The reel steps up one profile every ~2.4s. The profile landing in the
 *      middle becomes the focus card (white, gradient ring, badges,
 *      "% match"), with a scan line sweeping across it and a lock-on sound.
 *   6. After a few steps the results fold back into the pill, the text erases
 *      and the next query runs. Loops forever.
 *
 * Events: dispatches `hero:search` (detail.phase = "press" | "found") on the
 * stage so the background dot grid can ripple (see hero-backdrop.js).
 *
 * Interactive:
 *   - Popular chips ([data-demo-query]) run that query straight away.
 *   - Typing in the hero search bar and pressing SEARCH runs the demo with the
 *     visitor's own words (results come from the closest matching set).
 *   - Clicking a card in the reel brings it into focus.
 *   - Hovering the demo pauses it; it also pauses off-screen.
 *
 * Swap QUERIES for real data. Each result: name, role, img, match, boosted?.
 * The focus morph is one CSS variable, --f (0 = list card, 1 = focus card).
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sound } from "../sound.js";
import { sheen } from "./utils.js";

export const QUERIES = [
  {
    text: "ICAN qualified accountant with over 5 years experience",
    keywords: ["account", "ican", "audit", "tax", "finance", "acca"],
    status: ["Searching 2,431 verified profiles", "Checking ICAN records", "14 matches"],
    results: [
      { name: "Adaeze Okafor", role: "Chartered Accountant", img: "/assets/hero-v2/avatar-adaeze.jpg", match: 98, boosted: true },
      { name: "Aisha Bello", role: "Financial Accountant · ICAN", img: "/assets/profiles/avatar-finance.jpg", match: 96 },
      { name: "Chinedu Eze", role: "Audit Manager · ICAN", img: "/assets/cta/avatar-chinedu.jpg", match: 94 },
      { name: "Tolu Adeyemi", role: "Tax Accountant · ICAN", img: "/assets/cta/avatar-tolu.jpg", match: 93, boosted: true },
      { name: "Babatunde Ogun", role: "Finance Director · ICAN", img: "/assets/different/avatar-stealth.jpg", match: 91 },
    ],
  },
  {
    text: "Senior software engineer, Node.js and AWS, Lagos",
    keywords: ["software", "developer", "frontend", "backend", "node", "react", "aws", "data", "product"],
    status: ["Searching 1,876 verified profiles", "Checking work history", "9 matches"],
    results: [
      { name: "Abubakar Saheed", role: "Senior Software Engineer", img: "/assets/hero-v2/avatar-abubakar.jpg", match: 97, boosted: true },
      { name: "Emeka Nwosu", role: "Backend Engineer · AWS", img: "/assets/cta/avatar-emeka.jpg", match: 95 },
      { name: "Zainab Lawal", role: "Data Engineer", img: "/assets/hero-v2/avatar-zainab.jpg", match: 92 },
      { name: "Kemi Adebayo", role: "Full-stack Engineer", img: "/assets/hero-v2/avatar-kemi.jpg", match: 90, boosted: true },
      { name: "Funke Afolabi", role: "Frontend Engineer", img: "/assets/hero-v2/avatar-funke.jpg", match: 88 },
    ],
  },
  {
    text: "COREN registered civil engineer in Lekki",
    keywords: ["civil", "coren", "structural", "site", "engineer", "construction", "builder"],
    status: ["Searching 1,204 verified profiles", "Checking COREN registration", "11 matches"],
    results: [
      { name: "Tunde Bakare", role: "Civil Engineer · COREN", img: "/assets/hero-v2/avatar-tunde.jpg", match: 97, boosted: true },
      { name: "Ngozi Okeke", role: "Structural Engineer · COREN", img: "/assets/profiles/avatar-energy.jpg", match: 95 },
      { name: "Ibrahim Musa", role: "Site Engineer · COREN", img: "/assets/hero-v2/avatar-ibrahim.jpg", match: 93 },
      { name: "Ifeoma Nnaji", role: "Project Engineer · COREN", img: "/assets/hero-v2/avatar-ifeoma.jpg", match: 91, boosted: true },
      { name: "Daniel Etim", role: "Graduate Civil Engineer", img: "/assets/hero-v2/avatar-daniel.jpg", match: 89 },
    ],
  },
];

const CONFIG = {
  typeSpeed: [0.014, 0.032], // seconds per character (random in range): quick, still reads as typing
  eraseSpeed: 0.011,
  stepEvery: 2.4, // seconds each profile stays in focus
  stepDuration: 0.8,
  stepsPerQuery: 4, // focus changes before the next query
  pillWidth: 493, // design width; grows when the Search button appears
  pillWidthOpen: 600,
  // reel geometry (design px): centre-to-centre distances from the focus card
  firstGap: 128,
  gap: 112,
  // where the pill sits relative to the results origin (for deal-out / fold-in)
  pillOffset: { x: 170 - 315 + 70, y: 587 + 29 - 292 },
};

const BADGE = '<svg aria-hidden="true"><use href="#i-verified" /></svg>';
const BOLT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h5M1 9.5h4M9.5 2 6.5 8.5h4l-2.5 5.5 6-7.5h-4l2-4.5z" /></svg>';
const SPARK = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 0l1.4 4.6L12 6l-4.6 1.4L6 12 4.6 7.4 0 6l4.6-1.4z" /></svg>';

function cardHTML(r) {
  return `
    <span class="result__scan"><i></i></span>
    <img class="result__avatar" src="${r.img}" alt="" />
    <div class="result__copy">
      <p class="result__name">${r.name}</p>
      <p class="result__role">${r.role}</p>
      <div class="result__badges">
        <span class="rbadge rbadge--verified">${BADGE}Verified</span>
        ${r.boosted ? `<span class="rbadge rbadge--boosted">${BOLT}Boosted</span>` : ""}
      </div>
    </div>
    <span class="result__match">${SPARK}${r.match}% match</span>
    <span class="result__tag">${BADGE}Verified</span>`;
}

/** Pick the result set whose keywords best match free text (default: the first). */
function bestMatch(text) {
  const t = text.toLowerCase();
  let best = 0;
  let bestScore = 0;
  QUERIES.forEach((q, i) => {
    const score = q.keywords.reduce((n, k) => n + (t.includes(k) ? 1 : 0), 0);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

export function initHeroSearch(stage, { animate = true } = {}) {
  if (!stage) return { start() {} };

  const pill = stage.querySelector(".ai-search");
  const field = pill.querySelector(".ai-search__field");
  const text = pill.querySelector(".ai-search__text");
  const caret = pill.querySelector(".ai-search__caret");
  const go = pill.querySelector(".ai-search__go");
  const progress = pill.querySelector(".ai-search__progress i");
  const glow = stage.querySelector(".ai-glow");
  const status = stage.querySelector(".ai-status");
  const statusText = status.querySelector(".ai-status__text");
  const list = stage.querySelector(".results");

  // preload every avatar so cards never pop in half-loaded
  QUERIES.flatMap((q) => q.results).forEach((r) => {
    const img = new Image();
    img.src = r.img;
    img.decode?.().catch(() => {});
  });

  let cards = [];
  let offset = 0;
  let current = 0; // index into QUERIES of the running query
  let run = null; // the running query's timeline
  let hovered = false;
  let onScreen = true;
  let started = false;
  let stepping = false;

  /* ---------- reel ---------- */

  function render(results) {
    list.innerHTML = "";
    // twice the results so the reel can wrap without showing anyone twice
    cards = [...results, ...results].map((r) => {
      const el = document.createElement("div");
      el.className = "result";
      el.innerHTML = cardHTML(r);
      list.appendChild(el);
      return el;
    });
    offset = 0;
    cards.forEach((card, i) => {
      card.addEventListener("click", () => {
        const s = slotOf(i);
        if (s !== 0 && Math.abs(s) <= 2) stepBy(s);
      });
    });
  }

  function slotOf(i) {
    const n = cards.length;
    let s = (((i - offset) % n) + n) % n;
    if (s > n / 2) s -= n;
    return s;
  }
  function stateFor(slot) {
    const d = Math.abs(slot);
    const y = d === 0 ? 0 : Math.sign(slot) * (CONFIG.firstGap + (d - 1) * CONFIG.gap);
    return {
      x: 0,
      y,
      scale: 1,
      "--f": d === 0 ? 1 : 0,
      opacity: d <= 1 ? 1 : d === 2 ? 0.45 : 0,
      filter: d >= 2 ? "blur(3px)" : "blur(0px)",
      // the focused card sits in front of the woman, the rest of the list behind her
      zIndex: d === 0 ? 10 : Math.max(1, 5 - d),
    };
  }
  function place() {
    cards.forEach((c, i) => {
      gsap.set(c, stateFor(slotOf(i)));
      c.classList.toggle("is-focus", slotOf(i) === 0);
    });
  }
  const focusCard = () => cards.find((_, i) => slotOf(i) === 0);

  function landFocus() {
    const card = focusCard();
    if (!card) return;
    sound.lock();
    gsap.to(card, { scale: 1.025, duration: 0.14, yoyo: true, repeat: 1, ease: "power1.out" });
    gsap.fromTo(card.querySelector(".result__scan i"), { xPercent: -120 }, { xPercent: 300, duration: 0.8, ease: "power2.inOut" });
  }

  function stepBy(delta = 1) {
    if (stepping || !cards.length) return;
    stepping = true;
    offset += delta;
    const duration = CONFIG.stepDuration * (Math.abs(delta) > 1 ? 1.3 : 1);
    const tl = gsap.timeline({
      defaults: { duration, ease: "power3.inOut" },
      onComplete: () => (stepping = false),
    });
    cards.forEach((c, i) => {
      const { zIndex, ...to } = stateFor(slotOf(i));
      c.classList.toggle("is-focus", slotOf(i) === 0);
      tl.to(c, to, 0);
      // swap layers halfway, while the cards are moving fastest, so the one
      // leaving focus slips behind her and the new one comes forward
      tl.set(c, { zIndex }, duration * 0.5);
    });
    tl.call(landFocus, null, duration * 0.62);
    return tl;
  }

  function dealOut() {
    const { x, y } = CONFIG.pillOffset;
    const order = cards
      .map((c, i) => [c, slotOf(i)])
      .filter(([, s]) => Math.abs(s) <= 2)
      .sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]));
    cards.forEach((c, i) => {
      gsap.set(c, { ...stateFor(slotOf(i)), opacity: 0 });
      c.classList.toggle("is-focus", slotOf(i) === 0);
    });
    order.forEach(([c, s], k) => {
      const target = stateFor(s);
      gsap.fromTo(
        c,
        { x, y, scale: 0.6, opacity: 0, filter: "blur(10px)", "--f": 0 },
        { ...target, duration: 0.9, delay: 0.08 * k, ease: "expo.out" }
      );
    });
    gsap.delayedCall(0.5, landFocus);
  }

  function foldIn() {
    const { x, y } = CONFIG.pillOffset;
    return gsap.to(
      cards.filter((_, i) => Math.abs(slotOf(i)) <= 2),
      { x, y, scale: 0.6, opacity: 0, filter: "blur(10px)", duration: 0.55, stagger: 0.04, ease: "power3.in" }
    );
  }

  /* ---------- typing ---------- */

  function setText(value) {
    text.textContent = value;
    // keep the caret in view for long queries, fading the left edge
    field.scrollLeft = field.scrollWidth;
    field.classList.toggle("is-scrolled", field.scrollLeft > 0);
  }

  function typeInto(query) {
    const tl = gsap.timeline();
    let t = 0;
    for (let k = 1; k <= query.length; k++) {
      t += gsap.utils.random(CONFIG.typeSpeed[0], CONFIG.typeSpeed[1]);
      tl.call(() => {
        setText(query.slice(0, k));
        sound.key();
      }, null, t);
    }
    return tl;
  }

  function eraseFrom(query) {
    const tl = gsap.timeline();
    let t = 0;
    for (let k = query.length - 1; k >= 0; k--) {
      t += CONFIG.eraseSpeed;
      tl.call(() => setText(query.slice(0, k)), null, t);
    }
    return tl;
  }

  function ripple(el) {
    const r = document.createElement("span");
    Object.assign(r.style, {
      position: "absolute",
      inset: "0",
      borderRadius: "inherit",
      boxShadow: "0 0 0 0 rgba(214,190,255,0.75)",
      pointerEvents: "none",
    });
    el.style.position = "relative";
    el.appendChild(r);
    gsap.to(r, { boxShadow: "0 0 0 16px rgba(214,190,255,0)", duration: 0.65, ease: "power2.out", onComplete: () => r.remove() });
  }

  /* ---------- one full search ---------- */

  function buildRun(index, customText) {
    const q = QUERIES[index];
    const query = customText || q.text;
    const [s1, s2, s3] = q.status;
    const tl = gsap.timeline({ paused: true, onComplete: () => startRun((index + 1) % QUERIES.length) });

    // 1. pill + glow in, type the query
    // (typing starts as soon as the pill is in; the glow keeps fading in underneath)
    tl.to(pill, { autoAlpha: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.25, ease: "power3.out" })
      .addLabel("typing")
      .to(glow, { autoAlpha: 0.9, duration: 0.8 }, 0)
      .set(caret, { opacity: 1 }, "typing")
      .call(() => caretBlink.play(), null, "typing")
      // lets the page know typing has begun (the loader unlocks scrolling on it)
      .call(() => stage.dispatchEvent(new CustomEvent("hero:typing", { bubbles: true })), null, "typing")
      .add(typeInto(query), "typing")

      // 2. pill stretches, Search button slides in and gets pressed
      .to(pill, { width: CONFIG.pillWidthOpen, duration: 0.35, ease: "power3.inOut" }, "-=0.15") // starts as the last letters land
      .call(() => {
        caretBlink.pause();
        gsap.set(caret, { opacity: 0 });
      }, null, "<")
      .fromTo(go, { autoAlpha: 0, x: 16, scale: 0.8 }, { autoAlpha: 1, x: 0, scale: 1, duration: 0.4, ease: "back.out(2)" }, "-=0.2")
      .to(go, { scale: 0.9, duration: 0.12, ease: "power2.in" }, "+=0.12")
      .call(() => {
        ripple(go);
        sound.press();
        stage.dispatchEvent(new CustomEvent("hero:search", { bubbles: true, detail: { phase: "press" } }));
      })
      .to(go, { scale: 1, duration: 0.35, ease: "back.out(3)" })

      // 3. searching: progress line + status steps
      .fromTo(progress, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power1.inOut" }, "<")
      .call(() => {
        status.classList.remove("is-done");
        statusText.textContent = s1 + "…";
      }, null, "<")
      .fromTo(status, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.35 }, "<")
      .to(status.querySelector(".ai-status__dot"), { scale: 1.6, duration: 0.2, yoyo: true, repeat: 3, ease: "sine.inOut" }, "<")
      .call(() => (statusText.textContent = s2 + "…"), null, "<0.35")
      .call(() => {
        statusText.textContent = s3;
        status.classList.add("is-done");
        sound.success();
        stage.dispatchEvent(new CustomEvent("hero:search", { bubbles: true, detail: { phase: "found" } }));
      }, null, "<0.35")
      .add(() => sheen(pill, { duration: 0.7 }), "<")

      // 4. results deal out of the pill
      .call(() => {
        render(q.results);
        dealOut();
      }, null, "+=0.25")
      .to([pill, status], { autoAlpha: 0, y: 10, scale: 0.97, filter: "blur(6px)", duration: 0.45, ease: "power2.in" }, "<")
      .to(glow, { autoAlpha: 0, duration: 0.5 }, "<")
      .set(progress, { scaleX: 0 });

    // 5. reel steps
    for (let k = 0; k < CONFIG.stepsPerQuery; k++) {
      tl.call(() => stepBy(1), null, `+=${k === 0 ? 1.3 + CONFIG.stepEvery - CONFIG.stepDuration : CONFIG.stepEvery}`);
    }

    // 6. fold back into the pill and erase
    tl.call(() => foldIn(), null, `+=${CONFIG.stepEvery}`)
      .set(go, { autoAlpha: 0 }, "+=0.5")
      .set(pill, { width: CONFIG.pillWidth })
      .to(pill, { autoAlpha: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.45, ease: "power3.out" })
      .to(glow, { autoAlpha: 0.9, duration: 0.6 }, "<")
      .set(caret, { opacity: 1 })
      .add(eraseFrom(query), "+=0.15");
    return tl;
  }

  function startRun(index, customText) {
    run?.kill();
    current = index;
    run = buildRun(index, customText);
    sync();
  }

  /** Interrupt whatever is playing and run a query now (chips / search bar). */
  function runNow(index, customText) {
    if (!started) started = true;
    run?.kill();
    gsap.killTweensOf([pill, go, status, glow, progress, ...cards]);
    caretBlink.pause();
    stepping = false;
    const leaving = cards.length ? foldIn() : null;
    gsap.timeline()
      .to(status, { autoAlpha: 0, duration: 0.2 })
      .set(go, { autoAlpha: 0 })
      .set(pill, { width: CONFIG.pillWidth })
      .to(pill, { autoAlpha: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.3 }, leaving ? 0.35 : 0)
      .call(() => {
        setText("");
        startRun(index, customText);
      });
  }

  /* ---------- reduced motion: static results ---------- */
  if (!animate) {
    gsap.set([pill, status, glow], { autoAlpha: 0 });
    render(QUERIES[0].results);
    place();
    /* chips and the search bar still swap the results, just without the typing */
    const show = (i) => { render(QUERIES[i].results); place(); };
    document.querySelectorAll("[data-demo-query]").forEach((chip) =>
      chip.addEventListener("click", (e) => { e.preventDefault(); show(Number(chip.dataset.demoQuery)); }));
    const bar = document.querySelector(".hero .search");
    bar?.addEventListener("submit", (e) => {
      e.preventDefault();
      const typed = bar.querySelector('input[name="q"]').value.trim();
      if (typed) show(bestMatch(typed));
    });
    return { start() {} };
  }

  /* ---------- setup ---------- */
  const caretBlink = gsap.to(caret, { autoAlpha: 0, duration: 0.5, ease: "steps(1)", repeat: -1, yoyo: true, paused: true });
  gsap.set(pill, { autoAlpha: 0, y: 14, filter: "blur(8px)", width: CONFIG.pillWidth });
  gsap.set([status, glow], { autoAlpha: 0 });
  setText("");

  function sync() {
    if (!run || !started) return;
    hovered || !onScreen ? run.pause() : run.play();
  }
  stage.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    hovered = true;
    sync();
  });
  stage.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    hovered = false;
    sync();
  });
  ScrollTrigger.create({
    trigger: stage,
    start: "top bottom",
    end: "bottom top",
    onToggle: (self) => {
      onScreen = self.isActive;
      sync();
    },
  });

  // Popular chips run their query
  document.querySelectorAll("[data-demo-query]").forEach((chip) => {
    chip.addEventListener("click", (e) => {
      e.preventDefault();
      runNow(Number(chip.dataset.demoQuery));
    });
  });
  // The hero search bar runs the visitor's own words
  const form = document.querySelector(".hero .search");
  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const typed = form.querySelector('input[name="q"]').value.trim();
    if (!typed) return;
    runNow(bestMatch(typed), typed);
  });

  return {
    start() {
      if (started && run) return;
      started = true;
      startRun(current);
    },
  };
}
