/**
 * Step 3, Profession and credentials. Three looks, by role:
 *   P2-03   a role checked with a body: "Which do you hold?", then the details
 *   P2-03a  offshore: a list of certificates, each with "Add" (P2-03b's error
 *           shows in the same file box in both)
 *   P2-03c  no licence needed: certificates are optional
 * All three ask "Do you also work as any of these?" (cred-parts.js).
 * Changing the profession changes the list. Saved in P.creds:
 *   { ICAN: { number: "ICAN/2019/045812", date: "2019" }, BOSIET: { number, date: "2027-08" } }
 */
import { plural, titleOptions, titleFromOption } from "./disciplines.js";
import { credentialsFor, noLicence, offshoreList } from "./credentials.js";
import { esc, NOW } from "./profile.js";
import { field, select, monthOptions, yearOptions, fileBox, fileProblem, report, dropFile } from "./build-ui.js";
import { alsoHtml, alsoClick, holdHtml, heldHtml, certsHtml, certClick, certEdit, certProblems } from "./cred-parts.js";

export function credDone(c, P) {
  return !!(c?.number && c?.date);
}

export function initCreds(ctx) {
  const root = document.querySelector("[data-creds]");
  let tried = false;
  let adding = false; /* the "Add another role" select is open */

  const sector = () => ctx.pro.sector || "Accounting and finance";

  function card(c) {
    const saved = ctx.P.creds?.[c.id];
    const head = (pill) => `<div class="pb-cred__head"><div class="pb-cred__copy"><h3 class="pb-cred__name" id="cr-${c.id}">${esc(c.id)}</h3>${c.full ? `<p class="pb-cred__full">${esc(c.full)}</p>` : ""}</div>${pill}</div>`;
    if (!saved) {
      return `<div class="pb-cred" data-cred="${c.id}">${head(`<button type="button" class="pb-sbtn pb-sbtn--lg" data-add-cred="${c.id}" aria-label="Add ${esc(c.id)}">Add</button>`)}</div>`;
    }
    const key = `cred-${c.id}`;
    const complete = credDone(saved) && ctx.P.files[key];
    const date = c.kind === "member"
      ? select({ name: `date-${c.id}`, label: c.dateLabel, options: yearOptions(saved.date, NOW.y - 50, NOW.y), value: saved.date || "" })
      : select({ name: `date-${c.id}`, label: c.dateLabel, options: monthOptions(saved.date || "", { ahead: true }), value: saved.date || "" });
    const bad = fileProblem(key);
    return `<div class="pb-cred is-open${bad ? " is-invalid" : ""}" role="group" aria-labelledby="cr-${c.id}" data-cred="${c.id}">
      ${head(complete ? `<span class="pb-pill pb-pill--added">Added</span>` : "")}
      <div class="pb-row">${field({ name: `num-${c.id}`, label: c.numLabel, value: saved.number || "" })}${date}</div>
      ${fileBox(key, ctx.P.files[key], { label: `Upload your ${c.id} certificate` })}
      <p class="au-note is-error" id="n-file-${c.id}" hidden></p>
      <button type="button" class="pb-text-btn pb-cred__remove" data-remove-cred="${c.id}">Remove ${esc(c.id)}</button>
    </div>`;
  }

  /* the title and the line under it */
  function words(kind, title) {
    if (kind === "cards") return ["Profession and credentials", "Pick your profession and we’ll show the credentials employers look for. Our team checks each one before your profile goes live."];
    if (kind === "none") return ["Your credentials", "You don’t need a licence for this role. Add certificates if you have them."];
    if (ctx.pro.graduate) return ["Your credentials", "You don’t need one on the graduate track. We check any you add with the body that issued it."];
    const who = plural(title);
    return ["Your credentials", `${who[0].toUpperCase()}${who.slice(1)} need at least one. We check each one with the body that issued it.`];
  }
  const kindOf = () => {
    const list = credentialsFor(sector());
    return !list.length ? "none" : offshoreList(list) ? "cards" : "tick";
  };

  function render(focusSel) {
    const { title, discipline, graduate } = ctx.pro;
    const P = ctx.P;
    const kind = kindOf();
    const list = credentialsFor(sector());
    const [h, sub] = words(kind, title || "Accountant");
    const head = root.closest("[data-pane]").querySelector(".pb-titles");
    head.querySelector("h1").textContent = h;
    head.querySelector(".pb-sub").textContent = sub;
    const body = {
      cards: () => `<section class="pb-section" aria-labelledby="q-creds">
          <div><h2 class="pb-q" id="q-creds">Credentials</h2><p class="pb-q-sub">Add at least one. Add the others if you hold them.</p></div>
          <div class="pb-list" data-cred-list>${list.map(card).join("")}</div>
          <p class="au-note is-error" id="n-creds" hidden></p>
        </section>`,
      tick: () => holdHtml(list, P.creds, { noteId: "n-creds", optional: graduate }) + heldHtml(list.filter((c) => P.creds?.[c.id]), P, { noteId: (id) => `n-file-${id}` }),
      none: () => certsHtml(P),
    }[kind]();
    const expires = list.some((c) => c.kind === "expiry");
    root.innerHTML = `
      ${select({ name: "profession", label: "Profession", options: titleOptions(title, discipline), value: title || "", hint: kind === "cards" ? "Changing this changes the credentials below." : "" })}
      ${alsoHtml({ P, title, discipline }, adding)}
      ${body}
      ${expires ? `<p class="pb-note"><img src="/assets/pro/i-info.svg" width="18" height="18" alt="" />We’ll remind you 30 days before ${list.length > 1 ? "any of these" : "this"} expires.</p>` : ""}`;
    if (focusSel) root.querySelector(focusSel)?.focus();
    if (tried) check(true);
    ctx.changed();
  }

  function setCred(id, patch) {
    ctx.P.creds = { ...(ctx.P.creds || {}), [id]: { ...(ctx.P.creds?.[id] || {}), ...patch } };
    ctx.save();
  }

  root.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const also = alsoClick(e, ctx.P, root);
    if (also) {
      ctx.save();
      if (also === "done") return;
      adding = also.adding;
      if (also.problem) report([[root.querySelector('[name="also-role"]'), also.problem]]);
      else render(also.focus);
      if (also.said) ctx.say?.(also.said);
      return;
    }
    const row = certClick(e, ctx.P);
    if (row) {
      ctx.save();
      render(row);
      return;
    }
    if (t.dataset.addCred) {
      setCred(t.dataset.addCred, {});
      render(`[name="num-${t.dataset.addCred}"]`);
    } else if (t.dataset.removeCred) {
      const id = t.dataset.removeCred;
      const { [id]: _, ...rest } = ctx.P.creds;
      ctx.P.creds = rest;
      dropFile(`cred-${id}`, ctx.P);
      ctx.save();
      render(`[data-add-cred="${id}"]`);
    }
  });

  const onEdit = (e) => {
    const t = e.target;
    if (t.name === "profession") {
      const found = titleFromOption(t.value);
      if (!found) return;
      ctx.setTitle(found);
      const keep = new Set(credentialsFor(found.sector).map((c) => c.id));
      ctx.P.creds = Object.fromEntries(Object.entries(ctx.P.creds || {}).filter(([id]) => keep.has(id)));
      ctx.P.also = (ctx.P.also || []).filter((x) => x !== found.title);
      adding = false;
      ctx.save();
      render('[name="profession"]');
    } else if (t.name === "cred") {
      if (t.checked) setCred(t.value, {});
      else {
        const { [t.value]: _, ...rest } = ctx.P.creds;
        ctx.P.creds = rest;
        dropFile(`cred-${t.value}`, ctx.P);
        ctx.save();
      }
      render(`[name="cred"][value="${t.value}"]`);
      return;
    } else if (certEdit(t, ctx.P)) {
      ctx.save();
    } else if (t.name?.startsWith("num-")) {
      setCred(t.name.slice(4), { number: t.value.trim() });
      refreshPill(t.name.slice(4));
    } else if (t.name?.startsWith("date-")) {
      setCred(t.name.slice(5), { date: t.value });
      refreshPill(t.name.slice(5));
    }
    if (tried) check(true);
  };
  root.addEventListener("input", (e) => e.target.matches("input:not([type=checkbox], [type=file])") && onEdit(e));
  root.addEventListener("change", (e) => e.target.matches("select, [type=checkbox]") && onEdit(e));

  /* the "Added" pill comes and goes without a re-render, so typing isn't interrupted */
  function refreshPill(id) {
    const head = root.querySelector(`[data-cred="${id}"] .pb-cred__head`);
    if (!head) return;
    const complete = credDone(ctx.P.creds[id]) && ctx.P.files[`cred-${id}`];
    const pill = head.querySelector(".pb-pill--added");
    if (complete && !pill) head.insertAdjacentHTML("beforeend", `<span class="pb-pill pb-pill--added">Added</span>`);
    if (!complete && pill) pill.remove();
  }

  function check(quiet = false) {
    const list = credentialsFor(sector());
    const opened = list.filter((c) => ctx.P.creds?.[c.id]);
    const problems = [[root.querySelector('[name="profession"]'), ctx.pro.title ? "" : "Choose your profession"]];
    if (kindOf() === "none") {
      problems.push(...certProblems(ctx.P, root));
      const bad = ctx.P.certs.find((c) => fileProblem(`cert-${c.id}`));
      const fine = report(problems, quiet);
      if (bad && fine && !quiet) root.querySelector(`[data-file-input="cert-${bad.id}"]`)?.focus();
      return fine && !bad;
    }
    for (const c of opened) {
      const s = ctx.P.creds[c.id];
      const box = root;
      problems.push(
        [box.querySelector(`[name="num-${c.id}"]`), s.number ? "" : `Enter your ${c.numLabel.toLowerCase()}`],
        [box.querySelector(`[name="date-${c.id}"]`), s.date ? "" : c.kind === "member" ? `Choose the year (${c.dateLabel.toLowerCase()})` : "Choose when it expires"],
        [box.querySelector(`[data-file-box="cred-${c.id}"]`), fileProblem(`cred-${c.id}`) ? "" : ctx.P.files[`cred-${c.id}`] ? "" : `Upload your ${c.id} certificate`, `n-file-${c.id}`],
      );
    }
    const needOne = !ctx.pro.graduate && !opened.length;
    problems.push([root.querySelector("[data-cred-list]"), needOne ? (kindOf() === "cards" ? "Add at least one credential to continue." : "Pick at least one credential you hold.") : "", "n-creds"]);
    const ok = report(problems, quiet);
    const fileBad = opened.find((c) => fileProblem(`cred-${c.id}`));
    if (fileBad && !quiet && ok) root.querySelector(`[data-file-input="cred-${fileBad.id}"]`)?.focus();
    root.querySelectorAll(".pb-cred.is-open").forEach((b) => b.classList.toggle("is-invalid", !!b.querySelector('.is-invalid, [aria-invalid="true"], .pb-file.is-error')));
    return ok && !fileBad;
  }

  return {
    render: () => render(),
    check() {
      tried = true;
      return check(false);
    },
    refreshFiles: () => render(),
  };
}
