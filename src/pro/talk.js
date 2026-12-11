/**
 * F7 CONTACT REQUESTS AND INTERVIEWS (Figma "Professional · F7 Contact
 * requests and interviews (P0)", section 4628:11890). Data: home-data.js.
 *
 *   professional/requests.html    P7-01 New, P7-01a Accepted, P7-01b Declined
 *                                 (?tab=accepted|declined)
 *   professional/request.html     P7-02 one request (?id=okafor|dangote), with
 *                                 P7-03 accept and P7-04 decline (answer.js;
 *                                 ?ask=accept|decline opens one straight away)
 *   professional/interviews.html  P7-07 coming up and past
 *   professional/messages.html    P7-05, P7-06 (talk-messages.js)
 *
 * Every page needs a live account; anything else goes back to the dashboard.
 * The preview picker (dev server or ?preview) lists the F6 and F7 frames and
 * sets them through dashboard.html?state=…
 */
import { loadPro, savePro } from "./account.js";
import { esc } from "./profile.js";
import { initAnswer } from "./answer.js";
import { EDIT_FRAMES } from "./edit-data.js";
import { NEW_HOME, HOME_FRAMES, TALK_FRAMES, BOOST_FRAMES, SETTINGS_FRAMES, PENDING, pendingFor, earlierFor, slotOf, lagosAccepted, sharedDetails, liveSidebar, meSidebar, wireSidebar, preLivePage } from "./home-data.js";

const $ = (s, root = document) => root.querySelector(s);

/* shared set-up for the live pages; null when the account isn't live */
export function livePage(current) {
  const pro = loadPro();
  /* before going live, Settings works as usual and the rest say what's coming */
  if (pro.review?.state !== "live" && current !== "settings") {
    preLivePage(current);
    if (import.meta.env?.DEV || new URLSearchParams(location.search).has("preview")) addPicker();
    return null;
  }
  if (pro.review?.state !== "live") {
    document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());
    wireSidebar(current);
    const me = meSidebar(pro);
    if (import.meta.env?.DEV || new URLSearchParams(location.search).has("preview")) addPicker();
    return { me, home: () => NEW_HOME, announce: (text) => { const box = $("[data-announce]"); box.textContent = ""; setTimeout(() => (box.textContent = text), 60); } };
  }
  if (!pro.home) savePro({ home: { ...NEW_HOME } });
  document.addEventListener("click", (e) => e.target.closest("[data-parked]") && e.preventDefault());
  const me = meSidebar(loadPro());
  liveSidebar(loadPro(), current);
  if (import.meta.env?.DEV || new URLSearchParams(location.search).has("preview")) addPicker();
  const announce = (text) => {
    const box = $("[data-announce]");
    box.textContent = "";
    setTimeout(() => (box.textContent = text), 60);
  };
  return { me, home: () => loadPro().home || NEW_HOME, announce };
}

function addPicker() {
  const box = document.createElement("label");
  box.className = "bz-picker";
  /* only the frames that open on this page (each frame's 4th item is where it lands) */
  const here = [...HOME_FRAMES, ...TALK_FRAMES, ...EDIT_FRAMES, ...BOOST_FRAMES, ...SETTINGS_FRAMES].filter(([, , , to]) => to && new URL(to, location.origin).pathname === location.pathname);
  if (!here.length) return;
  const picked = sessionStorage.getItem("hilora:pick");
  const now = here.find(([s]) => s === picked)?.[0] || here.find(([, , , to]) => to === location.pathname + location.search)?.[0];
  box.innerHTML = `Preview state<select>${now ? "" : `<option value="" selected>This page</option>`}${here.map(([s, name]) => `<option value="${s}"${s === now ? " selected" : ""}>${name}</option>`).join("")}</select>`;
  box.querySelector("select").addEventListener("change", (e) => {
    if (e.target.value) location.href = `/professional/dashboard.html?state=${e.target.value}`;
  });
  document.body.append(box);
}

const avatar = (logo) => `<span class="pt-av" aria-hidden="true">${esc(logo)}</span>`;

/* ---------- P7-01, P7-01a, P7-01b ---------- */
export function initRequests() {
  const page = livePage("requests");
  if (!page) return;
  const { home, announce } = page;
  const params = new URLSearchParams(location.search);
  const tabs = [...document.querySelectorAll("[data-tab]")];
  const panel = $("[data-panel]");
  const sortWrap = $("[data-sortwrap]");
  const sortBtn = $("[data-sort-btn]");
  const sortMenu = $("[data-sort-menu]");
  const sortItems = [...sortMenu.querySelectorAll("[data-sort]")];
  let tab = ["accepted", "declined"].includes(params.get("tab")) ? params.get("tab") : "new";
  let sortBy = "closes";

  const lists = () => {
    const h = home();
    const earlier = earlierFor(h);
    return {
      new: [...pendingFor(h)].sort((a, b) => (sortBy === "closes" ? a.closes - b.closes : b.sent - a.sent)),
      accepted: earlier.filter((r) => r.status === "Accepted"),
      declined: earlier.filter((r) => r.status === "Declined"),
    };
  };

  const NOTES = {
    new: () => (home().paused ? "Your profile is paused while we look into something, so requests are on hold. Everything picks up where it left off once we’ve finished checking." : home().open ? "Reply within 5 days. Requests you don’t answer close automatically and the employer isn’t told why." : "You’re hidden from employer search, so new requests are paused. Employers who already asked can still hear back from you."),
    accepted: () => "Employers you accepted can see your phone, email and salary expectation. Keep talking to them in <a href=\"/professional/messages.html\">Messages</a>.",
    declined: () => "Employers you declined can’t see your contact details. They aren’t told why.",
  };
  const EMPTY = {
    new: "No new requests. When an employer asks to contact you, it shows up here and we’ll email you.",
    accepted: "You haven’t accepted any requests yet.",
    declined: "You haven’t declined any requests.",
  };

  const acceptedLine = (r) => {
    if (r.id === "lagos") {
      const s = slotOf(home());
      return s ? `Interview booked for ${s.day}, ${s.start}` : "Lagos Free Zone sent times for an interview. Pick one in Messages";
    }
    return `You accepted on ${r.when}. ${r.contact} can now message you`;
  };

  function row(r) {
    const head = `<span class="pt-row__top"><span class="pt-row__company">${esc(r.company)}</span><span class="pt-row__when">${esc(r.when)}</span></span><span class="pt-row__role">${esc(r.role)}</span>`;
    if (tab === "new") {
      return `<li><a class="pt-row pt-row--link" href="/professional/request.html?id=${r.id}">${avatar(r.logo)}<span class="pt-row__copy">${head}<span class="pt-row__note">“${esc(r.note)}”</span><span class="sr-only">. Reply by ${esc(r.closesLabel)}</span></span></a></li>`;
    }
    if (tab === "accepted") {
      return `<li><a class="pt-row pt-row--link" href="/professional/messages.html?c=${r.id}">${avatar(r.logo)}<span class="pt-row__copy">${head}<span class="pt-row__note">${esc(acceptedLine(r))}</span></span></a></li>`;
    }
    return `<li class="pt-row">${avatar(r.logo)}<span class="pt-row__copy">${head}<span class="pt-row__note">You declined on ${esc(r.when)}</span></span></li>`;
  }

  function draw() {
    const all = lists();
    tabs.forEach((t) => {
      const on = t.dataset.tab === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      t.querySelector("[data-count]").textContent = all[t.dataset.tab].length;
    });
    panel.setAttribute("aria-labelledby", `tab-${tab}`);
    sortWrap.hidden = tab !== "new";
    const list = all[tab];
    panel.innerHTML = `<p class="pt-note"><img src="/assets/pro/talk/info.svg" width="18" height="18" alt="" /><span>${NOTES[tab]()}</span></p>
      ${list.length ? `<ul class="pt-card pt-list" role="list">${list.map(row).join("")}</ul>` : `<p class="pt-card pt-empty">${EMPTY[tab]}</p>`}`;
  }

  function pick(next, focus) {
    tab = next;
    draw();
    const url = new URL(location.href);
    if (tab === "new") url.searchParams.delete("tab");
    else url.searchParams.set("tab", tab);
    history.replaceState(null, "", url);
    if (focus) tabs.find((t) => t.dataset.tab === tab).focus();
  }
  tabs.forEach((t) => t.addEventListener("click", () => pick(t.dataset.tab)));
  tabs[0].parentNode.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const i = tabs.findIndex((t) => t.dataset.tab === tab);
    if (step) pick(tabs[(i + step + tabs.length) % tabs.length].dataset.tab, true);
    else if (e.key === "Home" || e.key === "End") pick(tabs[e.key === "Home" ? 0 : tabs.length - 1].dataset.tab, true);
    else return;
    e.preventDefault();
  });

  /* sort (New only) */
  function toggleMenu(open) {
    sortMenu.hidden = !open;
    sortBtn.setAttribute("aria-expanded", open);
    if (open) sortItems.find((b) => b.getAttribute("aria-checked") === "true").focus();
  }
  sortBtn.addEventListener("click", () => toggleMenu(sortMenu.hidden));
  sortItems.forEach((b) => b.addEventListener("click", () => {
    sortBy = b.dataset.sort;
    sortItems.forEach((x) => x.setAttribute("aria-checked", x === b));
    $("[data-sort-label]").textContent = b.textContent;
    toggleMenu(false);
    sortBtn.focus();
    draw();
    announce(`Sorted by ${b.textContent.toLowerCase()}`);
  }));
  sortMenu.addEventListener("keydown", (e) => {
    const i = sortItems.indexOf(document.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      sortItems[(i + (e.key === "ArrowDown" ? 1 : -1) + sortItems.length) % sortItems.length].focus();
    }
    if (e.key === "Escape") {
      toggleMenu(false);
      sortBtn.focus();
    }
  });
  document.addEventListener("click", (e) => !sortMenu.hidden && !e.target.closest("[data-sortwrap]") && toggleMenu(false));

  draw();
  /* coming back from declining one (P7-02) */
  const done = PENDING.find((r) => r.id === params.get("declined"));
  if (done) {
    announce(`You declined ${done.company}. They can’t see your contact details and aren’t told why.`);
    params.delete("declined");
    history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
  }
}

/* ---------- P7-02 with P7-03 and P7-04 ---------- */
export function initRequest() {
  const page = livePage("requests");
  if (!page) return;
  const { home } = page;
  const params = new URLSearchParams(location.search);
  const req = PENDING.find((r) => r.id === params.get("id"));
  const answered = req && home().answers?.[req.id];
  /* gone already: answered (to its conversation or the declined tab) or unknown */
  if (!req || !pendingFor(home()).includes(req)) {
    location.replace(answered?.status === "Accepted" ? `/professional/messages.html?c=${req.id}` : answered ? "/professional/requests.html?tab=declined" : "/professional/requests.html");
    return;
  }
  document.title = `${req.company} · Contact request · Hilora`;
  $("[data-req-company]").textContent = req.company;
  $("[data-req-role]").textContent = req.role;
  const me = page.me;

  $("[data-request]").innerHTML = `<section class="pt-ask-hero" aria-labelledby="pt-ask-title">
      <span class="pt-ask-hero__logo" aria-hidden="true">${esc(req.logo)}</span>
      <div class="pt-ask-hero__copy">
        <h2 class="pt-ask-hero__title" id="pt-ask-title">${esc(req.contact)} from ${esc(req.company)} wants to talk to you</h2>
        <p class="pt-ask-hero__line">${[req.role, req.where, `Reply by ${req.closesLabel}`].map(esc).join('<span aria-hidden="true">·</span>')}</p>
      </div>
      <div class="pt-ask-hero__actions">
        <button type="button" class="pb-btn pb-btn--ghost" data-answer="decline" aria-describedby="pt-ask-title">Decline</button>
        <button type="button" class="pb-btn pt-btn-coral" data-answer="accept" aria-describedby="pt-ask-title">Accept</button>
      </div>
    </section>
    <div class="pt-req__cols">
      <article class="pt-card pt-letter" aria-labelledby="pt-letter-title">
        <header class="pt-letter__from">
          <h2 class="pt-letter__title" id="pt-letter-title">Message from ${esc(req.contact)}</h2>
          <p class="pt-letter__meta">${esc(req.sentAt)} <span aria-hidden="true">•</span> ${esc(req.about)}</p>
        </header>
        <div class="pt-letter__body">
          <p>Hi ${esc(me.first)},</p>
          ${req.letter.map((p) => `<p>${esc(p)}</p>`).join("")}
          <p class="pt-letter__sign"><strong>${esc(req.from.split(",")[0])}</strong><span>${esc(req.from.split(",")[1].trim())}, ${esc(req.company)}</span></p>
        </div>
        <div class="pt-letter__role"><h3>The role</h3><p>${req.terms.map(esc).join('<span aria-hidden="true">·</span>')}</p></div>
      </article>
      <aside class="pt-card pt-sees" aria-labelledby="pt-sees-title">
        <h2 class="pt-sees__title" id="pt-sees-title">If you accept, ${esc(req.contact)} sees</h2>
        <dl class="pt-shared pt-shared--stack">${sharedDetails(loadPro()).map(([k, v]) => `<div class="pt-shared__row"><dt>${k.startsWith("Salary") ? k : `Your ${k.toLowerCase()}`}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        <p class="pt-sees__note">Until then they only see your profile. If you decline, they aren’t told why.</p>
      </aside>
    </div>`;

  const answer = initAnswer({
    onDone(r, status) {
      location.href = status === "Accepted" ? `/professional/messages.html?c=${r.id}&accepted` : `/professional/requests.html?declined=${r.id}`;
    },
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-answer]");
    if (b) answer.open(b.dataset.answer, req.id, b);
  });
  const ask = params.get("ask");
  if (ask === "accept" || ask === "decline") {
    params.delete("ask");
    history.replaceState(null, "", `${location.pathname}?${params}`);
    answer.open(ask, req.id, $(`[data-answer="${ask}"]`));
  }
}

/* ---------- P7-07 ---------- */
const PAST = [{ logo: "PS", company: "Paystack", role: "Senior Accountant", when: "2 December · video call" }];

export function initInterviews() {
  const page = livePage("interviews");
  if (!page) return;
  const h = page.home();
  const slot = slotOf(h);
  const accepted = lagosAccepted(h);
  const past = h.stage === "new" ? [] : PAST;

  const upcoming = !accepted
    ? `<p class="pt-card pt-empty">No interviews coming up. When an employer you accepted books one, it shows up here.</p>`
    : slot
      ? `<section class="pt-card pt-iv" aria-labelledby="pt-iv-title">
          <div class="pt-iv__head">
            <span class="pt-iv__date" aria-hidden="true"><span>DEC</span><strong>${slot.d}</strong></span>
            <div class="pt-iv__copy">
              <h2 class="pt-iv__title" id="pt-iv-title">Interview with Lagos Free Zone</h2>
              <p class="pt-iv__when">${slot.long}, ${slot.time} · video call</p>
              <p class="pt-iv__who">With Emeka Nwosu, Talent Lead · for Head of Reporting</p>
            </div>
          </div>
          <div class="pt-iv__actions">
            <button type="button" class="pb-btn pb-btn--primary" data-parked aria-describedby="pt-iv-title">Join video call</button>
            <button type="button" class="pb-btn pb-btn--ghost" data-parked aria-describedby="pt-iv-title">Add to calendar</button>
            <a class="pt-link" href="/professional/messages.html?c=lagos">Message Emeka</a>
          </div>
        </section>`
      : `<section class="pt-card pt-iv" aria-labelledby="pt-iv-title">
          <div class="pt-iv__copy">
            <h2 class="pt-iv__title" id="pt-iv-title">Pick a time with Lagos Free Zone</h2>
            <p class="pt-iv__when">Emeka sent three times for a 45-minute video call.</p>
          </div>
          <div class="pt-iv__actions"><a class="pb-btn pb-btn--primary" href="/professional/messages.html?c=lagos">Pick a time</a></div>
        </section>`;

  $("[data-interviews]").innerHTML = `${upcoming}
    ${past.length ? `<section class="pt-card pt-past" aria-labelledby="pt-past-title"><h2 class="pt-past__title" id="pt-past-title">Past</h2><ul class="pt-past__list" role="list">${past
      .map((p) => `<li class="pt-past__row">${avatar(p.logo)}<span class="pt-past__copy"><span class="pt-past__name">${esc(p.company)} · ${esc(p.role)}</span><span class="pt-past__when">${esc(p.when)}</span></span><span class="pt-pill">Done</span></li>`)
      .join("")}</ul></section>` : ""}`;
}
