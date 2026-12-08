/**
 * The contractor's public profile (Figma J13-17 Edit your profile, shown in the
 * J13-16 "How customers see you" card). The values in the frame are the
 * starting point; saved edits live in sessionStorage "hilora:profile" so the
 * dashboard preview shows them.
 */
const KEY = "hilora:profile";

export const DEFAULT_PROFILE = {
  title: "Licensed electrician, Yaba",
  about: "We handle full rewires, fault finding and distribution board upgrades for homes and small offices. Two of us on every job, and we test every circuit before we leave.",
  photos: 14,
  services: [
    { name: "Call-out and fault finding", price: "10,000" },
    { name: "Full rewire, 2 to 3 bedroom flat", price: "From 150,000" },
    { name: "Distribution board upgrade", price: "From 45,000" },
  ],
};

export function loadProfile() {
  try {
    return { ...DEFAULT_PROFILE, ...(JSON.parse(sessionStorage.getItem(KEY)) || {}) };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveProfile(profile) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    /* the page still works for this visit */
  }
}
