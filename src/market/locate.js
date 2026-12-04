/**
 * "USE MY LOCATION" FOR AREA FIELDS
 *
 * The area is never prefilled by default. Next to the field, a locate button
 * asks the browser for the person's location (the browser shows its own
 * permission prompt) and fills in the nearest Lagos area.
 *
 *   - The match is done here, against a small list of area centre points; the
 *     coordinates are never sent anywhere.
 *   - If location was already allowed for this site, the field fills in on its
 *     own when `prefillIfAllowed()` is called (no prompt).
 *   - Denied, unavailable or outside Lagos: a short note says so and the person
 *     types it instead.
 *
 * Markup: an input plus `.qr-area__locate` button and a `.qr-area__note`
 * element (aria-live) inside a `[data-area]` wrapper.
 */
export const AREAS = [
  ["Yaba", 6.5095, 3.3711], ["Surulere", 6.4969, 3.354], ["Ebute Metta", 6.481, 3.38], ["Lagos Island", 6.4541, 3.3947],
  ["Ikoyi", 6.4474, 3.435], ["Victoria Island", 6.4281, 3.4219], ["Lekki", 6.4478, 3.4723], ["Ajah", 6.4689, 3.5717],
  ["Ikeja", 6.6018, 3.3515], ["Maryland", 6.571, 3.366], ["Gbagada", 6.555, 3.391], ["Magodo", 6.62, 3.387],
  ["Ogba", 6.628, 3.341], ["Agege", 6.615, 3.32], ["Oshodi", 6.555, 3.343], ["Mushin", 6.527, 3.35],
  ["Apapa", 6.4489, 3.359], ["Festac", 6.4667, 3.2833], ["Ikorodu", 6.6194, 3.5105], ["Ojota", 6.587, 3.38],
];
const MAX_KM = 25;

const km = (a, b, c, d) => {
  const r = (x) => (x * Math.PI) / 180;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const nearest = (lat, lng) =>
  AREAS.map(([name, a, b]) => ({ name, d: km(lat, lng, a, b) })).sort((x, y) => x.d - y.d)[0];

export function initLocate(wrap) {
  const input = wrap.querySelector("input");
  const btn = wrap.querySelector(".qr-area__locate");
  const note = wrap.querySelector(".qr-area__note");
  const say = (text, tone = "") => {
    note.textContent = text;
    note.dataset.tone = tone;
  };

  function locate({ quiet = false } = {}) {
    if (!("geolocation" in navigator)) return quiet || say("Location isn’t available here. Type your area instead.", "warn");
    btn.classList.add("is-busy");
    btn.setAttribute("aria-busy", "true");
    if (!quiet) say("Finding your area…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        btn.classList.remove("is-busy");
        btn.removeAttribute("aria-busy");
        const hit = nearest(coords.latitude, coords.longitude);
        if (hit.d > MAX_KM) return quiet || say("You seem to be outside Lagos. Type the job’s area instead.", "warn");
        input.value = `${hit.name}, Lagos`;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        say("Filled in from your location. You can change it.", "ok");
      },
      (err) => {
        btn.classList.remove("is-busy");
        btn.removeAttribute("aria-busy");
        if (quiet) return;
        say(err.code === 1 ? "Location is off for this site. Type your area instead." : "Couldn’t get your location. Type your area instead.", "warn");
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 }
    );
  }
  btn.addEventListener("click", () => locate());
  input.addEventListener("input", (e) => e.isTrusted && say("")); // typing clears the note

  return {
    // fill in silently only if this site already has location permission
    async prefillIfAllowed() {
      if (input.value || !navigator.permissions?.query) return;
      try {
        const p = await navigator.permissions.query({ name: "geolocation" });
        if (p.state === "granted") locate({ quiet: true });
      } catch {}
    },
    reset() {
      say("");
    },
  };
}
