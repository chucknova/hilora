/**
 * pro-start: one page that moves through
 *   P0-02  search your job title (suggestions as you type)
 *   P0-04  not covered ("Sorry, we don't verify drivers yet")
 *   P0-05  the disciplines side panel (filter chips, sectors, pick a title)
 *   P1-01  covered: the bodies you'll be checked against, then the account form
 *   P1-01a problems to fix · P1-01b the graduate track
 */
import { SECTORS, GROUPS, matchTitles, findTitle, plural } from "./disciplines.js";
import { loadPro, savePro, normalPhone } from "./account.js";
import { EMAIL_RE, watchFilled, setError, run, liveCheck, busy } from "../shared/auth-kit.js";

const VERIFY = "/professional/verify.html";
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const reveal = (el) => {
  el.hidden = false;
  el.classList.remove("pr-reveal");
  if (!reduce()) void el.offsetWidth, el.classList.add("pr-reveal");
};

export function initStart() {
  const card = document.querySelector(".pr-card");
  const input = card.querySelector("[data-title]");
  const list = card.querySelector("[data-suggest]");
  const status = card.querySelector("[data-suggest-status]");
  const directory = card.querySelector("[data-directory]");
  const nope = card.querySelector("[data-nope]");
  const covered = card.querySelector("[data-covered]");
  const form = card.querySelector("[data-account]");
  watchFilled(card);

  /* ---------- the tracker ---------- */
  const steps = [...card.querySelectorAll(".pr-step")];
  const tracks = [...card.querySelectorAll("[data-track]")];
  const setStep = (n) => {
    steps.forEach((s, i) => {
      s.classList.toggle("is-done", i < n);
      s.classList.toggle("is-current", i === n);
      if (i === n) s.setAttribute("aria-current", "step");
      else s.removeAttribute("aria-current");
      const sr = s.querySelector("[data-step-state]");
      if (sr) sr.textContent = i < n ? ", done" : "";
    });
    tracks.forEach((t, i) => t.classList.toggle("is-done", i < n));
  };

  /* ---------- states ---------- */
  const show = (state) => {
    directory.hidden = state !== "search";
    nope.hidden = state !== "nope";
    if (state !== "covered") covered.hidden = true;
    setStep(state === "covered" ? 1 : 0);
  };

  const pick = (t, { focus = true } = {}) => {
    input.value = t.title;
    input.dispatchEvent(new Event("input"));
    closeList();
    card.querySelector("[data-covered-text]").textContent = t.graduate
      ? "You’ll use the graduate track, checked with your degree and NYSC."
      : `You’ll be checked against ${t.bodies}.`;
    savePro({ title: t.title, sector: t.sector, bodies: t.bodies, graduate: t.graduate });
    show("covered");
    if (covered.hidden) reveal(covered);
    if (focus) form.elements.email.focus({ preventScroll: true });
  };

  const notCovered = (text) => {
    closeList();
    card.querySelector("[data-nope-what]").textContent = plural(text);
    savePro({ title: null });
    show("nope");
    reveal(nope);
  };

  /* ---------- suggestions (combobox) ---------- */
  let matches = [];
  let active = -1;
  const closeList = () => {
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  };
  const highlight = (i) => {
    active = i;
    [...list.children].forEach((li, k) => li.setAttribute("aria-selected", String(k === i)));
    if (i >= 0) input.setAttribute("aria-activedescendant", `opt-${i}`);
    else input.removeAttribute("aria-activedescendant");
  };
  const renderList = () => {
    matches = matchTitles(input.value);
    if (!matches.length) {
      closeList();
      status.textContent = input.value.trim().length >= 2 ? "No matching titles. Press Enter to check it anyway." : "";
      return;
    }
    list.innerHTML = matches
      .map((m, i) => `<li role="option" id="opt-${i}" aria-selected="false" data-i="${i}"><span class="pr-suggest__title">${m.title}</span><span class="pr-suggest__sector">${m.sector}</span></li>`)
      .join("");
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    highlight(0);
    status.textContent = `${matches.length} matching title${matches.length > 1 ? "s" : ""}. Use the arrow keys to choose.`;
  };

  input.addEventListener("input", (e) => {
    if (!e.isTrusted) return;
    if (!covered.hidden || !nope.hidden) show("search");
    renderList();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" && matches.length) {
      e.preventDefault();
      if (list.hidden) renderList();
      else highlight((active + 1) % matches.length);
    } else if (e.key === "ArrowUp" && !list.hidden) {
      e.preventDefault();
      highlight((active - 1 + matches.length) % matches.length);
    } else if (e.key === "Escape" && !list.hidden) {
      e.preventDefault();
      closeList();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const text = input.value.trim();
      if (!list.hidden && active >= 0) pick(matches[active]);
      else if (findTitle(text)) pick(findTitle(text));
      else if (text.length >= 2) notCovered(text);
    }
  });
  /* leaving the field with a title that isn't ours says so */
  input.addEventListener("change", () => {
    const text = input.value.trim();
    setTimeout(() => {
      if (document.activeElement && list.contains(document.activeElement)) return;
      if (!covered.hidden || !nope.hidden || text !== input.value.trim()) return;
      if (findTitle(text)) pick(findTitle(text), { focus: false });
      else if (text.length >= 2 && !matchTitles(text).length) notCovered(text);
    }, 150);
  });
  list.addEventListener("mousedown", (e) => e.preventDefault()); /* keep focus in the field */
  list.addEventListener("click", (e) => {
    const li = e.target.closest("li[data-i]");
    if (li) pick(matches[Number(li.dataset.i)]);
  });
  list.addEventListener("mousemove", (e) => {
    const li = e.target.closest("li[data-i]");
    if (li && Number(li.dataset.i) !== active) highlight(Number(li.dataset.i));
  });
  input.addEventListener("blur", () => setTimeout(closeList, 120));

  card.querySelector("[data-search-again]").addEventListener("click", () => {
    input.value = "";
    input.dispatchEvent(new Event("input"));
    show("search");
    input.focus();
  });

  /* ---------- the account form ---------- */
  const rulesBox = card.querySelector("[data-rules]");
  const agreeBox = card.querySelector("[data-agree-box]");
  const personalBits = () => {
    const email = form.elements.email.value.trim().toLowerCase();
    return [email, ...email.split("@")[0].split(/[._\-+0-9]/)].filter((b) => b.length >= 3);
  };
  const ruleState = () => {
    const pw = form.elements.password.value;
    const lower = pw.toLowerCase();
    return {
      length: pw.length >= 10,
      personal: pw.length > 0 && !personalBits().some((b) => lower.includes(b)),
    };
  };
  const paintRules = () => {
    const state = ruleState();
    rulesBox.querySelectorAll("[data-rule]").forEach((li) => {
      const met = state[li.dataset.rule];
      li.classList.toggle("is-met", met);
      li.querySelector("[data-rule-state]").textContent = met ? ", done" : ", not yet";
    });
    if (state.length && state.personal) {
      rulesBox.classList.remove("is-error");
      setError(form.elements.password, "");
    }
  };
  form.elements.password.addEventListener("input", paintRules);
  form.elements.email.addEventListener("input", paintRules);

  const taken = () => loadPro().taken || [];
  const rules = {
    email: (v) =>
      !v ? "Enter your email address"
      : !EMAIL_RE.test(v) ? "Enter a full email address, like name@gmail.com"
      : taken().includes(v.toLowerCase()) ? 'This email already has an account. <a href="/professional/sign-in.html" class="bz-link">Sign in instead?</a>'
      : "",
    phone: (v) => (normalPhone(v) ? "" : "Enter all 11 digits, like 0803 555 0117."),
    password: () => {
      const s = ruleState();
      return s.length && s.personal ? "" : " ";
    },
    agree: (_, __, el) => (el.checked ? "" : "Tick the box to agree before you carry on"),
  };
  liveCheck(form, { email: rules.email, phone: rules.phone });
  form.elements.agree.addEventListener("change", () => {
    agreeBox.classList.remove("is-invalid");
    setError(form.elements.agree, "");
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const ok = run(form, rules);
    const pwBad = rules.password();
    rulesBox.classList.toggle("is-error", !!pwBad);
    agreeBox.classList.toggle("is-invalid", !form.elements.agree.checked);
    if (!ok) return;
    const email = form.elements.email.value.trim();
    savePro({
      email,
      phone: normalPhone(form.elements.phone.value),
      typed: { email, phone: form.elements.phone.value },
      phoneOk: false,
      tries: 0,
      lockedUntil: null,
      stepsDone: 0,
    });
    busy(form.querySelector("[type=submit]"));
    setTimeout(() => location.assign(VERIFY), 500);
  });

  /* ---------- P0-05 side panel ---------- */
  initPanel((t) => {
    pick(t);
  });

  /* ---------- coming back ("Use a different number", or a reload) ---------- */
  const saved = loadPro();
  if (saved.title && findTitle(saved.title)) {
    pick(findTitle(saved.title), { focus: false });
    if (saved.typed && !saved.phoneOk) {
      form.elements.email.value = saved.typed.email || "";
      form.elements.phone.value = saved.typed.phone || "";
      form.querySelectorAll("input").forEach((i) => i.dispatchEvent(new Event("input")));
    }
    if (location.hash === "#account") {
      const target = form.elements[new URLSearchParams(location.search).get("fix") || "email"] || form.elements.email;
      card.querySelector("#account").scrollIntoView({ block: "start" });
      target.focus({ preventScroll: true });
    }
  } else {
    show("search");
  }
}

/* ---------- the disciplines panel ---------- */
function initPanel(onPick) {
  const panel = document.querySelector("[data-panel]");
  const sheet = panel.querySelector("[role=dialog]");
  const search = panel.querySelector("[data-panel-search]");
  const chipsBox = panel.querySelector("[data-chips]");
  const sectorsBox = panel.querySelector("[data-sectors]");
  const SHOWN = 6;
  let group = "Finance";
  let opener = null;
  const open = new Set(["Accounting and finance"]);
  const full = new Set();

  const check = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>';
  const chev = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>';

  chipsBox.innerHTML = ["All", ...GROUPS]
    .map((g) => `<button type="button" class="pr-chip" aria-pressed="${g === group}" data-chip="${g}">${check}${g}</button>`)
    .join("");

  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const render = () => {
    const q = search.value.trim().toLowerCase();
    const inGroup = SECTORS.filter((s) => group === "All" || s.group === group);
    const rows = inGroup
      .map((s) => ({ ...s, hits: q ? s.titles.filter((t) => t.toLowerCase().includes(q)) : s.titles }))
      .filter((s) => !q || s.hits.length || s.name.toLowerCase().includes(q));
    if (!rows.length) {
      sectorsBox.innerHTML = `<p class="pr-sectors__none">No job titles match “${esc(search.value.trim())}”. Try a shorter word, or pick All.</p>`;
      return;
    }
    sectorsBox.innerHTML = rows
      .map((s) => {
        const id = `sec-${s.name.replace(/\W+/g, "-").toLowerCase()}`;
        const expanded = q ? true : open.has(s.name);
        const titles = s.hits.length ? s.hits : s.titles;
        const shown = q || full.has(s.name) ? titles : titles.slice(0, SHOWN);
        const more = !q && !full.has(s.name) && titles.length > SHOWN;
        return `<div class="pr-sector">
          <button type="button" class="pr-sector__row" aria-expanded="${expanded}" aria-controls="${id}" data-sector="${s.name}">
            <span class="pr-sector__name">${s.name}</span><span class="pr-sector__count">${s.titles.length} titles</span>${chev}
          </button>
          <div class="pr-sector__titles" id="${id}" ${expanded ? "" : "hidden"}>
            <ul>${shown.map((t) => `<li><button type="button" class="pr-sector__title" data-pick="${t}">${t}</button></li>`).join("")}</ul>
            ${more ? `<button type="button" class="pr-linkbtn" data-more="${s.name}">Show all ${titles.length} titles</button>` : ""}
          </div>
        </div>`;
      })
      .join("");
  };

  const focusables = () => [...sheet.querySelectorAll("button, input, a[href]")].filter((el) => !el.closest("[hidden]"));
  const close = () => {
    panel.hidden = true;
    document.body.style.overflow = "";
    opener?.focus();
  };
  const openPanel = (btn) => {
    opener = btn;
    panel.hidden = false;
    document.body.style.overflow = "hidden";
    render();
    search.focus();
  };

  document.querySelectorAll("[data-open-panel]").forEach((b) => b.addEventListener("click", () => openPanel(b)));
  panel.querySelectorAll("[data-close-panel]").forEach((b) => b.addEventListener("click", close));
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    const f = focusables();
    if (e.shiftKey && document.activeElement === f[0]) (e.preventDefault(), f[f.length - 1].focus());
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) (e.preventDefault(), f[0].focus());
  });
  search.addEventListener("input", render);
  chipsBox.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]");
    if (!chip) return;
    group = chip.dataset.chip;
    chipsBox.querySelectorAll("[data-chip]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    render();
  });
  sectorsBox.addEventListener("click", (e) => {
    const row = e.target.closest("[data-sector]");
    const more = e.target.closest("[data-more]");
    const title = e.target.closest("[data-pick]");
    if (row) {
      const name = row.dataset.sector;
      open.has(name) ? open.delete(name) : open.add(name);
      render();
      sectorsBox.querySelector(`[data-sector="${name}"]`)?.focus();
    } else if (more) {
      full.add(more.dataset.more);
      render();
      const list = sectorsBox.querySelector(`[data-sector="${more.dataset.more}"]`)?.parentElement.querySelectorAll("[data-pick]");
      list?.[SHOWN]?.focus();
    } else if (title) {
      const t = findTitle(title.dataset.pick);
      panel.hidden = true;
      document.body.style.overflow = "";
      onPick(t);
    }
  });
}
