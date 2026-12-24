/**
 * pro-start: one page that moves through
 *   P0-02  search your job title (suggestions as you type)
 *   P0-04  not covered ("Sorry, we don't verify drivers yet")
 *   P0-04a nannies join as contractors
 *   P0-05  the disciplines side panel (05a one open, 05b search, pick a title)
 *   P1-01  covered: the bodies you'll be checked against, then the account form
 *   P1-01a problems to fix · P1-01b the graduate track · P1-01c no licence needed
 */
import { DISCIPLINES, matchTitles, searchTitles, findTitle, titleRecord, isChildcare, plural } from "./disciplines.js";
import { loadPro, savePro, normalPhone, SAMPLE } from "./account.js";
import { signupPicker, startState } from "./signup-picker.js";
import { esc } from "./profile.js";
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
  const nanny = card.querySelector("[data-nanny]");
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
    nanny.hidden = state !== "nanny";
    if (state !== "covered") covered.hidden = true;
    setStep(state === "covered" ? 1 : 0);
  };

  const pick = (t, { focus = true } = {}) => {
    input.value = t.title;
    input.dispatchEvent(new Event("input"));
    closeList();
    card.querySelector("[data-covered-text]").textContent = t.graduate
      ? "You’ll use the graduate track, checked with your degree and NYSC."
      : t.bodies
        ? `You’ll be checked against ${t.bodies}.`
        : "We’ll check your degree, work history and references.";
    savePro(titleRecord(t));
    show("covered");
    if (covered.hidden) reveal(covered);
    if (focus) form.elements.email.focus({ preventScroll: true });
  };

  const notCovered = (text) => {
    closeList();
    savePro({ title: null });
    if (isChildcare(text)) {
      const who = /s$/i.test(text) ? text.toLowerCase() : plural(text);
      card.querySelector("[data-nanny-who]").textContent = who[0].toUpperCase() + who.slice(1);
      show("nanny");
      reveal(nanny);
      return;
    }
    card.querySelector("[data-nope-what]").textContent = plural(text);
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
      .map((m, i) => `<li role="option" id="opt-${i}" aria-selected="false" data-i="${i}"><span class="pr-suggest__title">${esc(m.title)}</span><span class="pr-suggest__sector">${esc(m.discipline)}</span></li>`)
      .join("");
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    highlight(0);
    status.textContent = `${matches.length} matching title${matches.length > 1 ? "s" : ""}. Use the arrow keys to choose.`;
  };

  input.addEventListener("input", (e) => {
    if (!e.isTrusted) return;
    if (!covered.hidden || !nope.hidden || !nanny.hidden) show("search");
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
      if (!covered.hidden || !nope.hidden || !nanny.hidden || text !== input.value.trim()) return;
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

  card.querySelectorAll("[data-search-again]").forEach((b) =>
    b.addEventListener("click", () => {
      input.value = "";
      input.dispatchEvent(new Event("input"));
      show("search");
      input.focus();
    }),
  );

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
  const panel = initPanel((t) => {
    pick(t);
  });

  /* ---------- coming back ("Use a different number", or a reload) ---------- */
  const saved = loadPro();
  const frame = startState();
  if (!frame && saved.title && findTitle(saved.title, saved.discipline)) {
    pick(findTitle(saved.title, saved.discipline), { focus: false });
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

  /* ---------- the preview picker's frames ---------- */
  const type = (text) => {
    input.value = text;
    input.dispatchEvent(new Event("input"));
  };
  const FRAMES = {
    "P0-02": () => (type("Accoun"), input.focus(), renderList()),
    "P0-04": () => (type("Driver"), notCovered("Driver")),
    "P0-04a": () => (type("Nanny"), notCovered("Nanny")),
    "P0-05": () => panel.open(),
    "P0-05a": () => panel.open({ discipline: "Finance, banking and insurance" }),
    "P0-05b": () => panel.open({ text: "coo" }),
    "P1-01": () => pick(findTitle("Accountant"), { focus: false }),
    "P1-01a": () => {
      pick(findTitle("Accountant"), { focus: false });
      const sample = { email: SAMPLE.email, phone: SAMPLE.phone.slice(1, -1), password: "ledger" };
      savePro({ taken: [...new Set([...taken(), SAMPLE.email])] });
      Object.entries(sample).forEach(([name, value]) => {
        const el = form.elements[name];
        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      });
      form.elements.agree.checked = true;
      form.requestSubmit();
    },
    "P1-01b": () => pick(findTitle("Graduate trainee"), { focus: false }),
    "P1-01c": () => pick(findTitle("Business operations manager"), { focus: false }),
  };
  FRAMES[frame]?.();
  signupPicker(frame || "P0-02s");
}

/* ---------- the disciplines panel ---------- */
function initPanel(onPick) {
  const panel = document.querySelector("[data-panel]");
  const sheet = panel.querySelector("[role=dialog]");
  const body = panel.querySelector(".pr-panel__body");
  const search = panel.querySelector("[data-panel-search]");
  const status = panel.querySelector("[data-panel-status]");
  const box = panel.querySelector("[data-sectors]");
  const SHOWN = 5;
  let opener = null;
  const open = new Set();
  const full = new Set();

  const chev = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5.5 8 4.5 4.5L14.5 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>';
  const pickAttrs = (title, discipline) => `data-pick="${esc(title)}" data-in="${esc(discipline)}"`;

  /* P0-05b: one flat list, each title with its discipline under it */
  const results = (text) => {
    const hits = searchTitles(text);
    if (!hits.length) {
      status.textContent = "No job titles match.";
      return `<p class="pr-sectors__none">No job titles match “${esc(text)}”. Try a shorter word.</p>`;
    }
    const count = `${hits.length} job ${hits.length === 1 ? "title" : "titles"}`;
    status.textContent = count;
    return `<p class="pr-found__count">${count}</p><ul class="pr-found">${hits
      .map((t) => `<li><button type="button" class="pr-found__row" ${pickAttrs(t.title, t.discipline)}><span class="pr-found__title">${esc(t.title)}</span><span class="pr-found__in">${esc(t.discipline)}</span></button></li>`)
      .join("")}</ul>`;
  };

  const render = () => {
    const text = search.value.trim();
    if (text) return (box.innerHTML = results(text));
    status.textContent = "";
    box.innerHTML = DISCIPLINES.map(({ name, titles }, i) => {
      const id = `disc-${i}`;
      const on = open.has(name);
      const more = titles.length > SHOWN && !full.has(name);
      const shown = more ? titles.slice(0, SHOWN) : titles;
      return `<div class="pr-sector">
          <button type="button" class="pr-sector__row" aria-expanded="${on}" aria-controls="${id}" data-sector="${esc(name)}">
            <span class="pr-sector__name">${esc(name)}</span><span class="pr-sector__count">${titles.length} titles</span>${chev}
          </button>
          <div class="pr-sector__titles" id="${id}" ${on ? "" : "hidden"}>
            ${on ? `<ul>${shown.map((t) => `<li><button type="button" class="pr-sector__title" ${pickAttrs(t, name)}>${esc(t)}</button></li>`).join("")}</ul>${more ? `<button type="button" class="pr-linkbtn" data-more="${esc(name)}">Show all ${titles.length} titles</button>` : ""}` : ""}
          </div>
        </div>`;
    }).join("");
  };
  const rowOf = (name) => box.querySelector(`[data-sector="${CSS.escape(name)}"]`);

  const focusables = () => [...sheet.querySelectorAll("button, input, a[href]")].filter((el) => !el.closest("[hidden]"));
  const close = () => {
    panel.hidden = true;
    document.body.style.overflow = "";
    opener?.focus();
  };
  const openPanel = (btn, { discipline, text = "" } = {}) => {
    opener = btn;
    open.clear();
    full.clear();
    if (discipline) open.add(discipline);
    search.value = text;
    panel.hidden = false;
    document.body.style.overflow = "hidden";
    render();
    body.scrollTop = 0;
    search.focus();
  };

  document.querySelectorAll("[data-open-panel]").forEach((b) => b.addEventListener("click", () => openPanel(b)));
  panel.querySelectorAll("[data-close-panel]").forEach((b) => b.addEventListener("click", close));
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault(); /* a search box would only clear itself */
      return close();
    }
    if (e.key !== "Tab") return;
    const f = focusables();
    if (e.shiftKey && document.activeElement === f[0]) (e.preventDefault(), f[f.length - 1].focus());
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) (e.preventDefault(), f[0].focus());
  });
  search.addEventListener("input", () => {
    render();
    body.scrollTop = 0;
  });
  box.addEventListener("click", (e) => {
    const row = e.target.closest("[data-sector]");
    const more = e.target.closest("[data-more]");
    const title = e.target.closest("[data-pick]");
    if (row) {
      const name = row.dataset.sector;
      open.has(name) ? open.delete(name) : open.add(name);
      render();
      rowOf(name)?.focus();
    } else if (more) {
      const name = more.dataset.more;
      full.add(name);
      render();
      rowOf(name)?.parentElement.querySelectorAll("[data-pick]")[SHOWN]?.focus();
    } else if (title) {
      const t = findTitle(title.dataset.pick, title.dataset.in);
      panel.hidden = true;
      document.body.style.overflow = "";
      onPick(t);
    }
  });
  return { open: (o) => openPanel(document.querySelector("[data-directory] [data-open-panel]"), o) };
}
