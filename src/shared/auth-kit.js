/**
 * Small helpers for the sign-up and sign-in pages of every role
 * (professional F0/F1, employer E0): floating labels, field errors,
 * busy buttons, the 6-digit code boxes and a resend countdown.
 */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/* floating labels: lift the label while the field has a value */
export function watchFilled(root) {
  root.querySelectorAll(".bz-input input").forEach((input) => {
    const sync = () => input.closest(".bz-input").classList.toggle("is-filled", input.value !== "");
    input.addEventListener("input", sync);
    sync();
  });
}

/* show or clear one field's problem; a hint (data-hint) comes back when it's fixed */
export function setError(input, text) {
  const box = input.closest(".bz-input");
  const note = document.getElementById((input.getAttribute("aria-describedby") || "").split(" ")[0]);
  box?.classList.toggle("is-invalid", !!text);
  if (text) input.setAttribute("aria-invalid", "true");
  else input.removeAttribute("aria-invalid");
  if (!note || !note.classList.contains("au-note")) return; /* e.g. the password rules list */
  if (note.dataset.hint !== undefined) {
    note.textContent = text || note.dataset.hint;
    note.classList.toggle("is-error", !!text);
    note.hidden = !text && !note.dataset.hint;
  } else {
    note.innerHTML = text || "";
    note.hidden = !text;
  }
}

/* check every field (rules: name -> (trimmed, raw) => problem), show problems, focus the first */
export function run(form, rules) {
  let first = null;
  for (const [name, check] of Object.entries(rules)) {
    const input = form.elements[name];
    const problem = check(input.value.trim(), input.value, input);
    setError(input, problem);
    if (problem && !first) first = input;
  }
  first?.focus();
  return !first;
}

/* after a failed try, re-check a field as it's corrected */
export function liveCheck(form, rules) {
  for (const [name, check] of Object.entries(rules)) {
    const input = form.elements[name];
    const evt = input.type === "checkbox" ? "change" : "input";
    input.addEventListener(evt, () => {
      if (input.getAttribute("aria-invalid")) setError(input, check(input.value.trim(), input.value, input));
    });
  }
}

export function busy(btn, on = true) {
  btn.classList.toggle("is-busy", on);
  btn.disabled = on;
  if (on) btn.setAttribute("aria-busy", "true");
  else btn.removeAttribute("aria-busy");
}

/**
 * Six one-digit boxes inside `group`: typing moves on, Backspace moves back,
 * arrows move, and a paste (or the phone's one-time-code fill) spreads out.
 */
export function codeBoxes(group, { onInput } = {}) {
  const boxes = [...group.querySelectorAll("input")];
  const spread = (i, digits) => {
    digits.split("").slice(0, boxes.length - i).forEach((d, k) => (boxes[i + k].value = d));
    boxes[Math.min(i + digits.length, boxes.length - 1)].focus();
  };
  boxes.forEach((box, i) => {
    box.addEventListener("input", () => {
      const digits = box.value.replace(/\D/g, "");
      onInput?.();
      if (!digits) return (box.value = "");
      box.value = digits[0];
      if (digits.length > 1) spread(i, digits);
      else if (i < boxes.length - 1) boxes[i + 1].focus();
    });
    box.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !box.value && i > 0) {
        e.preventDefault();
        boxes[i - 1].value = "";
        boxes[i - 1].focus();
        onInput?.();
      } else if (e.key === "ArrowLeft" && i > 0) {
        e.preventDefault();
        boxes[i - 1].focus();
      } else if (e.key === "ArrowRight" && i < boxes.length - 1) {
        e.preventDefault();
        boxes[i + 1].focus();
      }
    });
    box.addEventListener("paste", (e) => {
      const digits = (e.clipboardData?.getData("text") || "").replace(/\D/g, "");
      if (!digits) return;
      e.preventDefault();
      onInput?.();
      spread(i, digits);
    });
    box.addEventListener("focus", () => box.select());
  });
  return {
    boxes,
    value: () => boxes.map((b) => b.value).join(""),
    clear: () => boxes.forEach((b) => (b.value = "")),
    focusFirstEmpty: () => (boxes.find((b) => !b.value) || boxes[boxes.length - 1]).focus(),
    invalid(on) {
      group.classList.toggle("is-invalid", on);
      boxes.forEach((b) => (on ? b.setAttribute("aria-invalid", "true") : b.removeAttribute("aria-invalid")));
    },
  };
}

/* counts down from `secs`, calling onTick("m:ss") each second and onDone at zero */
export function countdown(secs, onTick, onDone) {
  let left = secs;
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  onTick(fmt(left));
  const timer = setInterval(() => {
    left -= 1;
    if (left <= 0) {
      clearInterval(timer);
      onDone();
    } else onTick(fmt(left));
  }, 1000);
  return () => clearInterval(timer);
}
