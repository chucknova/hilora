/**
 * Pictures a contractor adds (profile photo, logo, cover photo, photos of work).
 *   problemWith(file)          what to tell them when it can't be used, or ""
 *   shrink(file, max)          a small copy as a data URL, so it lasts the visit
 */
const MAX_MB = 5;
const TYPES = ["image/jpeg", "image/png"];

export function problemWith(file) {
  if (!TYPES.includes(file.type)) return "Choose a JPG or PNG.";
  if (file.size > MAX_MB * 1024 * 1024) return `That picture is over ${MAX_MB} MB. Choose a smaller one.`;
  return "";
}

export function shrink(file, max) {
  const url = URL.createObjectURL(file);
  return new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = Object.assign(document.createElement("canvas"), { width: Math.round(img.naturalWidth * k), height: Math.round(img.naturalHeight * k) });
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      done(file.type === "image/png" && max <= 320 ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error("not a picture")); };
    img.src = url;
  });
}
