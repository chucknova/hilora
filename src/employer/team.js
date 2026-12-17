/**
 * E7 TEAM (Figma 851:12350)
 *
 *   E7-01  team                   /employer/team.html
 *   E7-02  invite a teammate      "Invite teammate" (…?ask=invite)
 *   E7-03  remove from team       "Remove" on a row (…?ask=remove&member=ngozi)
 *   E7-04  no seats left          "Invite teammate" when every seat is taken,
 *                                 counting pending invites (…?ask=seats)
 *   E7-05  accept an invite       /employer/accept-invite.html?invite=chidi
 *                                 (signed out; the link in the invite email)
 *
 * Members and pending invites live in the account's "team" key (account.js);
 * missing means Okafor Logistics' sample below. Inviting needs a verified
 * company (E3: "needed before you message, shortlist or invite someone").
 * Seats follow the plan in E6's "plan" key (plan.id: starter 1, growth 5,
 * enterprise 25); missing means Growth. "See plans" goes to E6 (plans.html).
 * Preview links carry &sample, which puts the sample team back first.
 */
import { loadAccount, saveAccount } from "./account.js";
import { addPicker, esc, toast } from "./shell.js";
import { isVerified, verification } from "./company.js";
import { EMAIL_RE, watchFilled, run, liveCheck, busy } from "../shared/auth-kit.js";

export const TEAM_FRAMES = [
  ["e7-01", "E7-01 Team", "/employer/team.html?sample&company=verified"],
  ["e7-02", "E7-02 Invite a teammate", "/employer/team.html?sample&company=verified&ask=invite"],
  ["e7-03", "E7-03 Remove from team", "/employer/team.html?sample&company=verified&ask=remove&member=ngozi"],
  ["e7-04", "E7-04 No seats left", "/employer/team.html?sample&company=verified&ask=seats"],
  ["e7-05", "E7-05 Accept an invite", "/employer/accept-invite.html?invite=chidi&sample"],
];

const TODAY = "2026-12-16"; /* Wed 16 Dec 2026 */
export const ROLES = { admin: "Company admin", recruiter: "Recruiter", viewer: "Viewer" };

/* Okafor Logistics' team as drawn in E7-01 */
export const SAMPLE_TEAM = {
  members: [
    { id: "folake", name: "Folake Okafor", email: "folake@okaforlogistics.ng", role: "admin", owner: true, pronoun: "she" },
    { id: "tunde", name: "Tunde Bello", email: "tunde@okaforlogistics.ng", role: "recruiter", pronoun: "he" },
    { id: "ngozi", name: "Ngozi Eze", email: "ngozi@okaforlogistics.ng", role: "viewer", pronoun: "she" },
  ],
  invites: [{ id: "chidi", email: "chidi@okaforlogistics.ng", role: "recruiter", sent: "2026-12-08", from: "folake" }],
};

/* captured before shortlists.js's applySample() tidies the URL */
const params = new URLSearchParams(location.search);
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, root = document) => root.querySelector(s);

/* ---------- state ---------- */
export const team = () => structuredClone(loadAccount().team || SAMPLE_TEAM);
const saveTeam = (t) => saveAccount({ team: t });
/* seats per plan, from E6-01's plan cards ("1 team member", "5 team members", "Multiple") */
const SEATS = { starter: { name: "Starter", seats: 1 }, growth: { name: "Growth", seats: 5 }, enterprise: { name: "Enterprise", seats: 25 } };
export function plan() {
  const p = loadAccount().plan; /* E6's key (billing.js); missing means the Growth sample */
  return SEATS[p?.id] || SEATS.growth;
}
export function applyTeamSample() {
  if (params.has("sample")) saveAccount({ team: undefined });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const shortDate = (iso) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
};
const slug = (email) => email.split("@")[0].toLowerCase().replace(/[^a-z0-9]+/g, "-") || "invite";
const pron = (m) => ({ she: ["She", "she"], he: ["He", "he"] })[m.pronoun] || ["They", "they"];

/* ---------- E7-01 the team ---------- */
export function initTeam() {
  const list = $("[data-team]");
  if (!list) return;
  const seatsEl = $("[data-seats]");
  const inviteBtn = $("[data-invite-open]");

  function draw(flash) {
    const t = team();
    const { name, seats } = plan();
    seatsEl.textContent = `${t.members.length} of ${seats} seats used on ${name}`;
    const rows = t.members.map((m) => {
      const you = m.owner;
      const label = m.name || m.email;
      const role = m.role === "admin"
        ? `<span class="em-tm__role">${ROLES.admin}</span>`
        : `<label class="em-tm__role em-tm__role--pick"><span class="sr-only">Role for ${esc(label)}</span>
            <select data-role="${esc(m.id)}">${["recruiter", "viewer"].map((r) => `<option value="${r}"${r === m.role ? " selected" : ""}>${ROLES[r]}</option>`).join("")}</select>
            <img src="/assets/employer/team/down.svg" width="16" height="16" alt="" /></label>`;
      const act = you || m.role === "admin" ? "" : `<button type="button" class="em-tm__act em-tm__act--danger" data-remove="${esc(m.id)}">Remove<span class="sr-only"> ${esc(label)}</span></button>`;
      return `<li class="em-tm__row${flash === m.id ? " is-new" : ""}">
        <span class="em-tm__face" aria-hidden="true"><img src="/assets/employer/team/person.svg" width="20" height="20" alt="" /></span>
        <div class="em-tm__who"><p class="em-tm__name">${esc(label)}${you ? " (you)" : ""}</p><p class="em-tm__sub">${esc(m.name ? m.email : `Joined ${shortDate(m.joined || TODAY)}`)}</p></div>
        ${role}
        <div class="em-tm__acts">${act}</div>
      </li>`;
    });
    const invites = t.invites.map((i) => `<li class="em-tm__row${flash === i.id ? " is-new" : ""}">
        <span class="em-tm__face" aria-hidden="true"><img src="/assets/employer/team/person.svg" width="20" height="20" alt="" /></span>
        <div class="em-tm__who"><p class="em-tm__name">${esc(i.email)}</p><p class="em-tm__sub">Invite sent ${shortDate(i.sent)}</p></div>
        <span class="em-tm__role">${ROLES[i.role]}</span>
        <div class="em-tm__acts">
          <button type="button" class="em-tm__act" data-resend="${esc(i.id)}">Resend<span class="sr-only"> invite to ${esc(i.email)}</span></button>
          <button type="button" class="em-tm__act" data-cancel="${esc(i.id)}">Cancel<span class="sr-only"> invite to ${esc(i.email)}</span></button>
        </div>
      </li>`);
    list.innerHTML = [...rows, ...invites].join("");
  }
  draw();

  /* role changes */
  list.addEventListener("change", (e) => {
    const sel = e.target.closest("[data-role]");
    if (!sel) return;
    const t = team();
    const m = t.members.find((x) => x.id === sel.dataset.role);
    if (!m) return;
    m.role = sel.value;
    saveTeam(t);
    toast(`${esc(m.name || m.email)} is now a ${ROLES[m.role].toLowerCase()}.`);
  });

  /* invites: resend, cancel */
  list.addEventListener("click", (e) => {
    const resend = e.target.closest("[data-resend]");
    const cancel = e.target.closest("[data-cancel]");
    const remove = e.target.closest("[data-remove]");
    if (resend) {
      const t = team();
      const i = t.invites.find((x) => x.id === resend.dataset.resend);
      i.sent = TODAY;
      saveTeam(t);
      draw();
      list.querySelector(`[data-resend="${CSS.escape(i.id)}"]`)?.focus();
      toast(`Invite sent again to ${esc(i.email)}.`);
    } else if (cancel) {
      const t = team();
      const i = t.invites.find((x) => x.id === cancel.dataset.cancel);
      t.invites = t.invites.filter((x) => x !== i);
      saveTeam(t);
      draw();
      inviteBtn.focus();
      toast(`Invite to ${esc(i.email)} cancelled.`);
    } else if (remove) openRemove(remove.dataset.remove, remove);
  });

  /* ---------- E7-02 invite / E7-04 no seats ---------- */
  const inv = $("[data-invite]");
  const form = $("[data-invite-form]");
  const seatsDlg = $("[data-seats-full]");
  const emailRules = {
    email: (v) => {
      if (!v) return "Enter their work email";
      if (!EMAIL_RE.test(v)) return "Enter a full email address, like name@okaforlogistics.ng";
      const t = team();
      const low = v.toLowerCase();
      if (t.members.some((m) => m.email.toLowerCase() === low)) return "They’re already on your team";
      if (t.invites.some((i) => i.email.toLowerCase() === low)) return "You’ve already invited them. Use Resend on their row.";
      return "";
    },
    role: (v) => (v ? "" : "Choose what they can do"),
  };
  liveCheck(form, emailRules);
  form.elements.role.addEventListener("change", () => syncFilled(form));
  form.elements.email.addEventListener("input", () => syncFilled(form));

  let back = null;
  const openDialog = (dlg, from, focus) => {
    back = from || inviteBtn;
    dlg.showModal();
    (focus || dlg.querySelector("[autofocus], input, select, .em-btn"))?.focus();
  };
  for (const dlg of document.querySelectorAll(".em-tm-dlg")) {
    dlg.querySelectorAll("[data-dlg-close]").forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (e) => e.target === dlg && dlg.close());
    dlg.addEventListener("close", () => back?.isConnected ? back.focus() : inviteBtn.focus());
  }

  function startInvite(from) {
    const t = team();
    if (t.members.length + t.invites.length >= plan().seats) return openSeats(from);
    form.reset();
    form.querySelectorAll(".em-field").forEach((f) => f.classList.remove("is-invalid"));
    form.querySelectorAll(".au-note.is-error").forEach((n) => (n.hidden = true));
    form.querySelectorAll("[aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid"));
    syncFilled(form);
    openDialog(inv, from, form.elements.email);
  }
  function openSeats(from) {
    const { seats } = plan();
    $("[data-seats-title]").textContent = `Oops, All ${seats} seat${seats === 1 ? " is" : "s are"} in use`;
    /* three faces, then "+N" for the rest */
    document.querySelectorAll("[data-seats-face]").forEach((f, i) => (f.hidden = i >= seats));
    const extra = Math.max(0, seats - 3);
    $("[data-seats-more]").textContent = `+${extra}`;
    $("[data-seats-more]").hidden = !extra;
    openDialog(seatsDlg, from, seatsDlg.querySelector("[data-dlg-close].em-btn"));
  }

  inviteBtn.addEventListener("click", () => {
    if (!isVerified()) {
      const st = verification().state;
      return toast(st === "review"
        ? "Your company is in review. You can invite teammates once we’ve approved it."
        : `Verify your company to invite teammates. <a href="/employer/verify-company.html">Verify your company</a>`);
    }
    startInvite(inviteBtn);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!runFields(form, emailRules)) return;
    const email = form.elements.email.value.trim();
    const role = form.elements.role.value;
    const t = team();
    let id = slug(email);
    while (t.invites.some((i) => i.id === id) || t.members.some((m) => m.id === id)) id += "-2";
    t.invites.push({ id, email, role, sent: TODAY, from: "folake" });
    const send = form.querySelector("[type=submit]");
    busy(send, true);
    setTimeout(() => {
      busy(send, false);
      saveTeam(t);
      back = inviteBtn;
      inv.close();
      draw(id);
      toast(`Invite sent to ${esc(email)}. It’s valid for 7 days.`);
    }, reduce() ? 150 : 500);
  });

  /* ---------- E7-03 remove ---------- */
  const rem = $("[data-remove-dlg]");
  let removing = null;
  function openRemove(id, from) {
    const m = team().members.find((x) => x.id === id);
    if (!m || m.owner) return;
    removing = m.id;
    const label = m.name || m.email;
    const [P, p] = pron(m);
    $("[data-remove-title]").textContent = `Remove ${label}?`;
    $("[data-remove-text]").textContent = `${P} loses access to ${loadAccount().company} right away. Shortlists and notes ${p} made stay with the company.`;
    if (P === "They") $("[data-remove-text]").textContent = `They lose access to ${loadAccount().company} right away. Shortlists and notes they made stay with the company.`;
    openDialog(rem, from, rem.querySelector("[data-dlg-close].em-btn"));
  }
  $("[data-remove-yes]").addEventListener("click", () => {
    const t = team();
    const m = t.members.find((x) => x.id === removing);
    if (!m) return rem.close();
    t.members = t.members.filter((x) => x !== m);
    saveTeam(t);
    back = inviteBtn;
    rem.close();
    draw();
    toast(`${esc(m.name || m.email)} was removed from the team.`);
  });

  /* ---------- preview frames ---------- */
  const ask = params.get("ask");
  if (ask === "invite") startInvite(inviteBtn);
  else if (ask === "seats") openSeats(inviteBtn);
  else if (ask === "remove") openRemove(params.get("member") || "ngozi", list.querySelector(`[data-remove="${CSS.escape(params.get("member") || "ngozi")}"]`));
  if (params.has("ask") || params.has("sample") || params.has("member")) {
    ["ask", "sample", "member"].forEach((k) => params.delete(k));
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
  }
  if (import.meta.env?.DEV || new URLSearchParams(location.search).has("preview")) {
    addPicker(TEAM_FRAMES, { invite: "e7-02", remove: "e7-03", seats: "e7-04" }[ask] || "e7-01");
  }
}

/* em-field (label inside the box): lift the label while there's a value */
export function syncFilled(root) {
  root.querySelectorAll(".em-field").forEach((f) => {
    const el = f.querySelector("input, select");
    if (el) f.classList.toggle("is-filled", el.value !== "");
  });
}
export function watchFields(root) {
  root.querySelectorAll(".em-field :is(input, select)").forEach((el) => el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => syncFilled(root)));
  syncFilled(root);
}
/* run() for em-field boxes: auth-kit's setError styles .bz-input, so mark the em-field too */
export function runFields(form, rules) {
  const ok = run(form, rules);
  markFields(form);
  return ok;
}
export function markFields(form) {
  form.querySelectorAll(".em-field").forEach((f) => {
    const el = f.querySelector("input, select");
    f.classList.toggle("is-invalid", el?.getAttribute("aria-invalid") === "true");
  });
}

/* ---------- E7-05 accept an invite (signed out) ---------- */
export function initAcceptInvite() {
  const form = $("[data-accept]");
  if (!form) return;
  const t = team();
  const acc = loadAccount();
  const id = params.get("invite");
  const invite = t.invites.find((i) => i.id === id) || (id ? null : t.invites[0]);
  const card = $("[data-accept-card]");
  const gone = $("[data-accept-gone]");
  if (!invite) {
    card.hidden = true;
    gone.hidden = false;
    return;
  }
  const from = t.members.find((m) => m.id === invite.from) || t.members.find((m) => m.owner);
  document.querySelectorAll("[data-accept-company]").forEach((el) => (el.textContent = acc.company));
  $("[data-accept-sub]").textContent = `${from?.name || "Your colleague"} invited you to join as a ${ROLES[invite.role].toLowerCase()}.`;
  $("[data-accept-join]").textContent = `Join ${acc.company}`;
  document.title = `Join ${acc.company} · Hilora`;
  form.elements.email.value = invite.email;
  watchFilled(form);
  const rules = { password: (_, raw) => (raw.length >= 8 ? "" : "Use at least 8 characters") };
  liveCheck(form, rules);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!run(form, rules)) return;
    busy(form.querySelector("[type=submit]"));
    const now = team();
    now.invites = now.invites.filter((i) => i.id !== invite.id);
    now.members.push({ id: invite.id, name: "", email: invite.email, role: invite.role, joined: TODAY });
    saveTeam(now);
    setTimeout(() => location.assign("/employer/search.html"), reduce() ? 150 : 500);
  });
  if (params.has("sample")) {
    params.delete("sample");
    history.replaceState(null, "", location.pathname + (params.size ? `?${params}` : ""));
  }
  if (import.meta.env?.DEV || params.has("preview")) addPicker(TEAM_FRAMES, "e7-05");
}
