/**
 * FIND CONTRACTORS / RESULTS (J12-01)
 *
 * Everyone comes from contractors.js. The page reads its filters from the
 * dropdowns (main.js fires "menu:change") and re-renders:
 *
 *   I need      the trade (work-type options change with it)
 *   Call-out    fee range
 *   Area        distance from that area's centre; a contractor shows only if
 *               the area is inside their travel radius
 *   Available   today / this week / urgent (within 3 hours)
 *   Work type   any of the ticked types
 *   Badges      all ticked (Top rated = 4.8 and up). For nannies this chip is
 *               "Children's ages": any of the ticked ages
 *   Verification all ticked
 *   Rating      minimum stars
 *   Sort        best match (platform rank, nudged by distance), highest
 *               rated, lowest call-out fee, nearest
 *
 * The labels, price ranges and checks come from the category (TRADES), so
 * nannies show pay per day and types of care (J12-01a).
 *
 * 6 per page. First load without a query keeps the design's preset filters;
 * arriving from the directory (?service=&area=&when=) or a profile
 * (?trade=&add=) starts with them cleared. Trade, area and page are kept in
 * the URL so a reload or a shared link shows the same list.
 *
 * Quote tray: "Request a quote" adds a contractor (max 3); the tray lists them
 * with a progress bar, × removes one, and the send button opens the request
 * dialog (quote-request.js). It survives reloads in this tab (sessionStorage)
 * and `?add=<id>` adds someone on arrival.
 *
 * Motion: when the list changes the cards rise in, 40ms apart; tray rows slide
 * open and fold away; the progress bar fills. Reduced motion: instant.
 */
import { gsap } from "gsap";
import { CONTRACTORS, TRADES, BADGES, byId, km, areaPoint, plural } from "./contractors.js";
import { AREAS } from "./locate.js";
import { initQuoteRequest } from "./quote-request.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const PER_PAGE = 6;
const naira = (n) => `₦${n.toLocaleString("en-NG")}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const AVAIL = { today: "Available today", week: "Available this week", later: "Booked up until next week" };

// what a directory search like "solar installer" or "AC" means (null: no trade
// we list). Words are matched from their start, so "Facilities" isn't "AC".
function tradeFromText(text = "") {
  const t = text.toLowerCase().trim();
  if (TRADES[t]) return t;
  const hits = [[/\bnann|\bbaby|\bchild/, "nanny"], [/\bqhse|\bhse|\bsafety/, "qhse"], [/\bsurvey/, "surveyor"], [/\bdoctor|\bphysician|\bpaediat/, "doctor"], [/\bplumb/, "plumber"], [/\bpaint/, "painter"], [/\bcarpent|\bwood|\bjoiner/, "carpenter"], [/\bgen(erator|set)?\b/, "generator"],
    [/\btil(e|er|es|ing)\b/, "tiler"], [/\bair[\s-]?con|\ba\.?c\b/, "ac"], [/\bmechanic|\bcar\b|\bauto/, "mechanic"], [/\bsolar|\binvert|\belectric|\bwiring|\brewir/, "electrician"]];
  return hits.find(([re]) => re.test(t))?.[1] || null;
}

/* page buttons: the first, the last and those around the current one (0 = a gap) */
function pageNumbers(page, pages) {
  if (pages <= 6) return Array.from({ length: pages }, (_, i) => i + 1);
  const near = [1, page - 1, page, page + 1, pages].filter((n, i, all) => n >= 1 && n <= pages && all.indexOf(n) === i);
  return near.flatMap((n, i) => (i && n - near[i - 1] > 1 ? [0, n] : [n]));
}

export function initResults() {
  const filters = document.querySelector(".m-filters");
  const listEl = document.querySelector(".pro-list");
  const empty = document.querySelector(".m-empty");
  const pager = document.querySelector(".m-pager");
  const count = document.querySelector(".m-results__count");
  const wrap = (name) => filters.querySelector(`[data-filter="${name}"]`);
  const opts = (name) => [...wrap(name).querySelectorAll('[role="option"]')];
  const single = (name) => opts(name).find((o) => o.getAttribute("aria-selected") === "true")?.textContent || "";
  const multi = (name) => opts(name).filter((o) => o.getAttribute("aria-selected") === "true").map((o) => o.textContent);
  let page = 1;
  let saved;
  try { saved = new Set(JSON.parse(sessionStorage.getItem("hilora:saved") || "[]")); } catch { saved = new Set(); }

  /* ---------- reading and setting the dropdowns ---------- */
  function setSingle(name, text) {
    const w = wrap(name);
    opts(name).forEach((o) => o.setAttribute("aria-selected", String(o.textContent === text)));
    const value = w.querySelector(".m-field__value, .m-chip__value");
    if (value) value.textContent = text;
    const field = w.closest(".m-field");
    if (field?.querySelector(".m-field__clear")) field.classList.toggle("is-set", text !== value.dataset.default);
  }
  function syncChip(name) {
    const btn = wrap(name).querySelector(".m-chip");
    const n = multi(name).length;
    let badge = btn.querySelector(".m-chip__count");
    if (n && !badge) {
      badge = document.createElement("span");
      badge.className = "m-chip__count";
      btn.insertBefore(badge, btn.querySelector("img"));
    }
    if (badge) n ? (badge.textContent = n) : badge.remove();
    btn.classList.toggle("is-on", n > 0);
  }
  function setMulti(name, values) {
    opts(name).forEach((o) => o.setAttribute("aria-selected", String(values.includes(o.textContent))));
    syncChip(name);
  }
  const li = (list, ticked = []) => list.map((w) => `<li role="option" tabindex="-1" aria-selected="${ticked.includes(w)}">${w.replace(/&/g, "&amp;")}</li>`).join("");
  // price ranges, checks, sort and chip names belong to the category too
  function setTradeWords(trade) {
    const t = TRADES[trade];
    if (filters.dataset.trade === trade) return;
    filters.dataset.trade = trade;
    wrap("fee").querySelector("[data-fee-label]").textContent = t.fee;
    wrap("fee").querySelector(".m-field__clear").setAttribute("aria-label", `Clear ${t.fee.toLowerCase()}`);
    const fee = single("fee");
    wrap("fee").querySelector(".m-menu").innerHTML = li(["Any price", ...Object.keys(t.ranges)]);
    setSingle("fee", t.ranges[fee] ? fee : "Any price");
    const checks = multi("verify");
    wrap("verify").querySelector(".m-menu").innerHTML = li(Object.values(t.verify));
    setMulti("verify", checks);
    wrap("work").querySelector("[data-label]").textContent = t.workLabel;
    wrap("badges").querySelector("[data-label]").textContent = t.ages ? "Children’s ages" : "Badges";
    const second = multi("badges");
    wrap("badges").querySelector(".m-menu").innerHTML = li(t.ages || ["Home Visits", "Urgent in 3 hrs", "24/7 Service", "In Demand", "Top rated"]);
    setMulti("badges", second);
    const cheapest = opts("sort")[2];
    const on = cheapest.getAttribute("aria-selected") === "true";
    cheapest.textContent = t.feeSort;
    if (on) setSingle("sort", t.feeSort);
  }
  // the work-type list belongs to the trade
  function setWorkOptions(trade, ticked) {
    const ul = wrap("work").querySelector(".m-menu");
    ul.innerHTML = li(TRADES[trade].work, ticked);
    syncChip("work");
  }
  const tradeKey = () => Object.keys(TRADES).find((k) => TRADES[k].label === single("trade")) || "electrician";
  function clearFilters() {
    setSingle("fee", "Any price");
    setSingle("when", "Any time");
    setSingle("rating", "Any rating");
    ["work", "badges", "verify"].forEach((n) => setMulti(n, []));
    wrap("rating").querySelector(".m-chip").classList.remove("is-on");
  }

  /* ---------- arriving: URL first, else the design's presets ---------- */
  const q = new URLSearchParams(location.search);
  const fromLink = ["trade", "service", "area", "when", "add"].some((k) => q.has(k));
  const asked = (q.get("trade") || q.get("service") || byId(q.get("add"))?.trade || "").trim();
  const found = asked ? tradeFromText(asked) : "electrician";
  const startTrade = found || "electrician";
  const notes = [];
  if (asked && !found) notes.push(`We don’t list “${asked}” yet. Hilora covers home services like electricians, plumbers and nannies, so here are electricians.`);
  setSingle("trade", TRADES[startTrade].label);
  setTradeWords(startTrade);
  setWorkOptions(startTrade, fromLink ? [] : ["Rewiring", "Repairs & fault finding"]);
  if (fromLink) clearFilters();
  if (/solar|invert/i.test(q.get("service") || "")) setWorkOptions("electrician", ["Solar & inverter"]);
  if (q.get("area")) {
    const name = q.get("area").replace(/,.*$/, "").trim().toLowerCase();
    const known = AREAS.find(([n]) => n.toLowerCase() === name);
    if (known) {
      const label = `${known[0]}, Lagos`;
      if (!opts("area").some((o) => o.textContent === label)) {
        wrap("area").querySelector(".m-menu").insertAdjacentHTML("beforeend", `<li role="option" tabindex="-1">${label}</li>`);
      }
      setSingle("area", label);
    } else notes.push(`We don’t cover “${q.get("area").trim()}” yet, so this shows ${single("area").replace(", Lagos", "")}. Pick another area from the list.`);
  }
  const notice = document.querySelector(".m-notice");
  if (notes.length) {
    notice.textContent = notes.join(" ");
    notice.hidden = false;
  }
  if (q.get("when") && opts("when").some((o) => o.textContent === q.get("when"))) setSingle("when", q.get("when"));
  page = Math.max(1, parseInt(q.get("page"), 10) || 1);

  /* ---------- filter + sort ---------- */
  function results() {
    const trade = tradeKey();
    const area = single("area");
    const here = areaPoint(area);
    const people = CONTRACTORS.filter((c) => c.trade === trade).map((c) => ({ ...c, dist: km(here, c.at) }));
    const covering = people.filter((c) => c.dist <= c.radius);

    const fee = TRADES[trade].ranges[single("fee")];
    const when = single("when");
    const work = multi("work");
    const badges = multi("badges");
    const verify = multi("verify");
    const minStars = { "4.5 ★ and up": 4.5, "4 ★ and up": 4 }[single("rating")] || 0;
    const badgeKey = Object.fromEntries(Object.entries(BADGES).map(([k, b]) => [b.text, k]));
    const verifyKey = Object.fromEntries(Object.entries(TRADES[trade].verify).map(([k, v]) => [v, k]));

    const list = covering.filter((c) =>
      (!fee || (c.fee >= fee[0] && c.fee <= fee[1])) &&
      (when === "Today" ? c.available === "today" : when === "This week" ? c.available !== "later" : when.startsWith("Urgent") ? c.urgent : true) &&
      (!work.length || c.work.some((w) => work.includes(w))) &&
      (TRADES[trade].ages ? !badges.length || badges.some((b) => c.ages.includes(b)) : badges.every((b) => (b === "Top rated" ? c.rating >= 4.8 : c.badges.includes(badgeKey[b])))) &&
      verify.every((v) => c.verify.includes(verifyKey[v])) &&
      c.rating >= minStars
    );
    const sort = single("sort");
    const by = {
      "Highest rated": (a, b) => b.rating - a.rating || b.reviews - a.reviews,
      [TRADES[trade].feeSort]: (a, b) => a.fee - b.fee || b.rating - a.rating,
      Nearest: (a, b) => a.dist - b.dist,
    }[sort] || ((a, b) => b.rank - b.dist * 0.5 - (a.rank - a.dist * 0.5));
    return { trade, area, covering, list: list.sort(by) };
  }

  /* ---------- one card ---------- */
  let areaName = "Yaba"; // the area searched, passed on to profiles
  const card = (c) => `<article class="pro" data-id="${c.id}">
    <img class="pro__photo" src="${c.photo}" width="120" height="120" alt="" style="object-position: 50% ${c.photo.includes("contractor-1") ? 15 : 20}%" loading="lazy" />
    <div class="pro__info">
      <div class="pro__who">
        <h2 class="pro__name"><a href="/contractors/profile.html?id=${c.id}&area=${encodeURIComponent(areaName)}">${c.name}</a></h2>
        <p class="pro__role">${c.role}</p>
      </div>
      <ul class="badges">
        <li class="badge badge--verified"><img src="/assets/market/i-verified.svg" alt="" />Verified</li>
        ${c.badges.map((k) => `<li class="badge badge--${BADGES[k].cls}"><img src="/assets/market/${BADGES[k].icon}" alt="" />${BADGES[k].text}</li>`).join("")}
      </ul>
      <div class="pro__lines">
        <p><img src="/assets/market/i-location.svg" width="20" height="20" alt="" />${c.area}, Lagos (${c.dist} km)</p>
        <p><img src="/assets/market/i-group1-results.svg" width="20" height="20" alt="" />${c.years} years (Experience)</p>
        <p class="pro__avail pro__avail--${c.available}"><span class="pro__dot" aria-hidden="true"></span>${c.from ? `Available ${c.from.toLowerCase().replace("mon", "Mon").replace("nov", "Nov")}` : AVAIL[c.available]}</p>
      </div>
      <p class="pro__services"><strong>${TRADES[c.trade].includes}</strong> ${c.services.replace("&", "&amp;")}</p>
    </div>
    <div class="pro__side">
      <div class="pro__price">
        <div><p class="pro__from">${TRADES[c.trade].from}</p><p class="pro__amount">${naira(c.fee)}</p></div>
        <button type="button" class="pro__save" data-id="${c.id}" aria-pressed="${saved.has(c.id)}" aria-label="Save ${c.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.75h12a.75.75 0 0 1 .75.75v16.2l-6.75-4.5-6.75 4.5V4.5A.75.75 0 0 1 6 3.75z" /></svg></button>
      </div>
      <dl class="pro__stats">
        <div><dt>${c.rating.toFixed(1)} <img src="/assets/market/i-star.svg" width="14" height="14" alt="stars" /></dt><dd>${c.reviews} reviews</dd></div>
        <div><dt>${c.jobs}</dt><dd>${TRADES[c.trade].unit}</dd></div>
        <div><dt>${c.years}</dt><dd>years</dd></div>
      </dl>
      <div class="pro__actions">
        <button type="button" class="m-btn m-btn--outline pro__quote">Request a quote</button>
        <a href="/contractors/profile.html?id=${c.id}&area=${encodeURIComponent(areaName)}" class="m-btn m-btn--ghost">View full profile</a>
      </div>
    </div>
  </article>`;

  /* ---------- paint ---------- */
  function render({ animate = true, scroll = false } = {}) {
    const { trade, area, covering, list } = results();
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    page = Math.min(page, pages);
    const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const many = cap(TRADES[trade].plural);

    document.querySelector(".m-band__title").textContent = `${many} ${TRADES[trade].near ? "near" : "in"} ${area}`;
    document.querySelector(".m-band__crumb [aria-current]").textContent = many;
    document.querySelector(".m-band__sub").textContent = TRADES[trade].band(covering.length);
    document.title = `${many} ${TRADES[trade].near ? "near" : "in"} ${area} · Hilora`;
    count.textContent = list.length > PER_PAGE
      ? `${list.length} ${plural(trade, list.length)} ${list.length === 1 ? "matches" : "match"} your filters · showing ${(page - 1) * PER_PAGE + 1} to ${(page - 1) * PER_PAGE + shown.length}`
      : `${list.length} ${plural(trade, list.length)} ${list.length === 1 ? "matches" : "match"} your filters`;
    document.querySelectorAll(".m-results [data-plural]").forEach((el) => (el.textContent = TRADES[trade].plural));
    wrap("rating").querySelector(".m-chip").classList.toggle("is-on", single("rating") !== "Any rating");

    areaName = area.replace(", Lagos", "");
    listEl.innerHTML = shown.map(card).join("");
    empty.hidden = list.length > 0;
    pager.hidden = pages < 2;
    pager.innerHTML = pages < 2 ? "" : [
      `<button type="button" data-page="${page - 1}" aria-label="Previous page" ${page === 1 ? "disabled" : ""}>‹</button>`,
      ...pageNumbers(page, pages).map((n) => (n ? `<button type="button" data-page="${n}" ${n === page ? 'aria-current="page"' : ""} aria-label="Page ${n}">${n}</button>` : `<span aria-hidden="true">…</span>`)),
      `<button type="button" data-page="${page + 1}" aria-label="Next page" ${page === pages ? "disabled" : ""}>›</button>`,
    ].join("");

    const url = new URL(location.href);
    ["service", "when", "add"].forEach((k) => url.searchParams.delete(k));
    url.searchParams.set("trade", trade);
    url.searchParams.set("area", area.replace(", Lagos", ""));
    page > 1 ? url.searchParams.set("page", page) : url.searchParams.delete("page");
    history.replaceState(null, "", url);

    paintTray();
    if (scroll) count.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (animate && !reduce) gsap.from(listEl.children, { y: 12, opacity: 0, duration: 0.4, stagger: 0.04, ease: "power2.out", clearProps: "all" });
  }

  filters.addEventListener("menu:change", (e) => {
    if (e.target.closest('[data-filter="trade"]')) {
      setTradeWords(tradeKey());
      setWorkOptions(tradeKey(), []);
    }
    page = 1;
    render();
  });
  pager.addEventListener("click", (e) => {
    const b = e.target.closest("[data-page]");
    if (!b || b.disabled) return;
    page = +b.dataset.page;
    render({ scroll: true });
  });
  empty.querySelector(".m-empty__clear").addEventListener("click", () => {
    clearFilters();
    // nobody of this trade travels to the area: go back to the default area too
    if (!results().covering.length) setSingle("area", wrap("area").querySelector(".m-field__value").dataset.default || "Yaba, Lagos");
    page = 1;
    render();
  });

  /* ---------- quote tray ---------- */
  const MAX = 3;
  const tray = document.querySelector(".tray");
  const trayList = tray.querySelector(".tray__list");
  const fill = tray.querySelector(".tray__fill");
  const hint = tray.querySelector(".tray__hint");
  const send = tray.querySelector(".tray__send");

  /* Nannies answer a different form, so they have their own tray: the page
     shows the one that fits the category you're looking at. */
  const kindOf = (trade) => (trade === "nanny" ? "care" : "jobs");
  const KEYS = { jobs: "hilora:quote-tray", care: "hilora:quote-tray-care" };
  let kind;
  let picked;
  const save = () => { try { sessionStorage.setItem(KEYS[kind], JSON.stringify(picked)); } catch {} };
  function loadTray(next) {
    kind = next;
    try { picked = JSON.parse(sessionStorage.getItem(KEYS[kind])); } catch { picked = null; }
    if (!Array.isArray(picked)) picked = fromLink || kind === "care" ? [] : ["chinedu", "emmanuel"]; // the plain page opens as designed; from a link nobody is picked for you
    picked = picked.filter((id) => byId(id) && kindOf(byId(id).trade) === kind);
  }
  loadTray(kindOf(tradeKey()));
  const add = q.get("add");
  if (add && byId(add)) {
    if (kindOf(byId(add).trade) !== kind) loadTray(kindOf(byId(add).trade));
    if (picked.includes(add)) { /* already there */ }
    else if (picked.length < MAX) picked.push(add);
    else {
      notice.textContent = `Your quote request already has 3 ${kind === "care" ? "nannies" : "contractors"}, so ${byId(add).name} wasn’t added. Remove one from the list to add ${byId(add).call}.`;
      notice.hidden = false;
    }
    save();
  }

  // "electricians" when everyone picked does the same trade, else "contractors"
  function trayPlural(n = 2) {
    const trades = new Set(picked.map((id) => byId(id).trade));
    if (trades.size === 1) return plural([...trades][0], n);
    return trades.size ? (n === 1 ? "contractor" : "contractors") : "";
  }

  const row = (id) => {
    const c = byId(id);
    const li = document.createElement("li");
    li.className = "tray__item";
    li.dataset.id = id;
    li.innerHTML = `<img src="${c.photo}" alt="" />
      <div class="tray__who"><p class="tray__name">${c.name}</p><p class="tray__role">${c.role}</p><p class="tray__from">From ${naira(c.fee)}${TRADES[c.trade].per}</p></div>
      <button type="button" class="tray__remove" aria-label="Remove ${c.name}"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15" /></svg></button>`;
    li.querySelector(".tray__remove").addEventListener("click", () => toggle(id));
    return li;
  };

  function paintTray({ animateId, removing } = {}) {
    if (kind !== kindOf(tradeKey())) loadTray(kindOf(tradeKey()));
    const n = picked.length;
    tray.classList.toggle("has-items", n > 0);
    fill.style.setProperty("--p", n / MAX);
    hint.textContent = n === 0 ? "Add up to 3" : n < MAX ? `You can still add ${MAX - n === 1 ? "one" : "two"} more` : "That’s the maximum of 3";
    send.textContent = n ? `Send quote request to ${n === 1 ? `1 ${trayPlural(1)}` : `all ${n}`}` : "Send quote request";
    send.setAttribute("aria-disabled", String(n === 0));
    listEl.querySelectorAll(".pro").forEach((cardEl) => {
      const id = cardEl.dataset.id;
      const on = picked.includes(id);
      const btn = cardEl.querySelector(".pro__quote");
      cardEl.classList.toggle("is-picked", on);
      btn.classList.toggle("is-added", on);
      btn.textContent = on ? "Added to quote request ✓" : "Request a quote";
      btn.setAttribute("aria-pressed", String(on));
      btn.disabled = !on && n >= MAX;
      btn.title = btn.disabled ? "You can request quotes from up to 3 at once" : "";
    });
    if (!removing) {
      trayList.querySelectorAll(".tray__item:not(.is-leaving)").forEach((li) => !picked.includes(li.dataset.id) && li.remove());
      picked.forEach((id) => {
        if (trayList.querySelector(`[data-id="${id}"]:not(.is-leaving)`)) return;
        const li = row(id);
        trayList.appendChild(li);
        if (animateId === id && !reduce) gsap.from(li, { height: 0, paddingTop: 0, paddingBottom: 0, autoAlpha: 0, x: 12, duration: 0.45, ease: "power3.out", clearProps: "all" });
      });
    }
    save();
  }

  function toggle(id) {
    const i = picked.indexOf(id);
    if (i >= 0) {
      picked.splice(i, 1);
      // a row that's folding away is marked, so re-adding the same person
      // straight after gets a fresh row instead of reusing the leaving one
      const li = trayList.querySelector(`[data-id="${id}"]:not(.is-leaving)`);
      li?.classList.add("is-leaving");
      paintTray({ removing: true });
      if (li) reduce ? li.remove() : gsap.to(li, { height: 0, paddingTop: 0, paddingBottom: 0, autoAlpha: 0, x: 12, duration: 0.35, ease: "power2.in", onComplete: () => li.remove() });
    } else if (picked.length < MAX) {
      picked.push(id);
      paintTray({ animateId: id });
    }
  }
  listEl.addEventListener("click", (e) => {
    const b = e.target.closest(".pro__quote");
    if (b) toggle(b.closest(".pro").dataset.id);
  });

  // the send button opens the request dialog; once sent, the tray empties
  const request = initQuoteRequest({
    getPicked: () => picked.map((id) => ({ ...byId(id), from: naira(byId(id).fee) })),
    noun: (n) => trayPlural(n),
    onSent: () => {
      picked = [];
      trayList.innerHTML = "";
      paintTray();
    },
  });
  send.addEventListener("click", (e) => {
    e.preventDefault();
    if (send.getAttribute("aria-disabled") === "true") return;
    document.querySelectorAll(".qr [data-plural]").forEach((el) => (el.textContent = trayPlural()));
    request.open();
  });

  render({ animate: false });
}
