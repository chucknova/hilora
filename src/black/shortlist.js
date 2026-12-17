/**
 * J15-07 Shortlist (view only), 07a request an interview, 07b interview agreed, 07c decline a candidate,
 * 07d candidate withdrew, 07e ask for more candidates.
 *
 * ?id=BLK-2611-007 (default). Candidate actions are saved in the account (account.cand) and each one also
 * sends the search lead a message, so Messages shows what the client asked for.
 * Preview flags: ?c=ngozi opens a candidate; ?state=agreed|withdrew|declined|new shows Olumide in that state;
 * ?modal=interview|decline|more opens a dialog (&fill fills it with Figma's sample).
 */
import { loadAccount, saveAccount } from "./account.js";
import { CLIENT, LEADS, TODAY, fmtLong, isoOf } from "./data.js";
import { SHORTLISTS, stateOf, setCand, sendMessage } from "./shortlist-data.js";
import { esc, toast, addPicker } from "./shell.js";

const $ = (s, r = document) => r.querySelector(s);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ICON = {
  verified: '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 .9l1.7 1.2 2.1-.1.7 2 1.7 1.2-.6 2 .6 2-1.7 1.2-.7 2-2.1-.1L8 15.1l-1.7-1.2-2.1.1-.7-2L1.8 10.8l.6-2-.6-2 1.7-1.2.7-2 2.1.1L8 .9z" fill="currentColor"/><path d="M5.3 8.1l1.9 1.9 3.5-3.7" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  star: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M10 2l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L10 14.4 5 17.2l1.2-5.6L2 7.8l5.6-.6L10 2z" fill="#ff6b4a"/></svg>',
  check: '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true"><path d="M4 9.5l3.2 3.2L14 5.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  info: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 9v5M10 6.2v.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
};
const PILL = {
  new: ["New", "new"], requested: ["Interview requested", "ok"], agreed: ["Interview agreed", "ok"],
  declined: ["Declined by you", "grey"], withdrew: ["Withdrew", "grey"], hired: ["Hired", "ok"], closed: ["Not selected", "grey"],
};
const longDay = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${fmtLong(new Date(y, m - 1, d))} ${y}`; };
const dayShort = (d) => `${d.getDate()} ${MON[d.getMonth()]}`;

export function initShortlist() {
  const q = new URLSearchParams(location.search);
  const id = q.get("id") || "BLK-2611-007";
  const sl = SHORTLISTS[id];
  if (!sl) { location.replace("/black/shortlists.html"); return; }
  const lead = LEADS[sl.lead];
  const preview = q.get("state") || "";
  let acc = loadAccount();
  let sel = sl.candidates.find((x) => x.id === q.get("c"))?.id || sl.defaultId;
  let filter = "";
  let sort = "order";

  /* J15-09a: the CFO shortlist arrived late (account.late, or ?late in a preview) */
  const late = id === "BLK-2611-007" && (acc.late || q.has("late"));
  document.title = `${sl.title} shortlist · HILORA BLACK`;
  $("[data-title]").textContent = `${sl.title} shortlist`;
  const subEl = $("[data-sub]");
  subEl.textContent = `Delivered ${late ? "Monday 14 December" : sl.delivered}  ·  ${sl.candidates.length} candidates`;
  subEl.hidden = false;
  if (late) {
    const el = $("[data-late]");
    el.hidden = false;
    el.setAttribute("role", "status");
    el.innerHTML = `<svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="#0d0d5e" stroke-width="3"/><path d="M18 9v9.5l6 3.5" fill="none" stroke="#0d0d5e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><p><strong>This shortlist arrived 3 working days late</strong><span>₦2,900,000 (20% of the fee) was credited to your account on Thursday 10 December.</span></p><a href="/black/invoices.html?black=late">View credit</a>`;
  }

  const cs = (c) => {
    acc = loadAccount();
    const s = stateOf(id, c, acc, id === "BLK-2611-007" ? preview : "");
    const hired = acc.hire?.[id];
    let state = s.state;
    if (hired && !sl.closed) state = hired.cid === c.id ? "hired" : ["new", "requested", "agreed"].includes(state) ? "closed" : state;
    return { ...s, state };
  };
  const first = (c) => c.name.split(" ")[0];
  const obj = (c) => c.him?.obj || first(c);
  const subj = (c) => c.him?.subj || first(c);
  const isnt = (c) => c.him?.isnt || first(c);

  /* ---------- list ---------- */
  function paintList() {
    const f = filter.trim().toLowerCase();
    let list = sl.candidates.filter((c) => !f || `${c.name} ${c.role}`.toLowerCase().includes(f));
    if (sort === "yoe") list = [...list].sort((a, b) => b.yrs - a.yrs);
    $("[data-rows]").innerHTML = list.map((c) => {
      const [label, kind] = PILL[cs(c).state];
      return `<li><button type="button" class="bk-crow" data-pick="${c.id}"${c.id === sel ? ' aria-current="true"' : ""}><span class="bk-cav${c.id === sel ? " is-sel" : ""}" aria-hidden="true">${c.init}</span><span class="bk-crow__c"><span class="bk-crow__n">${esc(c.name)}, ${c.yrs} yrs</span><span class="bk-crow__r">${esc(c.role)}</span><span class="bk-cpill bk-cpill--${kind}">${esc(label)}</span></span></button></li>`;
    }).join("");
    $("[data-none]").hidden = list.length > 0;
  }

  /* ---------- profile ---------- */
  function paintProfile(focus) {
    const c = sl.candidates.find((x) => x.id === sel);
    const s = cs(c);
    const st = s.state;
    const muted = st === "withdrew" ? " is-muted" : "";
    let box = "";
    if (st === "agreed") {
      const a = c.agreed;
      box = `<div class="bk-box bk-box--ok" role="status"><strong>Interview agreed for ${esc(a.when)}</strong><span class="bk-box__c">${esc(a.email)}  ·  ${esc(a.phone)}</span><span class="bk-box__s">Shared because you both agreed. Please keep it private.</span></div>`;
    } else if (st === "withdrew") {
      const w = c.withdrew;
      box = `<div class="bk-box bk-box--grey" role="status">${ICON.info}<div><strong>${esc(first(c))} withdrew on ${esc(w.on)}</strong><span>${esc(subj(c))} ${esc(w.why)}. ${esc(lead.first)} is lining up a replacement within 5 working days.</span></div></div>`;
    } else if (st === "declined") {
      box = `<div class="bk-box bk-box--grey" role="status">${ICON.info}<div><strong>You declined ${esc(first(c))}</strong><span>Reason: ${esc((s.reason || c.declinedWhy || "").replace(/^./, (m) => m.toLowerCase()))}. ${esc(lead.first)} has been told.</span></div></div>`;
    } else if (st === "hired") {
      box = `<div class="bk-box bk-box--ok" role="status"><strong>You hired ${esc(c.name)}</strong><span class="bk-box__s">${hiredStart(c)} ${sl.closed ? `${esc(first(c))} started on Monday 2 November 2026.` : `${esc(lead.first)} will be in touch about the offer and the start date.`}</span></div>`;
    } else if (st === "closed") {
      box = `<div class="bk-box bk-box--grey" role="status">${ICON.info}<div><strong>This search is closed</strong><span>${esc(c.name)} wasn’t selected.</span></div></div>`;
    }
    let acts = "";
    if (st === "new") acts = `<button type="button" class="bk-btn bk-btn--line" data-open-decline>Decline with reason</button><button type="button" class="bk-btn" data-open-interview>Request an interview</button>`;
    if (st === "requested") acts = `<button type="button" class="bk-btn bk-btn--line" data-open-decline>Decline with reason</button><span class="bk-btn bk-btn--done">${ICON.check}Interview requested</span>`;
    if (st === "agreed") acts = `<button type="button" class="bk-btn bk-btn--line" data-open-decline>Decline with reason</button><button type="button" class="bk-btn" data-hire>Mark as hired</button>`;
    $("[data-profile]").innerHTML = `
      <p class="bk-wm" aria-hidden="true">${esc(CLIENT.name)}  ·  ${esc(CLIENT.company)}  ·  ${esc(sl.viewDate)}</p>
      <header class="bk-prof__head">
        <span class="bk-pav" aria-hidden="true">${c.init}</span>
        <div><h2 tabindex="-1" data-prof-h>${esc(c.name)}</h2><p>${esc(c.head)}  ·  ${esc(c.loc)}</p>
          <p class="bk-checks"><span>${ICON.verified}${esc(c.checks)}</span><span>${ICON.verified}${esc(c.refs)}</span></p></div>
      </header>
      <dl class="bk-facts${muted}"><div><dt>Experience</dt><dd>${c.yrs} years</dd></div><div><dt>Expectation</dt><dd>${esc(c.expect)}</dd></div><div><dt>Notice period</dt><dd>${esc(c.notice)}</dd></div></dl>
      ${box}
      <section class="bk-career${muted}" aria-labelledby="career-h"><h3 id="career-h">Career Experience, confirmed by references</h3>
        <ul role="list">${c.career.map(([r, o, span]) => `<li><span><strong>${esc(r)}</strong><span>${esc(o)}</span></span><b>${esc(span)}</b></li>`).join("")}</ul>
        <p class="bk-standout">${ICON.star}<span><strong>Standout:</strong>${esc(c.standout)}</span></p>
      </section>
      ${acts ? `<div class="bk-prof__acts">${acts}</div>` : ""}`;
    if (focus) $("[data-prof-h]").focus();
  }

  const repaint = (focus) => { paintList(); paintProfile(focus); };

  document.addEventListener("click", (e) => {
    const p = e.target.closest("[data-pick]");
    if (p) { sel = p.dataset.pick; repaint(); history.replaceState(null, "", `${location.pathname}?id=${encodeURIComponent(id)}&c=${sel}${preview ? `&state=${preview}` : ""}`); }
  });
  $("[data-search]").addEventListener("input", (e) => { filter = e.target.value; paintList(); });
  $("[data-sort]").addEventListener("change", (e) => { sort = e.target.value; paintList(); });
  document.querySelectorAll("dialog [data-close]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));
  document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => { if (e.target === d) d.close(); }));

  const hiredStart = (c) => { const h = loadAccount().hire?.[id]; return h?.start && h.cid === c.id ? `${esc(subj(c))} starts on ${esc(longDay(h.start))}.` : ""; };
  const cur = () => sl.candidates.find((x) => x.id === sel);

  /* ---------- 07a request an interview ---------- */
  const ivw = $("#bk-interview");
  const dateBtn = $("[data-date-btn]", ivw);
  const dateIn = $("[data-date]", ivw);
  dateIn.min = isoOf(TODAY);
  const syncDate = () => {
    if (dateIn.value) { const [y, m, d] = dateIn.value.split("-").map(Number); dateBtn.textContent = fmtLong(new Date(y, m - 1, d)); } else dateBtn.textContent = "Select Date";
    dateBtn.classList.toggle("is-empty", !dateIn.value);
  };
  dateBtn.addEventListener("click", () => { try { dateIn.showPicker(); } catch { dateIn.focus(); } });
  dateIn.addEventListener("change", syncDate);
  function openInterview(fill) {
    const c = cur();
    $("[data-ivw-init]", ivw).textContent = c.init;
    $("[data-ivw-title]", ivw).textContent = `Request an interview with ${c.name}`;
    $("[data-ivw-who-label]", ivw).textContent = `Who will interview ${obj(c)}?`;
    $("[data-ivw-hint]", ivw).textContent = `${lead.first} will check ${first(c)}’s availability and suggest times`;
    $("#ivw-who").value = fill ? "Group MD and Chief Operating Officer" : "";
    dateIn.value = fill ? "2026-12-14" : ""; syncDate();
    $("#ivw-who-err").hidden = true; $("#ivw-who").removeAttribute("aria-invalid");
    ivw.showModal(); $("#ivw-who").focus();
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-open-interview]")) openInterview(false); });
  $("[data-interview-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const c = cur();
    const who = $("#ivw-who").value.trim();
    if (!who) { const er = $("#ivw-who-err"); er.textContent = `Tell us who will interview ${obj(c)}`; er.hidden = false; $("#ivw-who").setAttribute("aria-invalid", "true"); $("#ivw-who").focus(); return; }
    const when = dateIn.value ? dateBtn.textContent : "";
    setCand(id, c.id, { state: "requested", who, when });
    sendMessage(id, `Interview request for ${c.name}. Interviewing: ${who}.${when ? ` Preferred date: ${when}.` : ""}`);
    ivw.close();
    repaint(true);
    toast({ title: "Interview requested", text: `${lead.first} will check ${first(c)}’s availability and suggest times.` });
  });
  $("#ivw-who").addEventListener("input", (e) => { if (e.target.value.trim()) { $("#ivw-who-err").hidden = true; e.target.removeAttribute("aria-invalid"); } });

  /* ---------- 07c decline ---------- */
  const dec = $("#bk-decline-c");
  function openDecline(fill) {
    const c = cur();
    $("[data-dc-title]", dec).textContent = `Decline ${first(c)}?`;
    $("[data-dc-q]", dec).textContent = `Why isn’t ${isnt(c)} right?`;
    $("[data-dc-hint]", dec).textContent = `Your reason helps ${lead.first} refine the search. It’s shared with ${lead.first} only, never with the candidate.`;
    dec.querySelectorAll('input[name="why"]').forEach((r) => (r.checked = fill && r.value === "Salary expectation is too high"));
    $("#dc-err").hidden = true;
    dec.showModal();
    dec.querySelector("input").focus();
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-open-decline]")) openDecline(false); });
  $("[data-decline-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const why = new FormData(e.currentTarget).get("why");
    if (!why) { $("#dc-err").hidden = false; dec.querySelector("input").focus(); return; }
    const c = cur();
    setCand(id, c.id, { state: "declined", reason: why });
    sendMessage(id, `Declined ${c.name}. Reason: ${why.charAt(0).toLowerCase()}${why.slice(1)}.`);
    dec.close();
    repaint(true);
    toast({ title: `${first(c)} declined`, text: `${lead.first} has the reason and will keep searching.` });
  });
  dec.addEventListener("change", () => ($("#dc-err").hidden = true));

  /* ---------- J15-11a mark as hired ---------- */
  const hireDlg = $("#bk-hire");
  const startOptions = () => {
    const out = [];
    const d = new Date(2027, 0, 4); // Mondays, from 4 Jan to 29 Mar 2027
    while (d <= new Date(2027, 2, 29)) { out.push(isoOf(d)); d.setDate(d.getDate() + 7); }
    return out;
  };
  function openHire(fill) {
    const c = cur();
    $("[data-hire-title]", hireDlg).textContent = `Mark ${first(c)} as hired?`;
    const sel = $("#hire-date");
    sel.innerHTML = `<option value="">Select a start date</option>` + startOptions().map((iso) => { const [y, m, dd] = iso.split("-").map(Number); return `<option value="${iso}">${fmtLong(new Date(y, m - 1, dd))} ${y}</option>`; }).join("");
    sel.value = fill ? "2027-02-01" : "";
    $("#hire-err").hidden = true; sel.removeAttribute("aria-invalid");
    hireDlg.showModal(); sel.focus();
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-hire]")) openHire(false); });
  $("#hire-date").addEventListener("change", (e) => { if (e.target.value) { $("#hire-err").hidden = true; e.target.removeAttribute("aria-invalid"); } });
  $("[data-hire-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const start = $("#hire-date").value;
    if (!start) { $("#hire-err").hidden = false; $("#hire-date").setAttribute("aria-invalid", "true"); $("#hire-date").focus(); return; }
    const c = cur();
    const a = loadAccount();
    saveAccount({ hire: { ...(a.hire || {}), [id]: { cid: c.id, name: c.name, who: subj(c), start } } });
    sendMessage(id, `We’d like to hire ${c.name}, starting ${$("#hire-date").selectedOptions[0].textContent}.`);
    hireDlg.close();
    /* the search is closed: go to the brief, which asks how it went */
    location.href = `/black/brief.html?id=${encodeURIComponent(id)}&rate`;
  });

  /* ---------- 07e ask for more ---------- */
  const more = $("#bk-more");
  $("[data-mo-intro]").textContent = `Tell ${lead.first} what’s missing from this shortlist. ${lead.first} will reply within a working day.`;
  $("[data-mo-send]").textContent = `Send to ${lead.first}`;
  function openMore(fill) {
    $("#mo-text").value = fill ? "Experience in a listed logistics company, and a stronger treasury background." : "";
    $("#mo-err").hidden = true; $("#mo-text").removeAttribute("aria-invalid");
    more.showModal(); $("#mo-text").focus();
  }
  $("[data-open-more]").addEventListener("click", () => openMore(false));
  $("[data-more-form]").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = $("#mo-text").value.trim();
    if (!t) { const er = $("#mo-err"); er.textContent = `Tell ${lead.first} what the next candidates should have`; er.hidden = false; $("#mo-text").setAttribute("aria-invalid", "true"); $("#mo-text").focus(); return; }
    sendMessage(id, `Ask for more candidates: ${t}`);
    more.close();
    toast({ title: "Request sent", text: `${lead.first} will reply within a working day.` });
  });
  $("#mo-text").addEventListener("input", (e) => { if (e.target.value.trim()) { $("#mo-err").hidden = true; e.target.removeAttribute("aria-invalid"); } });

  repaint();

  /* preview flags */
  const m = q.get("modal");
  if (m === "interview") openInterview(q.has("fill"));
  if (m === "decline") openDecline(q.has("fill"));
  if (m === "more") openMore(q.has("fill"));
  if (m === "hire") openHire(q.has("fill"));

  const b = `/black/shortlist.html?black=default&id=BLK-2611-007`;
  addPicker([
    ["list", "J15-07 Shortlist", b],
    ["interview", "J15-07a Request an interview", `${b}&modal=interview`],
    ["late", "J15-09a Shortlist delivered late · credit applied", `${b}&late`],
    ["agreed", "J15-07b Interview agreed", `${b}&state=agreed`],
    ["hire", "J15-11a Mark a candidate as hired", `${b}&state=agreed&modal=hire&fill`],
    ["decline", "J15-07c Decline a candidate", `${b}&modal=decline&fill`],
    ["withdrew", "J15-07d Candidate withdrew", `${b}&state=withdrew`],
    ["more", "J15-07e Ask for more candidates", `${b}&modal=more&fill`],
    ["proc", "Head of Procurement shortlist", "/black/shortlist.html?black=default&id=BLK-2610-019"],
    ["cpo", "Chief People Officer (closed)", "/black/shortlist.html?black=default&id=BLK-2608-004"],
  ], "");
}
