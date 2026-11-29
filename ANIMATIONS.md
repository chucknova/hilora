# Hilora — Animation handoff

All motion is plain JavaScript using **GSAP 3** (`npm i gsap`). It works with any
framework or none. ScrollTrigger and SplitText ship with GSAP and are free.

```
src/animations/
  index.js       entry: registers plugins, handles reduced motion + touch devices
  header.js      header / promo bar entrance, mobile menu
  hero.js        hero entrance timeline + scroll parallax
  hero-search.js hero search demo: typing, search press, results reel (QUERIES data)
  hero-backdrop.js hero dot grid that ripples when the demo searches
  dot-grid.js    reusable canvas dot grid with ripples (hero + How it works)
  creds.js       "Credentials checked with" band: seamless marquee, hover slow-down
  verify.js      "How we verify" heading, step cards, mini UI stories, panel loops
  featured.js    Featured profiles: photo-card carousel with a detail panel
  save.js        reusable Save ⇄ Saved toggle
  different.js   "What makes us different" accordion, auto-advance timer, preview stories
  fields.js      "Pick a field / industry" grid entrance and count-up
  cta.js         "Hiring or getting hired?" CTA (results mock) + footer entrance
  magnetic.js    reusable magnetic button         (add data-magnetic)
  utils.js       shared helpers (sheen sweep, count-up, confetti burst)

src/sound.js     interface click sound + haptics, off by default (sound toggle)
```

Each file has a `CONFIG` object at the top for durations, easing and distances.
Change values there rather than inside the code.

## Global rules

- **Reduced motion:** if the OS setting "Reduce motion" is on, everything shows
  instantly with no movement (`gsap.matchMedia` in `index.js`).
- **Touch devices:** tilt and magnetic effects only run on devices that can hover.
- **No flash on load:** `<html>` gets a `js` class inline in `<head>`, and
  `.js [data-anim] { visibility: hidden }` hides animated sections until GSAP
  shows them. Without JS, the page renders normally.
- Only `transform`, `opacity` and `clip-path` are animated, so it stays smooth.
- Entrance tweens on elements that also have a CSS hover transform use
  `clearProps: "transform"`, otherwise GSAP's leftover inline transform would
  override the hover.

## Header + promo bar (`header.js`)

| Element | Trigger | Motion |
|---|---|---|
| `.site-header` | page load | slides down from -100%, 0.8s `power3.out` |
| logo, nav links, buttons | page load | fade + drop 12px, 0.05s stagger |
| `.promo-bar` | page load | clip-path reveal top→bottom, 0.7s |
| `#mobile-menu` | menu toggle | height 0→auto, links slide in from left (0.04s stagger) |
| nav link hover | hover | coral underline draws in L→R (CSS) |
| `More` chevron | hover | rotates 180° (CSS) |
| header shadow | scroll > 8px | `.is-scrolled` adds a soft shadow (`src/header.js`) |

## Hero (`hero.js` + `hero-search.js`)

> Built from the shared screenshot of the new design (Figma API limit). The woman
> is the transparent export from Figma (`public/assets/hero-v2/woman.webp`).

Intro timeline (starts 0.35s after load):

| t (s) | Element | Motion |
|---|---|---|
| 0 | headline words | rise out of a mask, 0.08s stagger |
| 0.15 | "verified" highlight (lavender → pink) | wipes open L→R, word pops, sheen |
| 0.3 | woman | rises 60px + fades in, `expo.out` |
| 0.45–0.7 | subtitle, search bar, Popular chips | fade up in turn |
| 1.5 | search demo | starts |

**Search demo** (`hero-search.js`), one run per query, looping through `QUERIES`:

| Step | What happens |
|---|---|
| 1. Type | Grey frosted pill (thin light border) fades in with a soft aurora glow under it, and types the query (30–65ms per character) with a glowing caret. Long queries scroll, with the left edge fading. |
| 2. Search | The pill stretches (493 → 600px) and a gradient **Search** button slides in, holds, then is pressed: squeeze, ripple, low click. |
| 3. Searching | A glowing progress line runs along the pill's bottom edge (1.5s) while a status chip steps through the query's `status` lines, e.g. "Searching 2,431 verified profiles… → Checking ICAN records… → 14 matches" (dot turns green), with a sheen across the pill. |
| 4. Results | Pill, status and glow dissolve; the results **deal out of the pill** into the reel, centre card first. |
| 5. Reel | Every 2.4s the list steps up (0.8s `power3.inOut`). The card in the middle becomes the **focus card**: grows, turns white, lavender-to-pink gradient ring + glow, Verified/Boosted badges, a **"% match"** chip, and a scan line sweeps across it. ±2 cards blur (3px) and fade to 45%. Each landing bumps the card and clicks (if sound is on). |
| 6. Next | After 4 steps the cards fold back into the pill, the text erases, and the next query runs. |

**Interactive:**
- **Popular chips** (`data-demo-query="0|1|2"`) run that query immediately.
- **The hero search bar**: type anything and press SEARCH; the pill types *your*
  words and shows the closest result set (keyword match via each query's `keywords`).
  In production, point these at real search instead.
- **Click any card** in the reel to bring it into focus.
- Hovering the demo pauses it; it also pauses off-screen.

The focus morph is one CSS variable, `--f` (0 = list card, 1 = focus card).
Reduced motion: no typing; the first query's results show in place.

**Sound** (`src/sound.js`): **off by default**, toggle at the hero's bottom-right
(icon-only on small screens). A small synthesised "tech UI" set (Web Audio, no files):

| Sound | When | How it's made |
|---|---|---|
| `key()` | each typed character | 12ms band-passed noise tick, randomised 3.8–5.6kHz, throttled |
| `press()` | Search button pressed | noise transient + FM "thunk" (300 → 120Hz) + short resonant square blip |
| `success()` | "N matches" | rising three-note triangle chime (E6 → A6 → D7) with a faint overtone |
| `lock()` | a card locks into focus | high-pass transient + two-step resonant square chirp + soft sub drop |

Everything runs through a gentle compressor; overall level is `MASTER_VOLUME`.
Nothing plays until the visitor has interacted with the page (browser rule).
Haptics (`navigator.vibrate`) only fire on touch devices. Turning sound on plays the
success chime as confirmation. The choice is remembered in localStorage.

**Data:** `QUERIES` holds three placeholder searches (ICAN accountants, software
engineers, COREN civil engineers), each with `text`, `keywords`, `status` and
`results` (name, role, img, match, boosted). Replace with real data.

**Background texture** (behind the content, all decorative):

- **Light pools (static, CSS):** a soft lavender-pink glow behind the demo and a
  faint cool-blue glow behind the headline (`.hero__glow--warm/--cool`).
- **Grain (static, CSS):** an SVG fractal-noise tile at 24% opacity, `overlay`
  blend (`.hero__grain`), to take the flatness off the navy.
- **Dot grid (`hero-backdrop.js`, built on `dot-grid.js`):** a 26px grid of tiny dots on a canvas, drawn
  once, fading to nothing at the edges and slightly stronger around the demo. It
  only animates when the demo fires `hero:search`: on **press** a lavender ripple
  expands from the search pill (760px/s), and on **found** a softer second ripple
  follows. The canvas goes idle again when the ripple has passed. Skipped while the
  tab is hidden; static with reduced motion.

Scroll: the background pattern moves down 120px and the text block fades to 0.25
as the hero scrolls away.

## Credentials band (`creds.js`)

Replaces the old stats strip, directly under the hero. A navy band with a lilac
**CREDENTIALS CHECKED WITH** label and a slow marquee of the 12 bodies Hilora checks
with. Each item shows the verified badge, the **acronym** and the **full name**
(COREN, ICAN, MDCN, NMCN, NBA, CIPM, PCN, CITN, QSRBN, ARCON, ANAN, MLSCN).

- **Loop:** the list is cloned once and moved left at **38px/s** (`CONFIG.speed`),
  so it reads the same at any width and never shows a gap. Edges fade out with a CSS
  mask.
- **Hover:** the loop eases to a stop (`timeScale → 0` over 0.6s); the item under
  the cursor brightens while the others dim to 45%. Leaving eases it back up.
- **Entrance:** label and strip fade up when the band reaches 92% of the viewport.
- Pauses off-screen. Reduced motion: no loop, the strip scrolls sideways by hand.
- Phones: the label sits above the strip.

## How verification works (`verify.js`)

Illustrated timeline. The four hand illustrations (`public/assets/how/`) are the
Figma exports: 140×140 with a white circle, shown as white badges with a faint
lilac edge. They're 1x exports; swap in 2x/3x versions (same names) for retina.

Layout: intro pinned on the left (`position: sticky; top: 140px`) with a soft lilac
circle behind it; four numbered steps (illustration, title, text) down a lilac rail
on the right. The section uses `overflow: clip` (not `hidden`) so the sticky intro
keeps working.

| Trigger | Motion |
|---|---|
| section reaches 75% of the viewport (once) | eyebrow, title lines (masked), lead and "Get verified →" reveal |
| scrolling | the rail (sized in JS from the first dot's centre to the last) fills, scrubbed to the scrollbar |
| a step's top crosses 55% of the viewport | that step comes **into focus**; the other three are **greyed out** (`.is-dim`: 32% opacity + grayscale, 0.5s CSS transition). Exactly one step is in focus at a time (step 1 until the next one crosses). |
| a step comes into focus | its illustration **eases up into place**: from 14px lower and -4° to rest, 0.8s `back.out(1.6)` |

**Background** (decorative, behind the content), same recipe as the hero for a
light section: the lilac circle top-left, a soft lilac-pink light pool lower right,
fine grain (`multiply`, 6%), and a faint lilac dot grid (`dot-grid.js`). Each time a
new step comes into focus, a soft lilac ripple runs through the grid from that
step's dot (650px/s); otherwise the grid is still.

Hover: the "Get verified" arrow nudges right.
Reduced motion / no JS: nothing is greyed out; all steps show in colour.
Phones: the intro stops being sticky and sits above the steps; smaller dots.

## Featured profiles (`featured.js`)

Client-requested style: photo cards on navy (hero pattern + a warm glow), with the
coral corner brackets fixed in the middle like a viewfinder.

**Cards:** full-bleed portrait photo, navy fade, name (Fira Sans Extra Condensed),
role, Verified/Boosted badges. The card in the frame is the **featured card**:
bigger (236×289 → 351×300 photo, 351×458 with the panel), warm coral-brown fade,
and a **white detail panel** below the photo with the full profile details:
location · experience, a privacy note ("Name shared once they accept your
request"), credential chips, **View profile** and **Save**.

**Names are blurred** (`.fp__name-text`, `filter: blur(6–7px)`) behind a small
lock icon, because names are only shared once the professional accepts. The
blurred text is `aria-hidden`; screen readers hear "Name hidden until they accept
your request" instead. Swap in real initials or drop the blur once a request is
accepted.

The morph is one CSS variable per card, `--f` (0 = side card, 1 = featured):
width, photo height, corner radius, shadow, fades, type size and the panel height
(0 → 158px) all follow it. Only the featured card's panel is focusable (`inert` on
the others).

| Trigger | Motion |
|---|---|
| section reaches 72% of the viewport (once) | heading reveals; the featured card rises in, the side cards **deal out** from behind it (rotated ±7°), the brackets snap in |
| every 4.2s (`CONFIG.interval`) | the row slides one card left (1.15s `expo.inOut`). The incoming card grows and its panel opens; the outgoing card's panel folds away. Brackets let go (scale 1.06, 35%) and snap back (`back.out`). The new card's details fade up in turn. |
| click a side card | it slides into the frame (two steps away = one longer slide) |
| pointer over the row | autoplay pauses; it also pauses off-screen |

The five cards are cloned once so the loop can wrap off-screen. People: Bola A.
(Medical Doctor), Olumide K. (Barrister), Ngozi O. (Structural Engineer), Kunle B.
(Clinical Pharmacist), Daniel E. (Graduate Civil Engineer). Ngozi and Daniel also
appear in the hero's search results with the same roles. Placeholder data.

Save (`save.js`): Save ⇄ Saved with the bookmark fill and a tiny burst; hook it up
to the real save endpoint. Reduced motion / no JS: a static row with the middle
card featured and its panel open. Phones: the row scales down (zoom) with the
featured card centred and the outer cards cropped.

## What makes us different (`different.js`)

An accordion of six features drives the preview panel on the right. Behaviour and
animation live in the same file because the accordion must work with reduced
motion too (it switches instantly and has no timer then).

**Auto-advance:** the coral bar under the open item (from the design) is a 7s
timer (`CONFIG.interval`). When it fills, the next feature opens; it loops.
It pauses while the mouse is over the list or preview, and while the section is
off-screen. Clicking a feature opens it and restarts the timer.

**Switching (≈1.5s):**

| t (s) | Element | Motion |
|---|---|---|
| 0 | old panel / new panel | height collapses / expands together (0.5s, `power3.inOut`); new text fades up |
| 0 | preview background | eases to the feature's colour (`data-color` on each `.pv`) |
| 0 | old cards | drop 14px and fade (0.3s) |
| 0.15 | new photo | wipes in from the right with transforms only (frame slides in, photo counter-slides; 0.8s `expo.inOut`), then settles from 1.12 zoom |
| 0.75 | new cards | rise 22px, 0.12s apart, then the feature's story plays |

**Card type:** all preview card text is Figtree. Card headers use tight tracking:
`-0.02em` for medium headers (names, titles), `-0.04em` for big figures (amounts).

**Stories:**

- **01 Scout bounties:** the bounty counts up to ₦350,000; Chinedu's bars fill
  Referred → Interviewing → **Hired** (Hired turns bold). Then both cards lift away
  and a big **"Bounty paid"** confirmation rises in: green tick pops, ₦350,000 counts
  up, "Chinedu O. got hired… your bounty is on its way", a small confetti burst, and
  a pill: "Paid for scouting a BLACK role".
- **02 Stealth mode:** the visibility toggle **loops on/off about every 2.75s**
  (repeat: -1). When on: green track, "Employers can find your profile", pill
  "Visible in search" (green). When off: grey, "Only you will see your profile",
  "Hidden from search". The avatar is a crop of the man in the photo. The loop is
  killed when another feature opens.
- **03 Escrow:** ₦185,000 counts up and "PAYMENT HELD" stamps on; the timeline dots
  pop in and the green rail grows to step 2. A **"Confirm work"** button appears
  under "You confirm the work" while its dot pulses, then gets pressed (squeeze,
  turns green, "Confirmed ✓"). Step 2 turns green, the rail fills down to
  "Contractor is paid", whose dot lights up, and the receipt tag flips to
  **RELEASED**. The rail is sized in JS from the first to the last dot.
- **04 Trust dossier:** the four green-outlined chips (with the verified badge icon
  from the design) rise in one by one; each badge spins in.
- **05 Graduate pipeline:** degree chips pop in, the NYSC logo rotates in, then the
  certificate chip and its badge land.
- **06 Replacement guarantee:** "7 working days" counts up; "₦0" pops.

**Scroll-in (once at 70% of the viewport):** eyebrow + title reveal, list rows slide
in from the left (0.07s apart), preview rises 40px, the first photo settles from
1.12 zoom, then story 01 plays and the timer starts.

**Hover (CSS):** closed rows darken their title and the plus turns 90°.

**Performance:** all preview photos and avatars are decoded on init, and inactive
previews stay painted at `opacity: 0` with `will-change: transform` on the photo
frame, so a switch never waits on image decoding or layer rasterising. Avoid
animating `clip-path` or layout properties here.

**Scaling:** the preview is built at the design size (692×580) and scaled to its
container with `zoom: var(--z)`, which a `ResizeObserver` sets, so the cards keep
their exact layout on tablet and mobile.

**Photos:** each preview photo is exported from Figma already cropped to its frame
(`public/assets/different/pv-0N-*.jpg`); frames 03–06 are 534px wide, 01–02 are 502px.

## Pick a field / industry (`fields.js`)

Scroll-in timeline, plays once when the section reaches 75% of the viewport:

| t (s) | Element | Motion |
|---|---|---|
| 0 | eyebrow | fade + rise 16px |
| 0.1 | title | lines rise out of a mask |
| 0.25 | `.field` tiles | rise 40px + scale 0.96 → 1, as a wave across the grid (`stagger.grid: "auto"`, 0.07s) |
| 0.25 | tile photos | settle from 1.15 zoom (1.4s), same wave |
| 0.7 | "N verified profiles" | numbers count up from 0 (1s, 0.05s apart) |

Hover (CSS): photo zooms to 1.06, the bottom shade deepens, the arrow nudges up-right
3px. On "See all", the navy wash lightens slightly.

Layout: 4 columns on desktop (315×213 tiles, 12px gap), 2 columns below 900px.

## Get started CTA + footer (`cta.js`)

> Built from the full-page screenshot because the Figma API limit was reached;
> spacing and sizes are measured from it and may be a few px off the Figma file.

CTA scroll-in (once at 75% of the viewport):

| t (s) | Element | Motion |
|---|---|---|
| 0 | eyebrow | fade + rise 16px |
| 0.1 | title | line rises out of a mask |
| 0.3 | the two cards | rise 50px + fade, 0.12s apart (`clearProps` so CSS hovers keep working) |
| 0.75 | browser mock | slides in from the bottom-right (x 60, y 50) |
| 1.0 | "86 verified" | counts up from 0 |
| 1.1 | result rows | load in one by one (0.12s apart) |
| 2.2 | result list | starts stepping |

**Result list:** every 2.2s the list moves up one row (0.7s `power3.inOut`), like
new verified profiles arriving. The four rows are duplicated once so it loops
seamlessly. It pauses while the employer card is hovered and while the section is
off-screen.

Hover (CSS): buttons lighten; press scales to 0.98.

**Footer** (once at 90% of the viewport): brand block, the three link columns and
the copyright fade up 24px, 0.1s apart. Link hover: a coral underline draws in
left to right (same as the header nav). The logo is the header SVG rendered white
with a CSS filter.
